import { MAX_PRODUCT_IMAGES, MAX_PRODUCT_VIDEOS } from "./constants.js";
import {
  imageItemsFromMedia,
  normalizeMediaItem,
  normalizeProductMediaList,
} from "./productMedia.js";

const OPTION_KINDS = new Set(["color", "size", "custom"]);
const SIZE_ABBREVIATIONS = new Set(["XS", "S", "M", "L", "XL", "XXL", "XXXL"]);

function cleanText(value, max = 80) {
  return String(value ?? "").trim().slice(0, max);
}

function cleanHex(value) {
  const raw = cleanText(value, 20);
  if (!raw) return "";
  const normalized = raw.startsWith("#") ? raw : `#${raw}`;
  return /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(normalized) ? normalized.toLowerCase() : "";
}

/** "medium" -> "Medium", "dark blue" -> "Dark Blue"; XL/XXL stay uppercase. */
export function normalizeVariantLabel(value, kind = "custom") {
  const raw = cleanText(value, 60).replace(/\s+/g, " ");
  if (!raw) return "";

  const upper = raw.toUpperCase();
  if (kind === "size" && SIZE_ABBREVIATIONS.has(upper)) return upper;

  return raw
    .toLowerCase()
    .replace(/(^|[\s-])([a-z0-9])/g, (_, separator, char) => separator + char.toUpperCase())
    .slice(0, 60);
}

function uniqueByLabel(values) {
  const seen = new Set();
  const out = [];
  for (const value of values) {
    const key = value.label.toLowerCase();
    if (!value.label || seen.has(key)) continue;
    seen.add(key);
    out.push(value);
  }
  return out;
}

export function normalizeOptions(input) {
  if (!Array.isArray(input)) return [];

  const options = [];
  for (const raw of input) {
    const kind = OPTION_KINDS.has(raw?.kind) ? raw.kind : null;
    if (!kind) continue;

    const defaultName = kind === "color" ? "Color" : kind === "size" ? "Size" : "Custom";
    const name = cleanText(raw?.name, 40) || defaultName;

    const values = uniqueByLabel(
      (Array.isArray(raw?.values) ? raw.values : [])
        .map((entry) => {
          const label = normalizeVariantLabel(entry?.label, kind);
          if (!label) return null;
          const value = { label };
          if (kind === "color") value.color = cleanHex(entry?.color) || "#94a3b8";
          return value;
        })
        .filter(Boolean)
    );

    if (values.length === 0) continue;
    options.push({ name, kind, values });
  }

  // Keep at most one of each kind, in stable order Color/Size/Custom.
  const order = ["color", "size", "custom"];
  const byKind = new Map();
  for (const option of options) {
    if (!byKind.has(option.kind)) byKind.set(option.kind, option);
  }
  return order.map((kind) => byKind.get(kind)).filter(Boolean);
}

export function buildVariantKey(selections = []) {
  return selections
    .map((sel) => `${cleanText(sel?.name, 40)}:${cleanText(sel?.value, 60)}`)
    .join("|");
}

function normalizeSelections(options, rawSelections) {
  const map = new Map();
  if (Array.isArray(rawSelections)) {
    for (const sel of rawSelections) {
      const name = cleanText(sel?.name, 40);
      const value = cleanText(sel?.value, 60);
      if (name && value) map.set(name, value);
    }
  } else if (rawSelections && typeof rawSelections === "object") {
    for (const [name, value] of Object.entries(rawSelections)) {
      const n = cleanText(name, 40);
      const v = cleanText(value, 60);
      if (n && v) map.set(n, v);
    }
  }

  const selections = [];
  for (const option of options) {
    const value = map.get(option.name);
    if (!value) return null;
    const allowed = option.values.some((v) => v.label === value);
    if (!allowed) return null;
    selections.push({ name: option.name, value });
  }
  return selections;
}

function toIntOrNull(value) {
  if (value === "" || value === null || value === undefined) return null;
  const n = Number(value);
  if (!Number.isFinite(n)) return null;
  return Math.round(n);
}

export function generateVariantCombinations(options) {
  if (!options.length) return [];
  let combos = [[]];
  for (const option of options) {
    const next = [];
    for (const combo of combos) {
      for (const value of option.values) {
        next.push([...combo, { name: option.name, value: value.label }]);
      }
    }
    combos = next;
  }
  return combos.map((selections) => ({
    key: buildVariantKey(selections),
    selections,
  }));
}

export function normalizeVariants(options, inputVariants, { basePrice } = {}) {
  if (!options.length) return [];
  const allowedKeys = new Set(generateVariantCombinations(options).map((v) => v.key));
  const rawList = Array.isArray(inputVariants) ? inputVariants : [];
  const byKey = new Map();

  for (const raw of rawList) {
    const selections = normalizeSelections(options, raw?.selections);
    if (!selections) continue;
    const key = buildVariantKey(selections);
    if (!allowedKeys.has(key) || byKey.has(key)) continue;

    const stock = Math.max(0, toIntOrNull(raw?.stock) ?? 0);
    const rawPrice = raw?.price;
    let price = null;
    if (rawPrice !== "" && rawPrice !== null && rawPrice !== undefined) {
      const parsed = toIntOrNull(rawPrice);
      if (parsed !== null && parsed >= 0) price = parsed;
    }
    // Treat price equal to base as no override.
    if (price !== null && basePrice !== null && basePrice !== undefined && price === basePrice) {
      price = null;
    }

    const sku = cleanText(raw?.sku, 80);
    const isActive = raw?.isActive !== false;
    byKey.set(key, { key, selections, stock, price, sku, isActive });
  }

  // Ensure every combination exists (missing ones become inactive/zero-stock).
  const full = [];
  for (const combo of generateVariantCombinations(options)) {
    const existing = byKey.get(combo.key);
    full.push(
      existing || {
        key: combo.key,
        selections: combo.selections,
        stock: 0,
        price: null,
        sku: "",
        isActive: false,
      }
    );
  }
  return full;
}

export function normalizeColorImages(options, input, fallbackImages = []) {
  const colorOption = options.find((o) => o.kind === "color");
  if (!colorOption) return [];

  const byColor = new Map();
  const list = Array.isArray(input) ? input : [];
  for (const entry of list) {
    const color = normalizeVariantLabel(entry?.color, "color");
    if (!color || !colorOption.values.some((v) => v.label === color)) continue;
    const images = (Array.isArray(entry?.images) ? entry.images : [])
      .map((image) => {
        if (!image) return null;
        if (typeof image === "string") return { url: image.trim(), alt: "", publicId: "" };
        const url = cleanText(image?.url, 2000);
        if (!url) return null;
        return {
          url,
          alt: cleanText(image?.alt, 200),
          publicId: cleanText(image?.publicId, 300),
        };
      })
      .filter(Boolean);
    byColor.set(color, images);
  }

  return colorOption.values.map((value) => ({
    color: value.label,
    images: byColor.get(value.label) || [],
  }));
}

/** Validate raw option-value media before normalization silently drops extras. */
export function optionMediaValidationError(input) {
  if (!Array.isArray(input)) return "";

  for (const raw of input) {
    const requested = raw?.media ?? raw?.images;
    const media = Array.isArray(requested) ? requested : [];
    const videos = media.filter(
      (item) => normalizeMediaItem(item)?.resourceType === "video"
    ).length;
    const images = media.filter((item) => {
      const normalized = normalizeMediaItem(item);
      return normalized && normalized.resourceType !== "video" && normalized.url;
    }).length;

    if (videos > MAX_PRODUCT_VIDEOS) {
      return `Each option value can have at most ${MAX_PRODUCT_VIDEOS} video`;
    }
    if (images > MAX_PRODUCT_IMAGES) {
      return `Each option value can have at most ${MAX_PRODUCT_IMAGES} images`;
    }
  }
  return "";
}

/**
 * Generic media for any option value (Color, Size, or Custom). `optionKind`
 * keeps entries attached to the option even if the admin renames it later.
 */
export function normalizeOptionMedia(options, input) {
  if (!Array.isArray(options) || options.length === 0 || !Array.isArray(input)) return [];

  const byName = new Map(options.map((option) => [option.name, option]));
  const byKind = new Map(options.map((option) => [option.kind, option]));
  const byValue = new Map();

  for (const raw of input) {
    if (!raw || typeof raw !== "object") continue;

    const requestedName = cleanText(raw.optionName ?? raw.name, 40);
    const candidateKind = raw.optionKind ?? raw.kind;
    const requestedKind = OPTION_KINDS.has(candidateKind) ? candidateKind : "";
    const option = byName.get(requestedName) || (requestedKind ? byKind.get(requestedKind) : null);
    if (!option) continue;

    const value = normalizeVariantLabel(raw.value ?? raw.label, option.kind);
    if (!value || !option.values.some((entry) => entry.label === value)) continue;

    const media = normalizeProductMediaList(raw.media ?? raw.images);
    if (media.length === 0) continue;

    byValue.set(`${option.name}\u0000${value}`, {
      optionName: option.name,
      optionKind: option.kind,
      value,
      media,
    });
  }

  // Stable order follows the option/value order shown on the storefront.
  const normalized = [];
  for (const option of options) {
    for (const value of option.values) {
      const entry = byValue.get(`${option.name}\u0000${value.label}`);
      if (entry) normalized.push(entry);
    }
  }
  return normalized;
}

/** Migrate the old color-only image field into the generic option media shape. */
export function optionMediaFromColorImages(options, input) {
  const colorOption = Array.isArray(options)
    ? options.find((option) => option.kind === "color")
    : null;
  if (!colorOption || !Array.isArray(input)) return [];

  return input
    .map((entry) => ({
      optionName: colorOption.name,
      optionKind: "color",
      value: normalizeVariantLabel(entry?.color, "color"),
      media: Array.isArray(entry?.images) ? entry.images : [],
    }))
    .filter((entry) => entry.value);
}

/** Keep `colorImages` as an image-only mirror for older checkout consumers. */
export function colorImagesFromOptionMedia(options, optionMedia) {
  const colorOption = Array.isArray(options)
    ? options.find((option) => option.kind === "color")
    : null;
  if (!colorOption) return [];

  const normalized = normalizeOptionMedia(options, optionMedia);
  const byValue = new Map();
  for (const entry of normalized) {
    const isColorEntry = entry.optionKind === "color" || entry.optionName === colorOption.name;
    if (isColorEntry) byValue.set(entry.value, imageItemsFromMedia(entry.media));
  }

  return colorOption.values.map((value) => ({
    color: value.label,
    images: byValue.get(value.label) || [],
  }));
}

export function getProductStock(product) {
  if (product?.hasVariants && Array.isArray(product?.variants) && product.variants.length > 0) {
    return product.variants
      .filter((v) => v?.isActive !== false)
      .reduce((sum, v) => sum + Math.max(0, Number(v?.stock) || 0), 0);
  }
  return Math.max(0, Number(product?.stock) || 0);
}

export function getVariantByKey(product, key) {
  if (!product?.hasVariants || !Array.isArray(product?.variants)) return null;
  const wanted = cleanText(key, 300);
  if (!wanted) return null;
  return product.variants.find((v) => v?.key === wanted) || null;
}

export function getVariantPrice(product, variant) {
  const base = Number(product?.salePrice ?? 0) > 0 && Number(product.salePrice) < Number(product.price)
    ? Number(product.salePrice)
    : Number(product?.price) || 0;
  // Variant price override is an absolute price in paisa (regular price for that variant).
  // If product has a salePrice active, we keep sale behavior simple: use variant.price when set, else base effective.
  if (variant && variant.price !== null && variant.price !== undefined && variant.price !== "") {
    const p = Number(variant.price);
    if (Number.isFinite(p) && p >= 0) return p;
  }
  return base;
}

export function variantLabel(variant) {
  if (!variant?.selections?.length) return "";
  return variant.selections.map((s) => `${s.name}: ${s.value}`).join(" / ");
}

export function imagesForColor(product, colorLabel) {
  const general = Array.isArray(product?.images) ? product.images : [];
  const color = normalizeVariantLabel(colorLabel, "color");
  if (!color || !Array.isArray(product?.colorImages)) return general;
  const entry = product.colorImages.find((c) => c?.color === color);
  const colorSpecific = Array.isArray(entry?.images) ? entry.images.filter((img) => img?.url) : [];
  if (colorSpecific.length > 0) return colorSpecific;
  return general;
}
