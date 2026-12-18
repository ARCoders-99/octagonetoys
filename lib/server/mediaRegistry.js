// lib/server/mediaRegistry.js
// Small registry of assets uploaded through this application.

import { connect } from "@/lib/mongoose";
import MediaAsset from "@/lib/models/MediaAsset";
import { isManagedPublicId, safeMediaUrl } from "@/lib/productMedia";

function cleanText(value, max = 300) {
  return String(value ?? "").trim().slice(0, max);
}

/**
 * Remember an upload so it can be released if the admin removes it before the
 * product/category is saved. Existing assets without a registry entry are still
 * handled by the reference check in mediaCleanup.js.
 */
export async function registerMediaAsset(input = {}) {
  const publicId = cleanText(input.publicId, 300);
  if (!publicId || !isManagedPublicId(publicId)) return null;

  const resourceType = input.resourceType === "video" ? "video" : "image";
  await connect();

  return MediaAsset.findOneAndUpdate(
    { resourceType, publicId },
    {
      $set: {
        url: safeMediaUrl(input.url),
        folder: cleanText(input.folder || publicId.split("/").slice(0, -1).join("/"), 300),
        status: "active",
        bytes: Math.max(0, Math.round(Number(input.bytes) || 0)),
        duration: Math.max(0, Math.round(Number(input.duration) || 0)),
        width: Math.max(0, Math.round(Number(input.width) || 0)),
        height: Math.max(0, Math.round(Number(input.height) || 0)),
        uploadedBy: cleanText(input.uploadedBy, 120),
      },
    },
    { upsert: true, returnDocument: "after", runValidators: true }
  ).lean();
}

export async function findMediaAsset(publicId, resourceType = "image") {
  const id = cleanText(publicId, 300);
  if (!id) return null;
  await connect();
  return MediaAsset.findOne({ resourceType, publicId: id }).lean();
}

export async function markMediaAssetDeleted(publicId, resourceType = "image") {
  const id = cleanText(publicId, 300);
  if (!id) return null;
  await connect();
  return MediaAsset.updateOne(
    { resourceType, publicId: id },
    { $set: { status: "deleted" } }
  ).lean();
}
