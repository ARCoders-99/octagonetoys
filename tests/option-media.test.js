// tests/option-media.test.js
// Media attached to Color/Size/Custom values and merged into the storefront gallery.

import test from "node:test";
import assert from "node:assert/strict";

import {
  colorImagesFromOptionMedia,
  normalizeOptionMedia,
  normalizeOptions,
  normalizeVariantLabel,
  optionMediaFromColorImages,
  optionMediaValidationError,
} from "../lib/productVariants.js";
import {
  galleryMediaForSelections,
  imageForSelections,
  mediaFromProduct,
} from "../lib/productMedia.js";

const VIDEO_URL =
  "https://res.cloudinary.com/demo/video/upload/v1719307544/octagonetoys/product-videos/abc123.mp4";
const OPTION_VIDEO_URL =
  "https://res.cloudinary.com/demo/video/upload/v1719307545/octagonetoys/product-videos/red.mp4";
const MAIN_ONE = "https://example.com/main-one.jpg";
const MAIN_TWO = "https://example.com/main-two.jpg";
const RED_ONE = "https://example.com/red-one.jpg";
const RED_TWO = "https://example.com/red-two.jpg";
const SMALL_ONE = "https://example.com/small-one.jpg";

function makeOptions() {
  return normalizeOptions([
    {
      kind: "color",
      name: "Color",
      values: [{ label: "Red", color: "#ff0000" }, { label: "Blue", color: "#0000ff" }],
    },
    {
      kind: "size",
      name: "Size",
      values: [{ label: "Small" }],
    },
  ]);
}

test("option labels are title cased while standard size codes stay uppercase", () => {
  const options = normalizeOptions([
    {
      kind: "size",
      name: "Size",
      values: [{ label: "medium" }, { label: "xl" }, { label: "extra large" }],
    },
    { kind: "color", name: "Color", values: [{ label: "dark blue", color: "#00008b" }] },
    { kind: "custom", name: "Material", values: [{ label: "wooden toy" }] },
  ]);

  assert.deepEqual(options.find((option) => option.kind === "size").values.map((v) => v.label), [
    "Medium",
    "XL",
    "Extra Large",
  ]);
  assert.equal(options.find((option) => option.kind === "color").values[0].label, "Dark Blue");
  assert.equal(options.find((option) => option.kind === "custom").values[0].label, "Wooden Toy");
  assert.equal(normalizeVariantLabel("medium blue", "custom"), "Medium Blue");
});

test("normalizeOptionMedia keeps valid values in stable option order", () => {
  const options = makeOptions();
  const normalized = normalizeOptionMedia(options, [
    {
      optionName: "Size",
      optionKind: "size",
      value: "Small",
      media: [{ url: SMALL_ONE, resourceType: "image" }],
    },
    {
      optionName: "Color",
      optionKind: "color",
      value: "Red",
      media: [
        { url: RED_ONE, resourceType: "image" },
        { url: VIDEO_URL, resourceType: "video" },
        { url: OPTION_VIDEO_URL, resourceType: "video" },
      ],
    },
    // Unknown/stale values are dropped.
    {
      optionName: "Color",
      optionKind: "color",
      value: "Green",
      media: [{ url: "https://example.com/green.jpg", resourceType: "image" }],
    },
  ]);

  assert.deepEqual(normalized.map((entry) => [entry.optionKind, entry.value]), [
    ["color", "Red"],
    ["size", "Small"],
  ]);
  assert.deepEqual(normalized[0].media.map((item) => item.resourceType), ["image", "video"]);
  assert.equal(normalized[1].media[0].url, SMALL_ONE);
});

test("option media migrates from colorImages and mirrors back for checkout", () => {
  const options = makeOptions();
  const migrated = optionMediaFromColorImages(options, [
    { color: "Red", images: [{ url: RED_ONE, publicId: "octagonetoys/products/red" }] },
  ]);
  const normalized = normalizeOptionMedia(options, migrated);
  const colorImages = colorImagesFromOptionMedia(options, normalized);

  assert.equal(normalized[0].optionKind, "color");
  assert.equal(colorImages.find((entry) => entry.color === "Red").images[0].url, RED_ONE);
  assert.deepEqual(colorImages.find((entry) => entry.color === "Blue").images, []);
});

test("optionMediaValidationError rejects multiple videos for one value", () => {
  const error = optionMediaValidationError([
    {
      optionName: "Color",
      optionKind: "color",
      value: "Red",
      media: [
        { url: VIDEO_URL, resourceType: "video" },
        { url: OPTION_VIDEO_URL, resourceType: "video" },
      ],
    },
  ]);

  assert.match(error, /at most 1 video/);
  assert.equal(optionMediaValidationError([{ media: [{ url: RED_ONE }] }]), "");
});

test("selected option media replaces image slots and the general video slot", () => {
  const product = {
    options: makeOptions(),
    media: [
      { url: MAIN_ONE, resourceType: "image" },
      { url: VIDEO_URL, resourceType: "video" },
      { url: MAIN_TWO, resourceType: "image" },
    ],
    optionMedia: [
      {
        optionName: "Color",
        optionKind: "color",
        value: "Red",
        media: [
          { url: RED_ONE, resourceType: "image" },
          { url: OPTION_VIDEO_URL, resourceType: "video" },
          { url: RED_TWO, resourceType: "image" },
        ],
      },
    ],
  };

  const gallery = galleryMediaForSelections(product, { Color: "Red", Size: "Small" });

  assert.deepEqual(gallery.map((item) => item.url), [RED_ONE, OPTION_VIDEO_URL, RED_TWO]);
  assert.equal(imageForSelections(product, { Color: "Red" }), RED_ONE);
});

test("a general video keeps its slot when the selected value has images only", () => {
  const product = {
    options: makeOptions(),
    media: [
      { url: MAIN_ONE, resourceType: "image" },
      { url: VIDEO_URL, resourceType: "video" },
      { url: MAIN_TWO, resourceType: "image" },
    ],
    optionMedia: [
      {
        optionName: "Size",
        optionKind: "size",
        value: "Small",
        media: [{ url: SMALL_ONE, resourceType: "image" }],
      },
    ],
  };

  const gallery = galleryMediaForSelections(product, { Color: "Blue", Size: "Small" });

  assert.deepEqual(gallery.map((item) => item.url), [SMALL_ONE, VIDEO_URL, MAIN_TWO]);
  assert.equal(gallery[1].resourceType, "video");
});

test("mediaFromProduct includes option-value images and videos for cleanup", () => {
  const assets = mediaFromProduct({
    name: "Toy",
    options: makeOptions(),
    media: [{ url: MAIN_ONE, resourceType: "image" }],
    optionMedia: [
      {
        optionName: "Color",
        optionKind: "color",
        value: "Red",
        media: [
          { url: RED_ONE, publicId: "octagonetoys/products/red", resourceType: "image" },
          { url: OPTION_VIDEO_URL, publicId: "octagonetoys/product-videos/red", resourceType: "video" },
        ],
      },
    ],
  });

  assert.deepEqual(assets.map((asset) => asset.resourceType).sort(), ["image", "image", "video"]);
  assert.ok(assets.some((asset) => asset.publicId === "octagonetoys/product-videos/red"));
});
