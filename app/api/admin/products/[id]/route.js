// app/api/admin/products/[id]/route.js

import mongoose from "mongoose";
import { connect } from "@/lib/mongoose";
import Product from "@/lib/models/Product";
import Collection from "@/lib/models/Collection";
import { withAdminAuth } from "@/lib/middleware/withAdminAuth";
import {
  jsonOk,
  jsonError,
  handleApiError,
  slugify,
  isValidObjectId,
  toInt,
} from "@/lib/server/api";
import { syncProductCollections } from "@/lib/server/collections";
import { normalizeAgeBuckets } from "@/lib/ageBuckets";
import {
  colorImagesFromOptionMedia,
  normalizeOptionMedia,
  normalizeOptions,
  normalizeVariants,
  optionMediaFromColorImages,
  optionMediaValidationError,
  getProductStock,
} from "@/lib/productVariants";
import {
  countProductImages,
  diffMedia,
  imageItemsFromMedia,
  mediaFromProduct,
  normalizeMediaItem,
  normalizeProductMediaList,
} from "@/lib/productMedia";
import { cleanupRemovedMedia } from "@/lib/server/mediaCleanup";
import { MAX_PRODUCT_IMAGES, MAX_PRODUCT_VIDEOS } from "@/lib/constants";

export const dynamic = "force-dynamic";

async function resolveId(context) {
  const { id } = await context.params;
  return isValidObjectId(id) ? id : null;
}

export const GET = withAdminAuth(async (req, context) => {
  try {
    await connect();
    const id = await resolveId(context);
    if (!id) return jsonError("Invalid product ID", 400);

    const product = await Product.findOne({ _id: id, isDeleted: false })
      .populate("collectionIds", "name slug")
      .lean();

    if (!product) return jsonError("Product not found", 404);
    return jsonOk({ product });
  } catch (error) {
    return handleApiError(error, "GET /api/admin/products/[id]");
  }
});

export const PUT = withAdminAuth(async (req, context) => {
  try {
    await connect();
    const id = await resolveId(context);
    if (!id) return jsonError("Invalid product ID", 400);

    const body = await req.json().catch(() => null);
    if (!body || typeof body !== "object") return jsonError("Invalid update payload", 400);

    const existing = await Product.findOne({ _id: id, isDeleted: false }).lean();
    if (!existing) return jsonError("Product not found", 404);

    const updates = {};

    if (body.name !== undefined) {
      if (!String(body.name).trim()) return jsonError("Product name cannot be empty", 400);
      updates.name = String(body.name).trim();
    }
    if (body.slug !== undefined) {
      const slug = slugify(body.slug);
      if (!slug) return jsonError("Invalid slug", 400);
      updates.slug = slug;
    }
    if (body.sku !== undefined) updates.sku = body.sku ? String(body.sku).trim() : undefined;
    if (body.shortDescription !== undefined) updates.shortDescription = String(body.shortDescription || "").trim();
    if (body.description !== undefined) updates.description = String(body.description || "").trim();
    if (body.price !== undefined) {
      const price = toInt(body.price, NaN);
      if (!Number.isFinite(price) || price < 0) return jsonError("Price must be a valid amount", 400);
      updates.price = price;
    }
    if (body.salePrice !== undefined) {
      if (body.salePrice === null || body.salePrice === "") {
        updates.salePrice = null;
      } else {
        const salePrice = toInt(body.salePrice, NaN);
        if (!Number.isFinite(salePrice) || salePrice < 0) {
          return jsonError("Sale price must be a valid amount", 400);
        }
        updates.salePrice = salePrice;
      }
    }
    if (body.saleStart !== undefined) updates.saleStart = body.saleStart ? new Date(body.saleStart) : null;
    if (body.saleEnd !== undefined) updates.saleEnd = body.saleEnd ? new Date(body.saleEnd) : null;
    if (body.media !== undefined || body.images !== undefined) {
      const requestedMedia = body.media ?? body.images;
      const requestedVideos = (Array.isArray(requestedMedia) ? requestedMedia : [])
        .map((item) => normalizeMediaItem(item))
        .filter((item) => item?.resourceType === "video");
      if (requestedVideos.length > MAX_PRODUCT_VIDEOS) {
        return jsonError(`A product can have at most ${MAX_PRODUCT_VIDEOS} video`, 400);
      }
      const media = normalizeProductMediaList(requestedMedia);
      if (countProductImages(media) > MAX_PRODUCT_IMAGES) {
        return jsonError(`A product can have at most ${MAX_PRODUCT_IMAGES} images`, 400);
      }
      updates.media = media;
      updates.images = imageItemsFromMedia(media);
      // New saves always use the ordered gallery; clear the legacy field.
      updates.video = null;
    }
    if (body.stock !== undefined) updates.stock = Math.max(0, toInt(body.stock, 0));
    if (body.lowStockThreshold !== undefined) {
      updates.lowStockThreshold = Math.max(0, toInt(body.lowStockThreshold, 5));
    }
    if (body.isActive !== undefined) updates.isActive = Boolean(body.isActive);
    if (body.isFeatured !== undefined) updates.isFeatured = Boolean(body.isFeatured);
    if (body.collectionIds !== undefined) {
      updates.collectionIds = Array.isArray(body.collectionIds)
        ? body.collectionIds.filter((cid) => mongoose.Types.ObjectId.isValid(cid))
        : [];
    }
    if (body.tags !== undefined) {
      updates.tags = Array.isArray(body.tags)
        ? body.tags.map(String).map((tag) => tag.trim()).filter(Boolean)
        : [];
    }
    if (body.ageBuckets !== undefined) {
      const ageBuckets = normalizeAgeBuckets(body.ageBuckets);
      if (ageBuckets.length === 0) {
        return jsonError("Select at least one age group", 400);
      }
      updates.ageBuckets = ageBuckets;
    }
    if (body.metaTitle !== undefined) updates.metaTitle = String(body.metaTitle || "").trim();
    if (body.metaDescription !== undefined) updates.metaDescription = String(body.metaDescription || "").trim();
    if (body.metaKeywords !== undefined) {
      updates.metaKeywords = Array.isArray(body.metaKeywords) ? body.metaKeywords.map(String) : [];
    }

    const touchesVariants =
      body.options !== undefined ||
      body.variants !== undefined ||
      body.colorImages !== undefined ||
      body.optionMedia !== undefined ||
      body.hasVariants !== undefined;

    if (touchesVariants) {
      const basePrice = updates.price !== undefined ? updates.price : existing.price;
      const options = body.options !== undefined ? normalizeOptions(body.options) : (existing.options || []);
      const hasVariants = body.hasVariants !== undefined
        ? Boolean(body.hasVariants) && options.length > 0
        : (body.options !== undefined ? options.length > 0 : Boolean(existing.hasVariants)) && options.length > 0;
      const normalizedOptions = hasVariants ? options : [];
      const variants = hasVariants
        ? normalizeVariants(normalizedOptions, body.variants !== undefined ? body.variants : (existing.variants || []), { basePrice })
        : [];

      let requestedOptionMedia;
      if (body.optionMedia !== undefined) {
        requestedOptionMedia = body.optionMedia;
      } else if (body.colorImages !== undefined) {
        requestedOptionMedia = optionMediaFromColorImages(normalizedOptions, body.colorImages);
      } else if (Array.isArray(existing.optionMedia)) {
        requestedOptionMedia = existing.optionMedia;
      } else {
        requestedOptionMedia = optionMediaFromColorImages(normalizedOptions, existing.colorImages || []);
      }

      const optionMediaError = hasVariants ? optionMediaValidationError(requestedOptionMedia) : "";
      if (optionMediaError) return jsonError(optionMediaError, 400);

      const optionMedia = hasVariants
        ? normalizeOptionMedia(normalizedOptions, requestedOptionMedia)
        : [];
      const colorImages = hasVariants
        ? colorImagesFromOptionMedia(normalizedOptions, optionMedia)
        : [];

      if (hasVariants && variants.filter((v) => v.isActive).length === 0) {
        return jsonError("Add at least one active variant", 400);
      }

      updates.options = normalizedOptions;
      updates.variants = variants;
      updates.colorImages = colorImages;
      updates.optionMedia = optionMedia;
      updates.hasVariants = hasVariants;
      updates.stock = hasVariants ? getProductStock({ hasVariants: true, variants }) : (updates.stock !== undefined ? updates.stock : Math.max(0, toInt(existing.stock, 0)));
    } else if (updates.stock === undefined && (updates.price !== undefined || updates.salePrice !== undefined)) {
      // no-op for non-variant price updates
    }

    if (!Object.keys(updates).length) return jsonError("No updatable fields provided", 400);

    const product = await Product.findOneAndUpdate(
      { _id: id, isDeleted: false },
      { $set: updates },
      { returnDocument: "after", runValidators: true }
    )
      .populate("collectionIds", "name slug")
      .lean();

    if (!product) return jsonError("Product not found", 404);

    if (updates.collectionIds !== undefined) {
      await syncProductCollections(id, updates.collectionIds);
    }

    // Only now that the save succeeded, release media that is no longer on the
    // product. The reference check also protects images reused by orders,
    // categories, reviews, or another product.
    const removedMedia = diffMedia(
      mediaFromProduct(existing),
      mediaFromProduct(product)
    );
    if (removedMedia.length) {
      try {
        await cleanupRemovedMedia(removedMedia);
      } catch (cleanupError) {
        console.warn("[products] media cleanup failed:", cleanupError.message);
      }
    }

    return jsonOk({ product });
  } catch (error) {
    return handleApiError(error, "PUT /api/admin/products/[id]");
  }
});

export const PATCH = PUT;

export const DELETE = withAdminAuth(async (req, context) => {
  try {
    await connect();
    const id = await resolveId(context);
    if (!id) return jsonError("Invalid product ID", 400);

    const product = await Product.findOneAndUpdate(
      { _id: id, isDeleted: false },
      { $set: { isDeleted: true, isActive: false } },
      { returnDocument: "after" }
    );

    if (!product) return jsonError("Product not found", 404);

    await Collection.updateMany(
      { "products.productId": product._id },
      { $pull: { products: { productId: product._id } } }
    );

    return jsonOk({ message: "Product deleted" });
  } catch (error) {
    return handleApiError(error, "DELETE /api/admin/products/[id]");
  }
});
