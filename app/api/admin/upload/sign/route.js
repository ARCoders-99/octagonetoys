// app/api/admin/upload/sign/route.js
// Admin-only signed URL data for direct video uploads to Cloudinary.

import crypto from "crypto";
import { withAdminAuth } from "@/lib/middleware/withAdminAuth";
import {
  cloudinaryConfigured,
  signCloudinaryParams,
} from "@/lib/server/cloudinary";
import { jsonOk, jsonError, handleApiError } from "@/lib/server/api";
import {
  ALLOWED_VIDEO_FORMATS,
  MAX_VIDEO_SIZE_BYTES,
  PRODUCT_VIDEO_FOLDER,
} from "@/lib/constants";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const POST = withAdminAuth(async (req) => {
  try {
    if (!cloudinaryConfigured()) {
      return jsonError(
        "Video uploads need Cloudinary credentials. Add CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET.",
        400
      );
    }

    const timestamp = Math.floor(Date.now() / 1000);
    // Put the full folder path inside public_id instead of sending a separate
    // `folder` param. Cloudinary then returns exactly this public_id regardless
    // of the account's folder mode, so the client can verify the upload safely.
    const publicId = `${PRODUCT_VIDEO_FOLDER}/${crypto.randomBytes(12).toString("hex")}`;
    const params = {
      allowed_formats: ALLOWED_VIDEO_FORMATS,
      public_id: publicId,
      timestamp,
    };

    return jsonOk({
      uploadUrl: `https://api.cloudinary.com/v1_1/${process.env.CLOUDINARY_CLOUD_NAME}/video/upload`,
      cloudName: process.env.CLOUDINARY_CLOUD_NAME,
      apiKey: process.env.CLOUDINARY_API_KEY,
      timestamp,
      publicId,
      allowedFormats: ALLOWED_VIDEO_FORMATS,
      expectedPublicId: publicId,
      maxBytes: MAX_VIDEO_SIZE_BYTES,
      signature: signCloudinaryParams(params),
    });
  } catch (error) {
    return handleApiError(error, "POST /api/admin/upload/sign");
  }
});
