// lib/server/cloudinary.js
// Media upload service. Uses Cloudinary when credentials exist, and falls back
// to local /public/uploads for image uploads during development.

import crypto from "crypto";
import { mkdir, writeFile, unlink } from "fs/promises";
import path from "path";
import {
  MAX_IMAGE_SIZE_BYTES,
  PRODUCT_IMAGE_FOLDER,
} from "@/lib/constants";
import {
  ALLOWED_IMAGE_TYPES,
  detectImageType,
  extensionForType,
} from "@/lib/server/imageValidation";

function uploadError(message) {
  const error = new Error(message);
  error.status = 400;
  return error;
}

export function cloudinaryConfigured() {
  return Boolean(
    process.env.CLOUDINARY_CLOUD_NAME &&
      process.env.CLOUDINARY_API_KEY &&
      process.env.CLOUDINARY_API_SECRET
  );
}

/** Cloudinary signatures cover sorted key=value pairs plus the API secret. */
export function signCloudinaryParams(params = {}) {
  const toSign = Object.keys(params)
    .sort()
    .map((key) => `${key}=${params[key]}`)
    .join("&");
  return crypto
    .createHash("sha1")
    .update(`${toSign}${process.env.CLOUDINARY_API_SECRET}`)
    .digest("hex");
}

function safeExtension(mimeType) {
  return extensionForType(mimeType) || "jpg";
}

async function uploadToCloudinary(buffer, file, folder, resourceType = "image") {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const timestamp = Math.floor(Date.now() / 1000);
  const params = { folder, timestamp };
  const signature = signCloudinaryParams(params);

  const form = new FormData();
  form.append(
    "file",
    new Blob([buffer], { type: file.type || "image/jpeg" }),
    file.name || `image.${safeExtension(file.type)}`
  );
  form.append("api_key", apiKey);
  form.append("timestamp", String(timestamp));
  form.append("folder", folder);
  form.append("signature", signature);

  const response = await fetch(
    `https://api.cloudinary.com/v1_1/${cloudName}/${resourceType}/upload`,
    { method: "POST", body: form }
  );
  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data?.error?.message || `${resourceType} upload failed`);
  }

  return {
    url: data.secure_url,
    publicId: data.public_id || "",
    width: data.width || 0,
    height: data.height || 0,
    bytes: data.bytes || 0,
    duration: data.duration || 0,
    provider: "cloudinary",
    resourceType,
  };
}

async function saveLocally(buffer, mimeType) {
  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "Media uploads need Cloudinary in production. Add CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET."
    );
  }

  const extension = safeExtension(mimeType);
  const filename = `${Date.now()}-${crypto.randomBytes(6).toString("hex")}.${extension}`;
  const uploadDir = path.join(process.cwd(), "public", "uploads");
  await mkdir(uploadDir, { recursive: true });
  await writeFile(path.join(uploadDir, filename), buffer);

  return {
    url: `/uploads/${filename}`,
    publicId: "",
    provider: "local",
    resourceType: "image",
  };
}

export async function uploadImage(file, folder = PRODUCT_IMAGE_FOLDER) {
  if (!file || typeof file === "string") {
    throw uploadError("No image file was provided");
  }

  if (!Object.prototype.hasOwnProperty.call(ALLOWED_IMAGE_TYPES, String(file.type || ""))) {
    throw uploadError("Unsupported image type. Please upload a JPG, PNG, WebP or AVIF file.");
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  if (buffer.length > MAX_IMAGE_SIZE_BYTES) {
    throw uploadError("Image is too large. Maximum size is 5 MB.");
  }
  if (buffer.length === 0) {
    throw uploadError("The uploaded image is empty");
  }

  // Trust the bytes, not the browser-provided MIME type.
  const detectedType = detectImageType(buffer);
  if (!detectedType) {
    throw uploadError(
      "That file is not a valid image. Please upload a JPG, PNG, WebP or AVIF file."
    );
  }

  const upload = {
    name: file.name || `image.${extensionForType(detectedType)}`,
    type: detectedType,
  };

  if (cloudinaryConfigured()) {
    return uploadToCloudinary(buffer, upload, folder, "image");
  }
  return saveLocally(buffer, detectedType);
}

/**
 * Delete an image or video from Cloudinary (or from local dev storage).
 * `destroy` must use the correct resource_type, otherwise videos stay behind.
 */
export async function deleteMedia({
  publicId = "",
  url = "",
  resourceType = "image",
} = {}) {
  try {
    const id = String(publicId || "").trim();
    const resource = resourceType === "video" ? "video" : "image";

    if (id && cloudinaryConfigured()) {
      const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
      const apiKey = process.env.CLOUDINARY_API_KEY;
      const timestamp = Math.floor(Date.now() / 1000);
      // invalidate also clears CDN copies of the original/derived asset.
      const params = { invalidate: "true", public_id: id, timestamp };
      const signature = signCloudinaryParams(params);

      const form = new FormData();
      form.append("invalidate", "true");
      form.append("public_id", id);
      form.append("api_key", apiKey);
      form.append("timestamp", String(timestamp));
      form.append("signature", signature);

      const response = await fetch(
        `https://api.cloudinary.com/v1_1/${cloudName}/${resource}/destroy`,
        { method: "POST", body: form }
      );
      const data = await response.json().catch(() => ({}));
      if (!response.ok || data?.result !== "ok") {
        console.warn(
          `[media] Cloudinary destroy failed for ${id}:`,
          data?.error?.message || data?.result || response.status
        );
        return false;
      }
      return true;
    }

    // Local dev files have no Cloudinary public ID. Never delete outside
    // /public/uploads, even if a malicious URL reaches this helper.
    const localUrl = String(url || "").trim();
    if (localUrl.startsWith("/uploads/")) {
      const relative = localUrl.replace(/^\/+/, "");
      const uploadsRoot = path.resolve(process.cwd(), "public", "uploads");
      const filePath = path.resolve(process.cwd(), "public", relative);
      if (filePath.startsWith(`${uploadsRoot}${path.sep}`)) {
        await unlink(filePath);
        return true;
      }
    }
  } catch (error) {
    console.error("[media] delete failed:", error.message);
  }
  return false;
}

export async function deleteImage({ publicId, url } = {}) {
  return deleteMedia({ publicId, url, resourceType: "image" });
}
