// app/api/admin/upload/route.js
// Admin-only image upload endpoint. Videos use the signed direct-upload route
// because Vercel limits Route Handler request bodies to 4.5 MB.

import { withAdminAuth } from "@/lib/middleware/withAdminAuth";
import { uploadImage } from "@/lib/server/cloudinary";
import { registerMediaAsset } from "@/lib/server/mediaRegistry";
import { jsonOk, jsonError, handleApiError } from "@/lib/server/api";
import { MAX_PRODUCT_IMAGES, PRODUCT_IMAGE_FOLDER } from "@/lib/constants";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const POST = withAdminAuth(async (req) => {
  try {
    const formData = await req.formData();
    const files = [...formData.getAll("files"), ...formData.getAll("file")].filter(
      (file) => file && typeof file !== "string"
    );

    if (!files.length) {
      return jsonError("Please choose at least one image", 400);
    }

    if (files.length > MAX_PRODUCT_IMAGES) {
      return jsonError(`You can upload up to ${MAX_PRODUCT_IMAGES} images at a time`, 400);
    }

    const images = [];
    for (const file of files) {
      const uploaded = await uploadImage(file, PRODUCT_IMAGE_FOLDER);
      const image = {
        url: uploaded.url,
        publicId: uploaded.publicId || "",
        alt: "",
      };
      images.push(image);

      // Best-effort registry write: if it fails, the product save still works
      // and the reference check can clean up legacy assets without it.
      if (image.publicId) {
        try {
          await registerMediaAsset({
            ...image,
            resourceType: "image",
            folder: PRODUCT_IMAGE_FOLDER,
            bytes: uploaded.bytes || file.size || 0,
            width: uploaded.width || 0,
            height: uploaded.height || 0,
            uploadedBy: req.admin?.id || "",
          });
        } catch (registryError) {
          console.warn("[upload] media registry failed:", registryError.message);
        }
      }
    }

    return jsonOk({ images }, { status: 201 });
  } catch (error) {
    return handleApiError(error, "POST /api/admin/upload");
  }
});
