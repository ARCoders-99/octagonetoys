// app/api/admin/media/register/route.js
// Registers a direct Cloudinary upload so it can be safely released if the
// admin removes it before saving the product.

import { withAdminAuth } from "@/lib/middleware/withAdminAuth";
import { jsonOk, jsonError, handleApiError } from "@/lib/server/api";
import { registerMediaAsset } from "@/lib/server/mediaRegistry";
import {
  isCloudinaryUrl,
  isManagedPublicId,
  normalizeMediaAsset,
} from "@/lib/productMedia";
import { PRODUCT_VIDEO_FOLDER } from "@/lib/constants";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const POST = withAdminAuth(async (req) => {
  try {
    const body = await req.json().catch(() => null);
    const media = normalizeMediaAsset(body, "video");
    if (!media) return jsonError("Invalid media details", 400);

    const resourceType = media.resourceType === "video" ? "video" : "image";
    const publicId = media.publicId;

    if (!publicId || !isManagedPublicId(publicId)) {
      return jsonError("Invalid Cloudinary public ID", 400);
    }
    if (!isCloudinaryUrl(media.url, resourceType)) {
      return jsonError("Invalid Cloudinary delivery URL", 400);
    }
    if (resourceType === "video" && !publicId.startsWith(`${PRODUCT_VIDEO_FOLDER}/`)) {
      return jsonError("Unexpected video folder", 400);
    }

    const record = await registerMediaAsset({
      ...media,
      resourceType,
      folder: publicId.split("/").slice(0, -1).join("/"),
      bytes: body?.bytes || 0,
      duration: body?.duration || 0,
      width: body?.width || 0,
      height: body?.height || 0,
      uploadedBy: req.admin?.id || "",
    });

    return jsonOk({ media: media.resourceType === "video" ? media : record });
  } catch (error) {
    return handleApiError(error, "POST /api/admin/media/register");
  }
});
