// tests/product-media.test.js
// Pure helpers behind the ordered product gallery and safe media cleanup.

import test from "node:test";
import assert from "node:assert/strict";

import {
  cloudinaryPosterUrl,
  countProductImages,
  countProductVideos,
  diffMedia,
  imageItemsFromMedia,
  mediaFromProduct,
  normalizeProductMediaList,
  normalizeProductVideo,
  productGalleryMedia,
  publicIdFromCloudinaryUrl,
} from "../lib/productMedia.js";

const VIDEO_URL =
  "https://res.cloudinary.com/demo/video/upload/v1719307544/octagonetoys/product-videos/abc123.mp4";
const IMAGE_ONE =
  "https://res.cloudinary.com/demo/image/upload/v1/octagonetoys/products/one.jpg";
const IMAGE_TWO =
  "https://res.cloudinary.com/demo/image/upload/v1/octagonetoys/products/two.jpg";

test("normalizeProductVideo stores a single sanitized video", () => {
  const video = normalizeProductVideo({
    url: VIDEO_URL,
    publicId: "octagonetoys/product-videos/abc123",
    mimeType: "video/webm",
    duration: "12.4",
    bytes: "2048",
    alt: "Toy demo",
  });

  assert.equal(video.url, VIDEO_URL);
  assert.equal(video.resourceType, "video");
  assert.equal(video.mimeType, "video/webm");
  assert.equal(video.duration, 12);
  assert.equal(video.bytes, 2048);
  assert.equal(video.publicId, "octagonetoys/product-videos/abc123");
  assert.match(video.posterUrl, /so_0/);
});

test("normalizeProductVideo rejects unsafe URLs and empty input", () => {
  assert.equal(normalizeProductVideo(null), null);
  assert.equal(normalizeProductVideo({ url: "javascript:alert(1)" }), null);
  assert.equal(normalizeProductVideo({ url: "ftp://example.com/a.mp4" }), null);
});

test("Cloudinary public IDs and posters are derived from delivery URLs", () => {
  assert.equal(
    publicIdFromCloudinaryUrl(VIDEO_URL, "video"),
    "octagonetoys/product-videos/abc123"
  );
  assert.equal(
    cloudinaryPosterUrl(VIDEO_URL),
    "https://res.cloudinary.com/demo/video/upload/so_0/v1719307544/octagonetoys/product-videos/abc123.jpg"
  );
  assert.equal(publicIdFromCloudinaryUrl("https://example.com/a.jpg"), "");
});

test("diffMedia keeps assets that are still referenced by another URL form", () => {
  const before = [
    { url: VIDEO_URL, publicId: "octagonetoys/product-videos/abc123", resourceType: "video" },
    { url: "https://res.cloudinary.com/demo/image/upload/v1/octagonetoys/products/old.jpg", publicId: "octagonetoys/products/old", resourceType: "image" },
  ];
  const after = [
    // Same video, but the admin re-pasted the URL without its public ID.
    { url: VIDEO_URL, publicId: "", resourceType: "video" },
  ];

  const removed = diffMedia(before, after);
  assert.equal(removed.length, 1);
  assert.equal(removed[0].publicId, "octagonetoys/products/old");
});

test("mediaFromProduct collects main images, color images, and the video", () => {
  const assets = mediaFromProduct({
    name: "Toy",
    images: [{ url: "https://example.com/1.jpg", publicId: "octagonetoys/products/1" }],
    colorImages: [
      { color: "Red", images: [{ url: "https://example.com/red.jpg", publicId: "octagonetoys/products/red" }] },
    ],
    video: { url: VIDEO_URL, publicId: "octagonetoys/product-videos/abc123", resourceType: "video" },
  });

  assert.equal(assets.length, 3);
  assert.deepEqual(
    assets.map((asset) => asset.resourceType).sort(),
    ["image", "image", "video"]
  );
});

test("normalizeProductMediaList keeps gallery order and at most one video", () => {
  const media = normalizeProductMediaList([
    { url: IMAGE_ONE, publicId: "octagonetoys/products/one", resourceType: "image" },
    { url: VIDEO_URL, publicId: "octagonetoys/product-videos/abc123", resourceType: "video" },
    { url: IMAGE_TWO, publicId: "octagonetoys/products/two", resourceType: "image" },
    { url: VIDEO_URL, publicId: "octagonetoys/product-videos/second", resourceType: "video" },
  ]);

  assert.deepEqual(media.map((item) => item.resourceType), ["image", "video", "image"]);
  assert.deepEqual(media.map((item) => item.url), [IMAGE_ONE, VIDEO_URL, IMAGE_TWO]);
  assert.equal(countProductVideos(media), 1);
  assert.equal(countProductImages(media), 2);
});

test("productGalleryMedia falls back to legacy images and standalone video", () => {
  const gallery = productGalleryMedia({
    images: [{ url: IMAGE_ONE, publicId: "octagonetoys/products/one" }],
    video: { url: VIDEO_URL, publicId: "octagonetoys/product-videos/abc123" },
  });

  assert.deepEqual(gallery.map((item) => item.resourceType), ["image", "video"]);

  const ordered = productGalleryMedia({
    media: [
      { url: VIDEO_URL, resourceType: "video" },
      { url: IMAGE_ONE, resourceType: "image" },
    ],
    video: { url: VIDEO_URL, publicId: "octagonetoys/product-videos/abc123" },
  });
  assert.deepEqual(ordered.map((item) => item.resourceType), ["video", "image"]);
});

test("imageItemsFromMedia keeps only images in gallery order", () => {
  const images = imageItemsFromMedia([
    { url: IMAGE_ONE, resourceType: "image", alt: "One" },
    { url: VIDEO_URL, resourceType: "video" },
    { url: IMAGE_TWO, resourceType: "image", alt: "Two" },
  ]);

  assert.deepEqual(images.map((image) => image.url), [IMAGE_ONE, IMAGE_TWO]);
  assert.deepEqual(images.map((image) => image.alt), ["One", "Two"]);
});

test("mediaFromProduct uses the ordered media field without duplicating the video", () => {
  const assets = mediaFromProduct({
    name: "Toy",
    media: [
      { url: IMAGE_ONE, publicId: "octagonetoys/products/one", resourceType: "image" },
      { url: VIDEO_URL, publicId: "octagonetoys/product-videos/abc123", resourceType: "video" },
      { url: IMAGE_TWO, publicId: "octagonetoys/products/two", resourceType: "image" },
    ],
    video: { url: VIDEO_URL, publicId: "octagonetoys/product-videos/abc123", resourceType: "video" },
  });

  assert.equal(assets.length, 3);
  assert.deepEqual(
    assets.map((asset) => asset.resourceType).sort(),
    ["image", "image", "video"]
  );
});
