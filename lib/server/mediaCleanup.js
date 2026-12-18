// lib/server/mediaCleanup.js
// Safe Cloudinary cleanup. A removed asset is deleted only when no document in
// the database still references it, including past order snapshots.

import { connect } from "@/lib/mongoose";
import Product from "@/lib/models/Product";
import Category from "@/lib/models/Category";
import Collection from "@/lib/models/Collection";
import Review from "@/lib/models/Review";
import Order from "@/lib/models/Order";
import { deleteMedia } from "@/lib/server/cloudinary";
import {
  findMediaAsset,
  markMediaAssetDeleted,
} from "@/lib/server/mediaRegistry";
import {
  isManagedPublicId,
  mediaFromCategory,
  mediaFromCollection,
  mediaFromOrder,
  mediaFromProduct,
  mediaFromReview,
  mediaIdentityKeys,
  normalizeMediaAsset,
  safeMediaUrl,
} from "@/lib/productMedia";

function addAll(target, assets) {
  for (const asset of assets) {
    for (const key of mediaIdentityKeys(asset)) target.add(key);
  }
}

/** Snapshot every media reference in the database, including soft-deleted docs. */
export async function collectReferencedMediaKeys() {
  await connect();

  const [products, categories, collections, reviews, orders] = await Promise.all([
    Product.find({}).select("images media colorImages optionMedia video name").lean(),
    Category.find({}).select("image imagePublicId").lean(),
    Collection.find({}).select("image").lean(),
    Review.find({}).select("imageUrl imagePublicId").lean(),
    Order.find({}).select("items").lean(),
  ]);

  const keys = new Set();
  addAll(keys, products.flatMap(mediaFromProduct));
  addAll(keys, categories.flatMap(mediaFromCategory));
  addAll(keys, collections.flatMap(mediaFromCollection));
  addAll(keys, reviews.flatMap(mediaFromReview));
  addAll(keys, orders.flatMap(mediaFromOrder));
  return keys;
}

export async function isMediaReferenced(asset, referencedKeys = null) {
  const normalized = normalizeMediaAsset(asset);
  if (!normalized) return false;
  const keys = referencedKeys || (await collectReferencedMediaKeys());
  return mediaIdentityKeys(normalized).some((key) => keys.has(key));
}

/**
 * Delete assets that are no longer referenced anywhere.
 *
 * Call this AFTER the database save succeeds. `requireRegistered` is used by
 * the admin "release unsaved upload" endpoint so an arbitrary Cloudinary ID
 * cannot be destroyed; product/category updates pass false so legacy assets
 * uploaded before the registry existed can still be cleaned up.
 */
export async function cleanupRemovedMedia(
  assets = [],
  { requireRegistered = false } = {}
) {
  const results = [];
  let referencedKeys = null;

  for (const raw of assets) {
    const asset = normalizeMediaAsset(raw);
    if (!asset) {
      results.push({ deleted: false, reason: "invalid" });
      continue;
    }

    const publicId = String(asset.publicId || "").trim();
    const url = safeMediaUrl(asset.url);
    const cloudinaryHosted = url.startsWith("https://res.cloudinary.com/");

    // Only assets uploaded into this app's folders may be destroyed.
    if (cloudinaryHosted && publicId && !isManagedPublicId(publicId)) {
      results.push({ deleted: false, reason: "unmanaged", publicId });
      continue;
    }

    if (requireRegistered && publicId) {
      const record = await findMediaAsset(publicId, asset.resourceType);
      if (!record || record.status !== "active") {
        results.push({ deleted: false, reason: "unregistered", publicId });
        continue;
      }
    }

    if (!referencedKeys) referencedKeys = await collectReferencedMediaKeys();
    if (await isMediaReferenced(asset, referencedKeys)) {
      results.push({ deleted: false, reason: "referenced", publicId, url });
      continue;
    }

    const deleted = await deleteMedia({
      publicId,
      url,
      resourceType: asset.resourceType,
    });

    if (deleted) {
      if (publicId) await markMediaAssetDeleted(publicId, asset.resourceType);
      results.push({ deleted: true, reason: "deleted", publicId, url });
    } else {
      results.push({ deleted: false, reason: "delete-failed", publicId, url });
    }
  }

  return results;
}
