// lib/server/videoValidation.js
// Magic-byte sniffing for video uploads. Browser-provided MIME types are only
// hints; the file signature decides whether we accept the upload.

import { ALLOWED_VIDEO_TYPES } from "@/lib/constants";

const MP4_BRANDS = new Set(["isom", "iso2", "avc1", "mp41", "mp42", "M4V ", "M4VP"]);

function ascii(buffer, start, end) {
  return buffer.subarray(start, end).toString("ascii");
}

/**
 * Return the detected video MIME type, or null for unsupported formats.
 * Only MP4 and WebM are accepted: they play in all major browsers and Cloudinary
 * can deliver them without an extra transcode step.
 */
export function detectVideoType(buffer) {
  if (!buffer || typeof buffer.length !== "number" || buffer.length < 12) return null;

  // MP4 / ISO-BMFF: bytes 4-7 are "ftyp", followed by a recognised brand.
  if (ascii(buffer, 4, 8) === "ftyp" && MP4_BRANDS.has(ascii(buffer, 8, 12))) {
    return "video/mp4";
  }

  // WebM: EBML header followed by the "webm" DocType somewhere near the start.
  if (buffer[0] === 0x1a && buffer[1] === 0x45 && buffer[2] === 0xdf && buffer[3] === 0xa3) {
    if (ascii(buffer, 0, Math.min(buffer.length, 128)).includes("webm")) {
      return "video/webm";
    }
  }

  return null;
}

export function isAllowedVideoMimeType(mimeType) {
  return ALLOWED_VIDEO_TYPES.includes(String(mimeType || ""));
}

export function extensionForVideoType(mimeType) {
  if (mimeType === "video/mp4") return "mp4";
  if (mimeType === "video/webm") return "webm";
  return "";
}
