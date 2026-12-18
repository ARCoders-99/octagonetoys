// lib/productMedia.js
// Pure media helpers shared by the admin form, API routes, and cleanup jobs.
// No server-only imports here so client components can use the same rules.

import {
  PRODUCT_IMAGE_FOLDER,
  PRODUCT_VIDEO_FOLDER,
} from "./constants.js";

const VIDEO_MIME_TYPES = new Set(["video/mp4", "video/webm", "video/quicktime"]);
const MEDIA_FOLDER_PREFIX = "octagonetoys/";

function cleanText(value, max = 300) {
  return String(value ?? "")
    .trim()
    .slice(0, max);
}

/** Only allow http(s) delivery URLs and local development uploads. */
export function safeMediaUrl(value, max = 2000) {
  const url = cleanText(value, max);
  if (!url) return "";
  if (/^https?:\/\/\S+$/i.test(url)) return url;
  if (/^\/uploads\/[A-Za-z0-9._/-]+$/.test(url)) return url;
  return "";
}

export function isCloudinaryUrl(value, resourceType = "image") {
  const url = safeMediaUrl(value);
  if (!url.startsWith("https://")) return false;
  try {
    const parsed = new URL(url);
    return (
      parsed.hostname === "res.cloudinary.com" &&
      parsed.pathname.split("/").filter(Boolean)[1] === resourceType
    );
  } catch {
    return false;
  }
}

/**
 * Extract a Cloudinary public_id from a delivery URL. Our uploads include a
 * version segment (for example /video/upload/v123/folder/asset.mp4), which
 * makes the folder part of the public ID unambiguous.
 */
export function publicIdFromCloudinaryUrl(value, resourceType = "image") {
  const url = safeMediaUrl(value);
  if (!isCloudinaryUrl(url, resourceType)) return "";

  let parts;
  try {
    parts = new URL(url).pathname.split("/").filter(Boolean);
  } catch {
    return "";
  }
  // [cloudName, resourceType, "upload", ...]
  let rest = parts.slice(3);
  const versionIndex = rest.findIndex((segment) => /^v\d+$/.test(segment));
  if (versionIndex >= 0) rest = rest.slice(versionIndex + 1);
  if (!rest.length) return "";

  const filename = rest[rest.length - 1].replace(/\.[a-z0-9]+$/i, "");
  const folders = rest.slice(0, -1).filter((segment) => !/^v\d+$/.test(segment));
  return [...folders, filename].filter(Boolean).join("/");
}

/** Cloudinary can generate a poster frame from a video with `so_0`. */
export function cloudinaryPosterUrl(videoUrl) {
  const url = safeMediaUrl(videoUrl);
  if (!isCloudinaryUrl(url, "video")) return "";
  try {
    const parsed = new URL(url);
    const segments = parsed.pathname.split("/").filter(Boolean);
    const uploadIndex = segments.indexOf("upload");
    if (uploadIndex < 0) return "";
    if (!segments.slice(uploadIndex + 1).some((s) => s.startsWith("so_"))) {
      segments.splice(uploadIndex + 1, 0, "so_0");
    }
    const last = segments.length - 1;
    segments[last] = segments[last].replace(/\.[a-z0-9]+$/i, ".jpg");
    parsed.pathname = `/${segments.join("/")}`;
    return parsed.toString();
  } catch {
    return "";
  }
}

export function isManagedPublicId(publicId) {
  return cleanText(publicId, 300).startsWith(MEDIA_FOLDER_PREFIX);
}

export function normalizeMediaAsset(input = {}, fallbackType = "image") {
  if (!input || typeof input !== "object") return null;

  const requestedType = input.resourceType === "video" ? "video" : "image";
  const url = safeMediaUrl(input.url);
  const resourceType = url && isCloudinaryUrl(url, "video") ? "video" : requestedType || fallbackType;
  const publicId =
    cleanText(input.publicId, 300) ||
    (url ? publicIdFromCloudinaryUrl(url, resourceType) : "");

  if (!url && !publicId) return null;

  return {
    url,
    publicId,
    resourceType,
    alt: cleanText(input.alt, 200),
  };
}

/**
 * A product has at most one video. Returning null removes the field entirely,
 * which keeps the stored product small and makes "no video" unambiguous.
 */
export function normalizeProductVideo(input = {}) {
  const media = normalizeMediaAsset(input, "video");
  if (!media) return null;

  const publicId =
    media.publicId || publicIdFromCloudinaryUrl(media.url, "video");

  // A video URL without a Cloudinary public ID (for example a pasted direct
  // link) is still supported, but cannot be deleted from Cloudinary later.
  return {
    url: media.url,
    publicId: publicId.startsWith(PRODUCT_VIDEO_FOLDER) ? publicId : (publicId && isManagedPublicId(publicId) ? publicId : ""),
    posterUrl: safeMediaUrl(input.posterUrl) || cloudinaryPosterUrl(media.url),
    alt: cleanText(input.alt || media.alt, 200),
    resourceType: "video",
    mimeType: VIDEO_MIME_TYPES.has(input.mimeType) ? input.mimeType : "video/mp4",
    duration: Math.max(0, Math.round(Number(input.duration) || 0)),
    bytes: Math.max(0, Math.round(Number(input.bytes) || 0)),
  };
}

/**
 * One gallery item. Images and videos share this shape so the admin can order
 * them freely; the extra video fields are simply empty on image items.
 */
export function normalizeMediaItem(input = {}) {
  const raw = typeof input === "string" ? { url: input } : input;
  const media = normalizeMediaAsset(raw);
  if (!media) return null;

  if (media.resourceType === "video") return normalizeProductVideo({ ...raw, ...media });

  return {
    url: media.url,
    alt: media.alt,
    publicId: media.publicId,
    resourceType: "image",
  };
}

/** Keeps gallery order. Extra videos are dropped so a product has at most one. */
export function normalizeProductMediaList(input) {
  if (!Array.isArray(input)) return [];
  const items = [];
  let hasVideo = false;

  for (const raw of input) {
    const item = normalizeMediaItem(raw);
    if (!item) continue;
    if (item.resourceType === "video") {
      if (hasVideo) continue;
      hasVideo = true;
    }
    items.push(item);
  }
  return items;
}

export function countProductVideos(items) {
  return (Array.isArray(items) ? items : []).filter(
    (item) => item?.resourceType === "video"
  ).length;
}

export function countProductImages(items) {
  return (Array.isArray(items) ? items : []).filter(
    (item) => item?.resourceType !== "video" && item?.url
  ).length;
}

/**
 * The gallery source of truth. Older products have no `media` array, so fall
 * back to their images and append the old standalone `video` field last.
 */
export function productGalleryMedia(product) {
  const stored =
    Array.isArray(product?.media) && product.media.length
      ? product.media
      : Array.isArray(product?.images)
        ? product.images
        : [];
  const items = normalizeProductMediaList(stored);

  if (!items.some((item) => item.resourceType === "video") && product?.video?.url) {
    const legacy = normalizeProductVideo({ ...product.video, resourceType: "video" });
    if (legacy) items.push(legacy);
  }
  return items;
}

/** Image-only mirror of the gallery, used by cards, carts, sitemap, and OG tags. */
export function imageItemsFromMedia(items) {
  return (Array.isArray(items) ? items : [])
    .filter((item) => item?.resourceType !== "video" && item?.url)
    .map((item) => ({ url: item.url, alt: item.alt || "", publicId: item.publicId || "" }));
}

function selectionValues(selections) {
  const selected = new Map();
  if (Array.isArray(selections)) {
    for (const selection of selections) {
      const name = cleanText(selection?.name, 40);
      const value = cleanText(selection?.value, 60);
      if (name && value) selected.set(name, value);
    }
  } else if (selections && typeof selections === "object") {
    for (const [name, value] of Object.entries(selections)) {
      const n = cleanText(name, 40);
      const v = cleanText(value, 60);
      if (n && v) selected.set(n, v);
    }
  }
  return selected;
}

/** Ordered media attached to the currently selected option values. */
export function selectedOptionMedia(product, selections = {}) {
  const options = Array.isArray(product?.options) ? product.options : [];
  const entries = Array.isArray(product?.optionMedia) ? product.optionMedia : [];
  if (options.length === 0 || entries.length === 0) return [];

  const selected = selectionValues(selections);
  const media = [];
  for (const option of options) {
    const value = selected.get(option.name);
    if (!value) continue;

    for (const entry of entries) {
      if (cleanText(entry?.value, 60) !== value) continue;
      const nameMatch = cleanText(entry.optionName, 40) === option.name;
      const kindMatch = entry.optionKind === option.kind;
      if (!nameMatch && !kindMatch) continue;
      if (Array.isArray(entry.media) && entry.media.length) media.push(...entry.media);
    }
  }

  // One video total even when several selected values have their own video.
  return normalizeProductMediaList(media);
}

/**
 * Merge selected option media into the main ordered gallery:
 * - images replace image slots in order
 * - a general video keeps its exact slot unless an option supplies a video
 * - an option video replaces that slot (or is appended when there is none)
 */
export function galleryMediaForSelections(product, selections = {}) {
  const general = productGalleryMedia(product);
  const specific = selectedOptionMedia(product, selections);
  if (specific.length === 0) return general;

  const specificImages = imageItemsFromMedia(specific);
  const specificVideo = specific.find((item) => item.resourceType === "video") || null;
  let imageIndex = 0;
  let videoReplaced = false;

  const next = general.map((item) => {
    if (item?.resourceType === "video") {
      if (specificVideo && !videoReplaced) {
        videoReplaced = true;
        return specificVideo;
      }
      return item;
    }
    return specificImages[imageIndex++] || item;
  });

  while (imageIndex < specificImages.length) next.push(specificImages[imageIndex++]);
  if (specificVideo && !videoReplaced) next.push(specificVideo);
  return next;
}

/** First option-specific image URL for cart/checkout snapshots. */
export function imageForSelections(product, selections = {}) {
  return imageItemsFromMedia(selectedOptionMedia(product, selections))[0]?.url || "";
}

export function mediaIdentityKeys(asset) {
  if (!asset) return [];
  const keys = [];
  const publicId = cleanText(asset.publicId, 300);
  const url = safeMediaUrl(asset.url);
  if (publicId) keys.push(`id:${publicId}`);
  if (url) keys.push(`url:${url}`);
  return keys;
}

/** Assets present in `previous` but no longer referenced in `next`. */
export function diffMedia(previous = [], next = []) {
  const nextKeys = new Set(next.flatMap(mediaIdentityKeys));
  return previous.filter((asset) => !mediaIdentityKeys(asset).some((key) => nextKeys.has(key)));
}

function mediaAsset(input, alt = "") {
  const type = input?.resourceType === "video" ? "video" : "image";
  const media = normalizeMediaAsset(input, type);
  if (!media) return null;
  return { ...media, alt: media.alt || cleanText(alt, 200) };
}

/** Every Cloudinary/local asset stored on a product doc. */
export function mediaFromProduct(product) {
  if (!product) return [];
  const assets = [];

  // `productGalleryMedia` also picks up the legacy standalone video field.
  for (const item of productGalleryMedia(product)) {
    const asset = mediaAsset(item, product.name);
    if (asset) assets.push(asset);
  }

  for (const entry of Array.isArray(product.colorImages) ? product.colorImages : []) {
    for (const image of Array.isArray(entry?.images) ? entry.images : []) {
      const asset = mediaAsset({ ...image, resourceType: "image" }, entry?.color || "");
      if (asset) assets.push(asset);
    }
  }

  // Option values can contain images and one video each. These must be part of
  // the reference scan so removing an option does not delete a shared asset.
  for (const entry of Array.isArray(product.optionMedia) ? product.optionMedia : []) {
    for (const item of Array.isArray(entry?.media) ? entry.media : []) {
      const asset = mediaAsset(item, entry?.value || "");
      if (asset) assets.push(asset);
    }
  }

  const video = normalizeProductVideo(product.video);
  if (video) assets.push({ ...video, alt: video.alt || cleanText(product.name, 200) });

  const seen = new Set();
  return assets.filter((asset) => {
    const key = mediaIdentityKeys(asset)[0];
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export function mediaFromCategory(category) {
  if (!category) return [];
  const asset = normalizeMediaAsset(
    { url: category.image, publicId: category.imagePublicId, resourceType: "image" },
    "image"
  );
  return asset ? [asset] : [];
}

export function mediaFromCollection(collection) {
  if (!collection) return [];
  const asset = normalizeMediaAsset({ url: collection.image, resourceType: "image" }, "image");
  return asset ? [asset] : [];
}

export function mediaFromReview(review) {
  if (!review) return [];
  const asset = normalizeMediaAsset(
    { url: review.imageUrl, publicId: review.imagePublicId, resourceType: "image" },
    "image"
  );
  return asset ? [asset] : [];
}

export function mediaFromOrder(order) {
  if (!order) return [];
  const assets = [];
  for (const item of Array.isArray(order.items) ? order.items : []) {
    const asset = normalizeMediaAsset({ url: item?.image, resourceType: "image" }, "image");
    if (asset) assets.push(asset);
  }
  return assets;
}

export { PRODUCT_IMAGE_FOLDER, PRODUCT_VIDEO_FOLDER };
