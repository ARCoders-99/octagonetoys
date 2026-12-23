"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import AdminIcon from "@/components/admin/AdminIcon";
import { adminFetch } from "@/components/admin/adminFetch";
import { useAdminToast } from "@/components/admin/ToastProvider";
import {
  Card,
  ErrorBanner,
  Field,
  PageHeader,
  Spinner,
  buttonPrimary,
  buttonSecondary,
  inputClass,
} from "@/components/admin/ui";
import { formatPrice } from "@/lib/format";
import { AGE_BUCKET_OPTIONS, AGE_BUCKETS, hasAllAgeBuckets, normalizeAgeBuckets } from "@/lib/ageBuckets";
import {
  colorImagesFromOptionMedia,
  normalizeOptionMedia,
  normalizeVariantLabel,
  optionMediaFromColorImages,
  optionMediaValidationError,
} from "@/lib/productVariants";
import {
  ALLOWED_VIDEO_TYPES,
  MAX_PRODUCT_IMAGES,
  MAX_PRODUCT_VIDEOS,
  MAX_VIDEO_SIZE_BYTES,
} from "@/lib/constants";
import {
  countProductImages,
  countProductVideos,
  imageItemsFromMedia,
  normalizeProductMediaList,
  normalizeProductVideo,
  productGalleryMedia,
} from "@/lib/productMedia";

const DEFAULT_OPTIONS = [
  { name: "Color", kind: "color", enabled: false, values: [] },
  { name: "Size", kind: "size", enabled: false, values: [] },
  { name: "Custom", kind: "custom", enabled: false, values: [] },
];

const COLOR_PRESETS = [
  { name: "Red", hex: "#ff0000" },
  { name: "Blue", hex: "#3b82f6" },
  { name: "Green", hex: "#22c55e" },
  { name: "Yellow", hex: "#eab308" },
  { name: "Orange", hex: "#f97316" },
  { name: "Purple", hex: "#a855f7" },
  { name: "Pink", hex: "#ec4899" },
  { name: "Brown", hex: "#92400e" },
  { name: "Black", hex: "#1f2937" },
  { name: "White", hex: "#f8fafc" },
  { name: "Grey", hex: "#6b7280" },
  { name: "Gray", hex: "#6b7280" },
  { name: "Beige", hex: "#d6c8ad" },
  { name: "Cream", hex: "#fff1d6" },
  { name: "Gold", hex: "#eab308" },
  { name: "Silver", hex: "#cbd5e1" },
  { name: "Teal", hex: "#14b8a6" },
  { name: "Cyan", hex: "#06b6d4" },
  { name: "Magenta", hex: "#d946ef" },
  { name: "Maroon", hex: "#7f1d1d" },
  { name: "Navy", hex: "#1e3a8a" },
  { name: "Olive", hex: "#65a30d" },
  { name: "Lavender", hex: "#c084fc" },
  { name: "Turquoise", hex: "#2dd4bf" },
];

const EMPTY_FORM = {
  name: "",
  slug: "",
  sku: "",
  shortDescription: "",
  description: "",
  priceRupees: "",
  salePriceRupees: "",
  saleStart: "",
  saleEnd: "",
  stock: "0",
  lowStockThreshold: "5",
  isActive: true,
  isFeatured: false,
  ageBuckets: [],
  collectionIds: [],
  media: [],
  options: DEFAULT_OPTIONS,
  variants: [],
  optionMedia: [],
  hasVariants: false,
  metaTitle: "",
  metaDescription: "",
  metaKeywords: "",
};

function variantKeyFromSelections(selections) {
  return selections.map((s) => `${s.name}:${s.value}`).join("|");
}

function optionNameFor(option = {}) {
  return String(option.name || "").trim()
    || (option.kind === "color" ? "Color" : option.kind === "size" ? "Size" : "Custom");
}

function matchesOptionMediaEntry(entry, option, value) {
  if (!entry || entry.value !== value) return false;
  return entry.optionName === optionNameFor(option) || entry.optionKind === option.kind;
}

function findOptionMediaEntry(entries, option, value) {
  return (Array.isArray(entries) ? entries : []).find((entry) =>
    matchesOptionMediaEntry(entry, option, value));
}

function upsertOptionMediaEntry(entries, option, value, updateMedia) {
  const name = optionNameFor(option);
  const index = (Array.isArray(entries) ? entries : []).findIndex((entry) =>
    matchesOptionMediaEntry(entry, option, value));
  const media = updateMedia(index >= 0 ? entries[index].media || [] : []);

  if (index < 0) {
    return [...(Array.isArray(entries) ? entries : []), {
      optionName: name,
      optionKind: option.kind,
      value,
      media,
    }];
  }

  const next = [...entries];
  next[index] = {
    ...next[index],
    optionName: name,
    optionKind: option.kind,
    value,
    media,
  };
  return next;
}

function generateVariantsFromOptions(options, existingVariants = [], basePricePaisa = null) {
  const enabled = options.filter((o) => o.enabled && o.values.length > 0);
  if (enabled.length === 0) return [];
  let combos = [[]];
  for (const option of enabled) {
    const next = [];
    for (const combo of combos) {
      for (const value of option.values) {
        next.push([...combo, { name: option.name, value: value.label }]);
      }
    }
    combos = next;
  }
  const existingByKey = new Map((existingVariants || []).map((v) => [v.key, v]));
  return combos.map((selections) => {
    const key = variantKeyFromSelections(selections);
    const prev = existingByKey.get(key);
    return {
      key,
      selections,
      stock: prev ? String(prev.stock ?? 0) : "0",
      priceRupees: prev?.price != null ? String((Number(prev.price) / 100)) : "",
      sku: prev?.sku || "",
      isActive: prev ? prev.isActive !== false : true,
    };
  });
}

function syncGeneratedVariants(options, existingVariants = []) {
  const enabled = options
    .filter((option) => option.enabled)
    .map((option) => ({
      ...option,
      name: optionNameFor(option),
      values: (option.values || [])
        .map((value) => ({
          ...value,
          label: normalizeVariantLabel(value.label, option.kind),
        }))
        .filter((value) => value.label),
    }))
    .filter((option) => option.values.length > 0);

  return generateVariantsFromOptions(enabled, existingVariants);
}

function slugify(value = "") {
  return String(value)
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, "")
    .replace(/[\s_-]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function toDateInput(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toISOString().slice(0, 10);
}

export default function ProductForm({ productId = null }) {
  const isEdit = Boolean(productId);
  const router = useRouter();
  const toast = useAdminToast();

  const [form, setForm] = useState(EMPTY_FORM);
  const [slugTouched, setSlugTouched] = useState(false);
  const [collections, setCollections] = useState([]);
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadingVideo, setUploadingVideo] = useState(false);
  const [error, setError] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [colorSearch, setColorSearch] = useState("");
  const [colorSearchOpen, setColorSearchOpen] = useState(false);

  useEffect(() => {
    let active = true;

    const load = async () => {
      try {
        const collectionsData = await adminFetch("/api/admin/collections?limit=100");
        if (!active) return;
        setCollections(collectionsData.collections || []);

        if (isEdit) {
          const data = await adminFetch(`/api/admin/products/${productId}`);
          if (!active) return;
          const product = data.product;

          const loadedOptions = DEFAULT_OPTIONS.map((def) => {
            const found = (product.options || []).find((o) => o.kind === def.kind);
            if (!found) return { ...def, values: [] };
            return {
              name: found.name || def.name,
              kind: def.kind,
              enabled: true,
              values: (found.values || [])
                .map((v) => ({
                  label: normalizeVariantLabel(v.label, def.kind),
                  color: v.color || (def.kind === "color" ? "#94a3b8" : ""),
                }))
                .filter((v) => v.label),
            };
          });
          const loadedVariants = (product.variants || []).map((v) => ({
            key: v.key || variantKeyFromSelections(v.selections || []),
            selections: (v.selections || []).map((sel) => ({ name: sel.name, value: sel.value })),
            stock: String(v.stock ?? 0),
            priceRupees: v.price == null ? "" : String(Number(v.price) / 100),
            sku: v.sku || "",
            isActive: v.isActive !== false,
          }));
          const normalizedLoadedOptions = loadedOptions
            .filter((option) => option.enabled)
            .map((option) => ({
              name: optionNameFor(option),
              kind: option.kind,
              values: option.values
                .filter((value) => String(value.label || "").trim())
                .map((value) => ({ label: value.label, color: value.color || "" })),
            }));
          const storedOptionMedia = Array.isArray(product.optionMedia) && product.optionMedia.length
            ? product.optionMedia
            : optionMediaFromColorImages(normalizedLoadedOptions, product.colorImages);
          const loadedOptionMedia = normalizeOptionMedia(normalizedLoadedOptions, storedOptionMedia);
          setForm({
            name: product.name || "",
            slug: product.slug || "",
            sku: product.sku || "",
            shortDescription: product.shortDescription || "",
            description: product.description || "",
            priceRupees: String((Number(product.price) || 0) / 100),
            salePriceRupees:
              product.salePrice != null ? String(Number(product.salePrice) / 100) : "",
            saleStart: toDateInput(product.saleStart),
            saleEnd: toDateInput(product.saleEnd),
            stock: String(product.stock ?? 0),
            lowStockThreshold: String(product.lowStockThreshold ?? 5),
            isActive: product.isActive !== false,
            isFeatured: Boolean(product.isFeatured),
            ageBuckets: normalizeAgeBuckets(product.ageBuckets),
            collectionIds: (product.collectionIds || []).map((item) => item._id || item),
            // One ordered gallery: images and the optional video keep the
            // positions set in the admin.
            media: productGalleryMedia(product),
            options: loadedOptions,
            variants: loadedVariants,
            optionMedia: loadedOptionMedia,
            hasVariants: Boolean(product.hasVariants && (product.options || []).length > 0),
            metaTitle: product.metaTitle || "",
            metaDescription: product.metaDescription || "",
            metaKeywords: (product.metaKeywords || []).join(", "),
          });
          setSlugTouched(true);
        }
      } catch (requestError) {
        if (active) setError(requestError.message);
      } finally {
        if (active) setLoading(false);
      }
    };

    load();
    return () => {
      active = false;
    };
  }, [isEdit, productId]);

  const update = (event) => {
    const { name, value, type, checked } = event.target;
    setForm((current) => ({ ...current, [name]: type === "checkbox" ? checked : value }));
  };

  const updateName = (event) => {
    const value = event.target.value;
    setForm((current) => ({
      ...current,
      name: value,
      slug: slugTouched ? current.slug : slugify(value),
    }));
  };

  // The top-level stock box stays editable even with variants. Editing it
  // distributes the total across active variants so checkout stock checks work.
  const updateStock = (event) => {
    const total = Math.max(0, Math.round(Number(event.target.value) || 0));
    setForm((current) => {
      if (!current.hasVariants || current.variants.length === 0) {
        return { ...current, stock: String(total) };
      }

      let activeIndexes = current.variants
        .map((variant, index) => (variant.isActive !== false ? index : -1))
        .filter((index) => index >= 0);
      if (activeIndexes.length === 0) activeIndexes = [0];

      const base = Math.floor(total / activeIndexes.length);
      let remainder = total % activeIndexes.length;
      const activeSet = new Set(activeIndexes);
      const variants = current.variants.map((variant, index) => {
        if (!activeSet.has(index)) return variant;
        const share = base + (remainder > 0 ? 1 : 0);
        if (remainder > 0) remainder -= 1;
        return { ...variant, isActive: true, stock: String(share) };
      });

      return { ...current, stock: String(total), variants };
    });
  };

  const toggleCollection = (id) => {
    setForm((current) => ({
      ...current,
      collectionIds: current.collectionIds.includes(id)
        ? current.collectionIds.filter((item) => item !== id)
        : [...current.collectionIds, id],
    }));
  };

  const toggleAgeBucket = (value) => {
    setForm((current) => {
      if (value === "all") {
        return {
          ...current,
          ageBuckets: hasAllAgeBuckets(current.ageBuckets) ? [] : [...AGE_BUCKETS],
        };
      }

      const next = current.ageBuckets.includes(value)
        ? current.ageBuckets.filter((item) => item !== value)
        : [...current.ageBuckets, value];

      return { ...current, ageBuckets: normalizeAgeBuckets(next) };
    });
  };

  const setOption = (kind, patch) => {
    setForm((current) => {
      const previous = current.options.find((option) => option.kind === kind);
      const options = current.options.map((o) => (o.kind === kind ? { ...o, ...patch } : o));
      let optionMedia = current.optionMedia || [];

      if (patch.name !== undefined && previous) {
        const oldName = optionNameFor(previous);
        const nextName = optionNameFor({ ...previous, ...patch });
        optionMedia = optionMedia.map((entry) =>
          entry.optionName === oldName || entry.optionKind === kind
            ? { ...entry, optionName: nextName, optionKind: kind }
            : entry
        );
      }

      const variants = current.variants.length > 0
        ? syncGeneratedVariants(options, current.variants)
        : current.variants;

      return { ...current, options, optionMedia, variants };
    });
  };

  const addOptionValue = (kind) => {
    setForm((current) => ({
      ...current,
      options: current.options.map((o) => {
        if (o.kind !== kind) return o;
        const nextValue = kind === "color" ? { label: "", color: "#94a3b8" } : { label: "" };
        return { ...o, values: [...o.values, nextValue] };
      }),
    }));
  };

  const addPresetColor = (preset) => {
    setForm((current) => ({
      ...current,
      options: current.options.map((option) => {
        if (option.kind !== "color") return option;
        const alreadyAdded = option.values.some(
          (value) => normalizeVariantLabel(value.label, "color") === preset.name
        );
        if (alreadyAdded) return option;
        return {
          ...option,
          values: [...option.values, { label: preset.name, color: preset.hex }],
        };
      }),
    }));
    setColorSearch("");
    setColorSearchOpen(false);
  };

  const updateOptionValue = (kind, index, patch) => {
    const normalizedPatch = patch.label === undefined
      ? patch
      : { ...patch, label: normalizeVariantLabel(patch.label, kind) };

    setForm((current) => {
      const option = current.options.find((o) => o.kind === kind);
      const oldLabel = option?.values?.[index]?.label;
      const options = current.options.map((o) => {
        if (o.kind !== kind) return o;
        return { ...o, values: o.values.map((v, i) => (i === index ? { ...v, ...normalizedPatch } : v)) };
      });

      if (normalizedPatch.label === undefined || !option || !oldLabel) {
        return { ...current, options };
      }

      const optionMedia = (current.optionMedia || []).map((entry) =>
        matchesOptionMediaEntry(entry, option, oldLabel)
          ? { ...entry, value: normalizedPatch.label, optionName: optionNameFor(option) }
          : entry
      );
      return { ...current, options, optionMedia };
    });
  };

  const removeOptionValue = (kind, index) => {
    const option = form.options.find((o) => o.kind === kind);
    const value = option?.values?.[index]?.label;
    const removed = value ? findOptionMediaEntry(form.optionMedia, option, value) : null;
    for (const item of removed?.media || []) void releaseMedia(item);

    setForm((current) => {
      const options = current.options.map((o) => {
        if (o.kind !== kind) return o;
        return { ...o, values: o.values.filter((_, i) => i !== index) };
      });
      const optionMedia = (current.optionMedia || []).filter(
        (entry) => !(value && matchesOptionMediaEntry(entry, option, value))
      );
      const variants = current.variants.length > 0
        ? syncGeneratedVariants(options, current.variants)
        : current.variants;

      return { ...current, options, optionMedia, variants };
    });
  };

  const regenerateVariants = () => {
    const enabled = form.options
      .filter((option) => option.enabled)
      .map((option) => ({
        ...option,
        name: optionNameFor(option),
        values: option.values
          .map((value) => ({
            label: normalizeVariantLabel(value.label, option.kind),
            color: value.color || (option.kind === "color" ? "#94a3b8" : ""),
          }))
          .filter((value) => value.label),
      }))
      .filter((option) => option.values.length > 0);

    // Keep media attached when an admin only fixes whitespace in a label.
    const renamedMedia = (form.optionMedia || []).map((entry) => {
      const option = enabled.find((o) => o.name === entry.optionName || o.kind === entry.optionKind);
      const value = option?.values.find((v) => v.label === String(entry.value || "").trim());
      return value ? { ...entry, optionName: option.name, optionKind: option.kind, value: value.label } : entry;
    });
    const optionMedia = normalizeOptionMedia(enabled, renamedMedia);
    const kept = new Set(optionMedia.map((entry) => `${entry.optionName}\u0000${entry.value}`));
    for (const entry of renamedMedia) {
      const option = enabled.find((o) => o.name === entry.optionName || o.kind === entry.optionKind);
      if (!option) continue;
      const key = `${option.name}\u0000${entry.value}`;
      if (kept.has(key)) continue;
      for (const item of entry.media || []) void releaseMedia(item);
    }

    const variants = generateVariantsFromOptions(enabled, form.variants);
    setForm((current) => ({
      ...current,
      options: current.options.map((option) => {
        const updated = enabled.find((o) => o.kind === option.kind);
        return updated ? { ...option, name: updated.name, values: updated.values } : option;
      }),
      variants,
      optionMedia,
    }));
  };

  const updateVariant = (key, patch) => {
    setForm((current) => ({
      ...current,
      variants: current.variants.map((v) => (v.key === key ? { ...v, ...patch } : v)),
    }));
  };

  const uploadOptionImages = async (option, value, event) => {
    const files = [...(event.target.files || [])];
    event.target.value = "";
    if (!files.length) return;

    const entry = findOptionMediaEntry(form.optionMedia, option, value);
    const existingCount = countProductImages(entry?.media || []);
    if (files.length + existingCount > MAX_PRODUCT_IMAGES) {
      const message = `Each option value can have at most ${MAX_PRODUCT_IMAGES} images.`;
      setError(message);
      toast.error(message);
      return;
    }

    setUploading(true);
    setError("");
    try {
      const body = new FormData();
      files.forEach((file) => body.append("files", file));
      const data = await adminFetch("/api/admin/upload", { method: "POST", body });
      const images = (data.images || []).map((image) => ({ ...image, resourceType: "image" }));
      setForm((current) => ({
        ...current,
        optionMedia: upsertOptionMediaEntry(current.optionMedia, option, value, (media) => [
          ...media,
          ...images,
        ]),
      }));
    } catch (requestError) {
      const message = requestError.message || "Could not upload option images.";
      setError(message);
      toast.error(message);
    } finally {
      setUploading(false);
    }
  };

  const removeOptionMedia = (option, value, index) => {
    const removed = findOptionMediaEntry(form.optionMedia, option, value)?.media?.[index];
    if (removed) void releaseMedia(removed);
    setForm((current) => ({
      ...current,
      optionMedia: upsertOptionMediaEntry(current.optionMedia, option, value, (media) =>
        media.filter((_, itemIndex) => itemIndex !== index)),
    }));
  };

  const moveOptionMedia = (option, value, index, direction) => {
    setForm((current) => ({
      ...current,
      optionMedia: upsertOptionMediaEntry(current.optionMedia, option, value, (media) => {
        const next = [...media];
        const target = index + direction;
        if (target < 0 || target >= next.length) return media;
        [next[index], next[target]] = [next[target], next[index]];
        return next;
      }),
    }));
  };

  const uploadImages = async (event) => {
    const files = [...(event.target.files || [])];
    event.target.value = "";
    if (!files.length) return;

    if (files.length + countProductImages(form.media) > MAX_PRODUCT_IMAGES) {
      const message = `A product can have at most ${MAX_PRODUCT_IMAGES} images.`;
      setError(message);
      toast.error(message);
      return;
    }

    setUploading(true);
    setError("");
    try {
      const body = new FormData();
      files.forEach((file) => body.append("files", file));
      const data = await adminFetch("/api/admin/upload", { method: "POST", body });
      const images = (data.images || []).map((image) => ({ ...image, resourceType: "image" }));
      setForm((current) => ({
        ...current,
        media: [...current.media, ...images],
      }));
    } catch (requestError) {
      const message = requestError.message || "Could not upload images.";
      setError(message);
      toast.error(message);
    } finally {
      setUploading(false);
    }
  };

  // Removing from the form is not enough: release the Cloudinary asset once it
  // is no longer used. The API re-checks every collection before deleting, so
  // an image still used by an order/category/another product is kept.
  const releaseMedia = async (media) => {
    if (!media?.publicId && !String(media?.url || "").startsWith("/uploads/")) return;
    try {
      await adminFetch("/api/admin/media/release", {
        method: "POST",
        body: JSON.stringify({
          publicId: media.publicId || "",
          url: media.url || "",
          resourceType: media.resourceType || "image",
        }),
      });
    } catch (requestError) {
      setError(`Media was removed, but cleanup failed: ${requestError.message}`);
    }
  };

  const prepareVideoUpload = async (file, alt = "") => {
    const extension = String(file.name || "").split(".").pop()?.toLowerCase();
    if (!ALLOWED_VIDEO_TYPES.includes(file.type) && !["mp4", "webm"].includes(extension)) {
      throw new Error("Please upload an MP4 or WebM video.");
    }
    if (file.size > MAX_VIDEO_SIZE_BYTES) {
      throw new Error("Video is too large. Maximum size is 25 MB.");
    }

    setUploadingVideo(true);
    setError("");
    try {
      // Videos go straight to Cloudinary: Vercel caps Route Handler bodies at
      // 4.5 MB, which most product videos exceed.
      const signed = await adminFetch("/api/admin/upload/sign", {
        method: "POST",
        body: JSON.stringify({ fileName: file.name }),
      });

      const cloudBody = new FormData();
      cloudBody.append("file", file);
      cloudBody.append("api_key", signed.apiKey);
      cloudBody.append("timestamp", String(signed.timestamp));
      cloudBody.append("public_id", signed.publicId);
      cloudBody.append("allowed_formats", signed.allowedFormats);
      cloudBody.append("signature", signed.signature);

      const uploadResponse = await fetch(signed.uploadUrl, {
        method: "POST",
        body: cloudBody,
      });
      const uploaded = await uploadResponse.json().catch(() => ({}));
      if (!uploadResponse.ok) {
        throw new Error(uploaded?.error?.message || "Video upload failed");
      }
      if (uploaded.public_id !== signed.expectedPublicId) {
        throw new Error("Video upload did not match the requested asset");
      }
      if (!String(uploaded.secure_url || "").startsWith(`https://res.cloudinary.com/${signed.cloudName}/video/upload/`)) {
        throw new Error("Unexpected video delivery URL");
      }

      const video = normalizeProductVideo({
        url: uploaded.secure_url,
        publicId: uploaded.public_id,
        mimeType: ALLOWED_VIDEO_TYPES.includes(file.type) ? file.type : (extension === "webm" ? "video/webm" : "video/mp4"),
        duration: uploaded.duration || 0,
        bytes: uploaded.bytes || file.size || 0,
        alt: alt || form.name || "",
      });

      await adminFetch("/api/admin/media/register", {
        method: "POST",
        body: JSON.stringify(video),
      });
      return video;
    } finally {
      setUploadingVideo(false);
    }
  };

  // `replaceIndex` keeps a replacement video in its current gallery position.
  const uploadVideo = async (event, replaceIndex = null) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    const replacing =
      Number.isInteger(replaceIndex) && form.media[replaceIndex]?.resourceType === "video";
    if (!replacing && countProductVideos(form.media) >= MAX_PRODUCT_VIDEOS) {
      const message = `A product can have at most ${MAX_PRODUCT_VIDEOS} video.`;
      setError(message);
      toast.error(message);
      return;
    }

    try {
      const video = await prepareVideoUpload(file);
      const replaced = replacing ? form.media[replaceIndex] : null;
      setForm((current) => {
        const media = [...current.media];
        const target = Number.isInteger(replaceIndex) ? replaceIndex : -1;
        if (target >= 0 && media[target]?.resourceType === "video") {
          media[target] = video;
        } else if (countProductVideos(media) < MAX_PRODUCT_VIDEOS) {
          media.push(video);
        }
        return { ...current, media };
      });
      if (replaced) void releaseMedia(replaced);
    } catch (requestError) {
      const message = requestError.message || "Could not upload video.";
      setError(message);
      toast.error(message);
    }
  };

  const uploadOptionVideo = async (option, value, event, replaceIndex = null) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    const entry = findOptionMediaEntry(form.optionMedia, option, value);
    const media = entry?.media || [];
    const replacing =
      Number.isInteger(replaceIndex) && media[replaceIndex]?.resourceType === "video";
    if (!replacing && countProductVideos(media) >= MAX_PRODUCT_VIDEOS) {
      const message = `Each option value can have at most ${MAX_PRODUCT_VIDEOS} video.`;
      setError(message);
      toast.error(message);
      return;
    }

    try {
      const video = await prepareVideoUpload(file, `${optionNameFor(option)}: ${value}`);
      const replaced = replacing ? media[replaceIndex] : null;
      setForm((current) => ({
        ...current,
        optionMedia: upsertOptionMediaEntry(current.optionMedia, option, value, (list) => {
          const next = [...list];
          const target = Number.isInteger(replaceIndex) ? replaceIndex : -1;
          if (target >= 0 && next[target]?.resourceType === "video") {
            next[target] = video;
          } else if (countProductVideos(next) < MAX_PRODUCT_VIDEOS) {
            next.push(video);
          }
          return next;
        }),
      }));
      if (replaced) void releaseMedia(replaced);
    } catch (requestError) {
      const message = requestError.message || "Could not upload option video.";
      setError(message);
      toast.error(message);
    }
  };

  const addImageUrl = () => {
    const url = imageUrl.trim();
    if (!url) return;
    if (countProductImages(form.media) >= MAX_PRODUCT_IMAGES) {
      const message = `A product can have at most ${MAX_PRODUCT_IMAGES} images.`;
      setError(message);
      toast.error(message);
      return;
    }
    setForm((current) => ({
      ...current,
      media: [...current.media, { url, alt: current.name || "", publicId: "", resourceType: "image" }],
    }));
    setImageUrl("");
  };

  const removeMedia = (index) => {
    const removed = form.media[index];
    if (removed) void releaseMedia(removed);
    setForm((current) => ({
      ...current,
      media: current.media.filter((_, itemIndex) => itemIndex !== index),
    }));
  };

  const moveMedia = (index, direction) => {
    setForm((current) => {
      const media = [...current.media];
      const target = index + direction;
      if (target < 0 || target >= media.length) return current;
      [media[index], media[target]] = [media[target], media[index]];
      return { ...current, media };
    });
  };

  const updateMediaAlt = (index, value) => {
    setForm((current) => ({
      ...current,
      media: current.media.map((item, itemIndex) =>
        itemIndex === index ? { ...item, alt: value } : item
      ),
    }));
  };

  const submit = async (event) => {
    event.preventDefault();
    setError("");
    const fail = (message) => {
      setError(message);
      toast.error(message);
    };

    if (!form.name.trim()) {
      fail("Product name is required.");
      return;
    }

    const price = Number(form.priceRupees);
    if (!Number.isFinite(price) || price < 0) {
      fail("Enter a valid regular price.");
      return;
    }

    let salePrice = null;
    if (form.salePriceRupees !== "") {
      const parsed = Number(form.salePriceRupees);
      if (!Number.isFinite(parsed) || parsed < 0) {
        fail("Enter a valid sale price or leave it blank.");
        return;
      }
      if (parsed >= price) {
        fail("Sale price must be lower than the regular price.");
        return;
      }
      salePrice = Math.round(parsed * 100);
    }

    const ageBuckets = normalizeAgeBuckets(form.ageBuckets);
    if (ageBuckets.length === 0) {
      fail("Select at least one age group.");
      return;
    }

    if (countProductVideos(form.media) > MAX_PRODUCT_VIDEOS) {
      fail(`A product can have at most ${MAX_PRODUCT_VIDEOS} video.`);
      return;
    }
    const media = normalizeProductMediaList(form.media);
    if (countProductImages(media) > MAX_PRODUCT_IMAGES) {
      fail(`A product can have at most ${MAX_PRODUCT_IMAGES} images.`);
      return;
    }

    const enabledOptions = form.hasVariants
      ? form.options
          .filter((o) => o.enabled)
          .map((o) => ({
            name: String(o.name || "").trim() || (o.kind === "color" ? "Color" : o.kind === "size" ? "Size" : "Custom"),
            kind: o.kind,
            values: (o.values || [])
              .map((v) => ({ label: normalizeVariantLabel(v.label, o.kind), color: o.kind === "color" ? (String(v.color || "").trim() || "#94a3b8") : "" }))
              .filter((v) => v.label),
          }))
          .filter((o) => o.values.length > 0)
      : [];

    if (form.hasVariants && enabledOptions.length === 0) {
      fail("Add at least one option (Color, Size, or Custom) with values, or turn off variants.");
      return;
    }

    const variants = form.hasVariants
      ? (form.variants || []).map((v) => ({
          key: v.key,
          selections: v.selections,
          stock: Math.max(0, Math.round(Number(v.stock) || 0)),
          price: v.priceRupees === "" ? null : Math.round(Number(v.priceRupees) * 100),
          sku: String(v.sku || "").trim(),
          isActive: v.isActive !== false,
        }))
      : [];

    if (form.hasVariants && variants.filter((v) => v.isActive).length === 0) {
      fail("Generate variants and keep at least one variant active.");
      return;
    }

    const requestedOptionMedia = (form.optionMedia || []).filter((entry) =>
      enabledOptions.some((option) =>
        (option.name === entry.optionName || option.kind === entry.optionKind)
        && option.values.some((value) => value.label === entry.value)
      ));
    const optionMediaError = form.hasVariants ? optionMediaValidationError(requestedOptionMedia) : "";
    if (optionMediaError) {
      fail(optionMediaError);
      return;
    }
    const optionMedia = form.hasVariants
      ? normalizeOptionMedia(enabledOptions, requestedOptionMedia)
      : [];
    const colorImages = form.hasVariants
      ? colorImagesFromOptionMedia(enabledOptions, optionMedia)
      : [];

    const payload = {
      name: form.name.trim(),
      slug: form.slug || slugify(form.name),
      sku: form.sku.trim(),
      shortDescription: form.shortDescription.trim(),
      description: form.description.trim(),
      price: Math.round(price * 100),
      salePrice,
      saleStart: form.saleStart || null,
      saleEnd: form.saleEnd || null,
      stock: form.hasVariants ? variants.reduce((sum, v) => sum + (v.isActive !== false ? Math.max(0, Number(v.stock) || 0) : 0), 0) : Math.max(0, Math.round(Number(form.stock) || 0)),
      lowStockThreshold: Math.max(0, Math.round(Number(form.lowStockThreshold) || 0)),
      isActive: form.isActive,
      isFeatured: form.isFeatured,
      ageBuckets,
      collectionIds: form.collectionIds,
      images: imageItemsFromMedia(media),
      media,
      hasVariants: form.hasVariants && enabledOptions.length > 0,
      options: enabledOptions,
      variants,
      colorImages,
      optionMedia,
      metaTitle: form.metaTitle.trim(),
      metaDescription: form.metaDescription.trim(),
      metaKeywords: form.metaKeywords.split(",").map((keyword) => keyword.trim()).filter(Boolean),
    };

    setSaving(true);
    try {
      await adminFetch(isEdit ? `/api/admin/products/${productId}` : "/api/admin/products", {
        method: isEdit ? "PUT" : "POST",
        body: JSON.stringify(payload),
      });
      toast.success(isEdit ? "Product updated successfully." : "Product created successfully.");
      router.push("/admin/products");
      router.refresh();
    } catch (requestError) {
      const message = requestError.message || "Could not save product.";
      setError(message);
      toast.error(message);
      setSaving(false);
    }
  };

  const previewPrice = useMemo(() => {
    const price = Number(form.priceRupees) || 0;
    const sale = form.salePriceRupees === "" ? 0 : Number(form.salePriceRupees) || 0;
    return Math.round((sale > 0 && sale < price ? sale : price) * 100);
  }, [form.priceRupees, form.salePriceRupees]);

  const previewImage = useMemo(() => imageItemsFromMedia(form.media)[0], [form.media]);
  const hasVideo = countProductVideos(form.media) > 0;
  const coverIndex = form.media.findIndex((item) => item?.resourceType !== "video");
  const matchingColorPresets = colorSearch.trim()
    ? COLOR_PRESETS.filter((preset) =>
        preset.name.toLowerCase().includes(colorSearch.trim().toLowerCase())).slice(0, 16)
    : [];

  if (loading) return <Spinner label="Loading product…" />;

  return (
    <form onSubmit={submit} className="space-y-6">
      <PageHeader
        title={isEdit ? "Edit product" : "Add product"}
        description="Prices are entered in rupees and stored safely as integer paisa."
      >
        <Link href="/admin/products" className={buttonSecondary}>
          <AdminIcon name="close" className="h-4 w-4" />
          Cancel
        </Link>
        <button type="submit" disabled={saving} className={buttonPrimary}>
          <AdminIcon name="check" className="h-4 w-4" />
          {saving ? "Saving…" : isEdit ? "Save changes" : "Create product"}
        </button>
      </PageHeader>

      <ErrorBanner message={error} />

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          <Card>
            <h2 className="text-lg font-semibold text-slate-900">Basics</h2>
            <div className="mt-4 space-y-4">
              <Field label="Product name *">
                <input name="name" value={form.name} onChange={updateName} className={inputClass} placeholder="Rainbow wooden blocks" />
              </Field>

              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Slug" hint="Used in the product URL.">
                  <input
                    name="slug"
                    value={form.slug}
                    onChange={(event) => {
                      setSlugTouched(true);
                      update(event);
                    }}
                    className={inputClass}
                    placeholder="rainbow-wooden-blocks"
                  />
                </Field>
                <Field label="SKU" hint="Optional internal code.">
                  <input name="sku" value={form.sku} onChange={update} className={inputClass} placeholder="TOY-1042" />
                </Field>
              </div>

              <Field label="Short description" hint="Shown on product cards and in search results.">
                <textarea name="shortDescription" value={form.shortDescription} onChange={update} rows={2} className={inputClass} placeholder="A bright 40-piece set for early builders." />
              </Field>

              <Field label="Full description">
                <textarea name="description" value={form.description} onChange={update} rows={7} className={inputClass} placeholder="Materials, age range, safety details, what's in the box…" />
              </Field>
            </div>
          </Card>

          <Card>
            <h2 className="text-lg font-semibold text-slate-900">Pricing</h2>
            <p className="mt-1 text-xs text-slate-500">Enter amounts in rupees (Rs). Sale price is optional.</p>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <Field label="Regular price (Rs) *">
                <input name="priceRupees" type="number" min="0" step="0.01" value={form.priceRupees} onChange={update} className={inputClass} placeholder="2500" />
              </Field>
              <Field label="Sale price (Rs)" hint="Must be lower than the regular price.">
                <input name="salePriceRupees" type="number" min="0" step="0.01" value={form.salePriceRupees} onChange={update} className={inputClass} placeholder="1999" />
              </Field>
              <Field label="Sale starts">
                <input name="saleStart" type="date" value={form.saleStart} onChange={update} className={`${inputClass} cursor-pointer`} />
              </Field>
              <Field label="Sale ends">
                <input name="saleEnd" type="date" value={form.saleEnd} onChange={update} className={`${inputClass} cursor-pointer`} />
              </Field>
            </div>
          </Card>

          <Card>
            <h2 className="text-lg font-semibold text-slate-900">Inventory</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <Field
                label="Stock quantity"
                hint={form.hasVariants ? "Editing this distributes the total across active variants below." : undefined}
              >
                <input
                  name="stock"
                  type="number"
                  min="0"
                  step="1"
                  value={form.hasVariants ? String((form.variants || []).reduce((sum, v) => sum + (v.isActive !== false ? Math.max(0, Math.round(Number(v.stock) || 0)) : 0), 0)) : form.stock}
                  onChange={updateStock}
                  className={inputClass}
                />
              </Field>
              <Field label="Low-stock alert at" hint="Alert when stock reaches this number.">
                <input name="lowStockThreshold" type="number" min="0" step="1" value={form.lowStockThreshold} onChange={update} className={inputClass} />
              </Field>
            </div>
          </Card>

          <Card>
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h2 className="text-lg font-semibold text-slate-900">Product gallery</h2>
                <p className="text-xs text-slate-500">
                  Images and one video live in the same ordered list. Use the arrows to place the video anywhere; it appears in that exact spot on the product page. First image is the cover.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <label className={`${buttonSecondary} cursor-pointer`}>
                  <AdminIcon name="upload" className="h-4 w-4" />
                  {uploading ? "Uploading…" : "Upload images"}
                  <input type="file" accept="image/*" multiple onChange={uploadImages} className="hidden" disabled={uploading} />
                </label>
                {!hasVideo && (
                  <label className={`${buttonSecondary} cursor-pointer`}>
                    <span aria-hidden="true">▶</span>
                    {uploadingVideo ? "Uploading…" : "Add video"}
                    <input
                      type="file"
                      accept="video/mp4,video/webm"
                      onChange={(event) => uploadVideo(event)}
                      className="hidden"
                      disabled={uploadingVideo}
                    />
                  </label>
                )}
              </div>
            </div>

            <div className="mt-4 flex gap-2">
              <input
                value={imageUrl}
                onChange={(event) => setImageUrl(event.target.value)}
                placeholder="https://… image URL"
                className={inputClass}
              />
              <button type="button" onClick={addImageUrl} className={buttonSecondary}>
                <AdminIcon name="plus" className="h-4 w-4" />
                Add URL
              </button>
            </div>

            {form.media.length === 0 ? (
              <div className="mt-4 rounded-md border border-dashed border-slate-300 px-4 py-8 text-center text-sm text-slate-400">
                No media yet. Upload at least one image so customers can see the toy.
              </div>
            ) : (
              <ul className="mt-4 grid gap-3 sm:grid-cols-2">
                {form.media.map((item, index) => {
                  const isVideoItem = item?.resourceType === "video";
                  return (
                    <li key={`${item.url}-${index}`} className="rounded-md border border-slate-200 p-3">
                      <div className="flex gap-3">
                        <div className={`relative h-20 w-20 shrink-0 overflow-hidden rounded-lg ${isVideoItem ? "bg-slate-900" : "bg-slate-100"}`}>
                          {isVideoItem ? (
                            <>
                              {item.posterUrl ? (
                                <Image src={item.posterUrl} alt={item.alt || "Video poster"} fill sizes="80px" className="object-cover opacity-80" />
                              ) : (
                                <span className="absolute inset-0 grid place-items-center text-2xl text-white" aria-hidden="true">▶</span>
                              )}
                              <span className="absolute inset-0 z-10 grid place-items-center">
                                <span className="grid h-8 w-8 place-items-center rounded-full bg-black/65 text-xs text-white" aria-hidden="true">▶</span>
                              </span>
                              <span className="absolute bottom-1 left-1 z-20 rounded bg-black/70 px-1.5 py-0.5 text-[9px] font-medium text-white">Video</span>
                            </>
                          ) : (
                            <Image src={item.url} alt={item.alt || "Product image"} fill sizes="80px" className="object-cover" />
                          )}
                          {!isVideoItem && index === coverIndex && (
                            <span className="absolute left-1 top-1 rounded bg-slate-900 px-1.5 py-0.5 text-[9px] font-medium text-white">
                              Cover
                            </span>
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <input
                            value={item.alt || ""}
                            onChange={(event) => updateMediaAlt(index, event.target.value)}
                            placeholder={isVideoItem ? "Video alt text" : "Alt text"}
                            className="w-full rounded-lg border border-slate-200 px-2 py-1.5 text-xs outline-none focus:border-slate-900"
                          />
                          <p className="mt-1 truncate text-[10px] text-slate-400">{item.url}</p>
                          <div className="mt-2 flex flex-wrap items-center gap-1">
                            <button type="button" onClick={() => moveMedia(index, -1)} disabled={index === 0} aria-label="Move item up" className="inline-flex items-center rounded border border-slate-300 px-1.5 py-1 text-slate-600 disabled:opacity-40">
                              <AdminIcon name="arrowUp" className="h-3.5 w-3.5" />
                            </button>
                            <button type="button" onClick={() => moveMedia(index, 1)} disabled={index === form.media.length - 1} aria-label="Move item down" className="inline-flex items-center rounded border border-slate-300 px-1.5 py-1 text-slate-600 disabled:opacity-40">
                              <AdminIcon name="arrowDown" className="h-3.5 w-3.5" />
                            </button>
                            {isVideoItem && (
                              <label className="inline-flex cursor-pointer items-center rounded border border-slate-300 px-2 py-1 text-[11px] font-medium text-slate-700 hover:border-slate-900">
                                Replace
                                <input
                                  type="file"
                                  accept="video/mp4,video/webm"
                                  onChange={(event) => uploadVideo(event, index)}
                                  className="hidden"
                                  disabled={uploadingVideo}
                                />
                              </label>
                            )}
                            <button type="button" onClick={() => removeMedia(index)} className="ml-auto inline-flex items-center gap-1.5 rounded border border-slate-300 px-2 py-1 text-[11px] font-medium text-slate-700 hover:border-slate-900 hover:text-slate-900">
                              <AdminIcon name="trash" className="h-3.5 w-3.5" />
                              Remove
                            </button>
                          </div>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
            {hasVideo && (
              <p className="mt-3 text-[11px] text-slate-400">
                Only one video is allowed. Move it with the arrows to change where it appears in the gallery.
              </p>
            )}
          </Card>

          <Card>
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold text-slate-900">Options & variants</h2>
                <p className="text-xs text-slate-500">Add Color / Size / Custom options. Variants control stock and optional price per combination.</p>
              </div>
              <label className="flex items-center gap-2 rounded-md border border-slate-200 px-3 py-2 text-sm">
                <input type="checkbox" checked={form.hasVariants} onChange={(e) => setForm((c) => ({ ...c, hasVariants: e.target.checked }))} className="h-4 w-4 cursor-pointer rounded text-slate-900" />
                <span className="font-medium text-slate-700">This product has options</span>
              </label>
            </div>

            {form.hasVariants && (
              <div className="mt-4 space-y-4">
                {form.options.map((option) => (
                  <div key={option.kind} className="rounded-xl border border-slate-200 p-4">
                    <div className="flex flex-wrap items-center gap-3">
                      <label className="flex cursor-pointer items-center gap-2 text-sm font-semibold text-slate-900">
                        <input type="checkbox" checked={option.enabled} onChange={(e) => setOption(option.kind, { enabled: e.target.checked })} className="h-4 w-4 cursor-pointer rounded text-slate-900" />
                        {option.kind === "color" ? "Color" : option.kind === "size" ? "Size" : "Custom option"}
                      </label>
                      {option.kind === "custom" && option.enabled && (
                        <input
                          value={option.name}
                          onChange={(e) => setOption(option.kind, { name: e.target.value })}
                          className="w-48 rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-slate-900"
                          placeholder="Option name (e.g. Material)"
                        />
                      )}
                      {option.enabled && (
                        <div className="ml-auto flex flex-wrap items-center gap-2">
                          {option.kind === "color" && (
                            <button
                              type="button"
                              onClick={() => setColorSearchOpen((open) => !open)}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 hover:border-slate-900"
                            >
                              <AdminIcon name="search" className="h-3.5 w-3.5" />
                              {colorSearchOpen ? "Close search" : "Search colors"}
                            </button>
                          )}
                          <button type="button" onClick={() => addOptionValue(option.kind)} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 hover:border-slate-900">
                            <AdminIcon name="plus" className="h-3.5 w-3.5" /> Add value
                          </button>
                        </div>
                      )}
                    </div>

                    {option.enabled && (
                      <div className="mt-3 space-y-2">
                        {option.kind === "color" && colorSearchOpen && (
                          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                            <input
                              value={colorSearch}
                              onChange={(event) => setColorSearch(event.target.value)}
                              placeholder="Search a color, e.g. Red or Navy"
                              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-slate-900"
                            />
                            <div className="mt-2 flex flex-wrap gap-2">
                              {matchingColorPresets.map((preset) => (
                                <button
                                  key={`${preset.name}-${preset.hex}`}
                                  type="button"
                                  onClick={() => addPresetColor(preset)}
                                  className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:border-slate-900"
                                >
                                  <span
                                    className="h-3.5 w-3.5 rounded-full border border-black/10"
                                    style={{ backgroundColor: preset.hex }}
                                    aria-hidden="true"
                                  />
                                  {preset.name}
                                </button>
                              ))}
                              {matchingColorPresets.length === 0 && (
                                <p className="text-xs text-slate-400">
                                  {colorSearch.trim()
                                    ? "No preset found. Add a custom color below."
                                    : "Type a color name to find a preset."}
                                </p>
                              )}
                            </div>
                          </div>
                        )}
                        {option.values.length === 0 && <p className="text-xs text-slate-400">No values yet.</p>}
                        {option.values.map((value, index) => (
                          <div key={index} className="flex flex-wrap items-center gap-2">
                            {option.kind === "color" && (
                              <input type="color" value={value.color || "#94a3b8"} onChange={(e) => updateOptionValue(option.kind, index, { color: e.target.value })} className="h-10 w-10 cursor-pointer rounded border border-slate-200 bg-white p-1" aria-label="Pick color" />
                            )}
                            <input
                              value={value.label}
                              onChange={(e) => updateOptionValue(option.kind, index, { label: e.target.value })}
                              className="min-w-[160px] flex-1 rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-slate-900"
                              placeholder={option.kind === "color" ? "Color name (e.g. Red)" : option.kind === "size" ? "Size (e.g. Small)" : "Value (e.g. Wood)"}
                            />
                            {option.kind === "color" && (
                              <input
                                value={value.color || ""}
                                onChange={(e) => updateOptionValue(option.kind, index, { color: e.target.value })}
                                className="w-28 rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-slate-900"
                                placeholder="#ff0000"
                              />
                            )}
                            <button type="button" onClick={() => removeOptionValue(option.kind, index)} className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-2.5 py-2 text-xs font-medium text-slate-700 hover:border-slate-900">
                              <AdminIcon name="trash" className="h-3.5 w-3.5" /> Remove
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}

                <div className="flex flex-wrap items-center gap-3">
                  <button type="button" onClick={regenerateVariants} className={buttonPrimary}>
                    <AdminIcon name="refresh" className="h-4 w-4" /> Generate
                  </button>
                  <p className="text-xs text-slate-500">Generate after changing options/values. Existing stock, price, and SKU are kept where possible.</p>
                </div>

                {form.variants.length > 0 && (
                  <div className="overflow-auto rounded-xl border border-slate-200">
                    <table className="min-w-full text-sm">
                      <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                        <tr>
                          <th className="px-3 py-2">Variant</th>
                          <th className="px-3 py-2">Stock</th>
                          <th className="px-3 py-2">Price override (Rs)</th>
                          <th className="px-3 py-2">SKU</th>
                          <th className="px-3 py-2">Active</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {form.variants.map((variant) => (
                          <tr key={variant.key}>
                            <td className="px-3 py-2 font-medium text-slate-800">{(variant.selections || []).map((s) => s.value).join(" / ")}</td>
                            <td className="px-3 py-2"><input type="number" min="0" value={variant.stock} onChange={(e) => updateVariant(variant.key, { stock: e.target.value })} className="w-24 rounded-lg border border-slate-200 px-2 py-1.5 text-sm" /></td>
                            <td className="px-3 py-2"><input type="number" min="0" step="0.01" value={variant.priceRupees} onChange={(e) => updateVariant(variant.key, { priceRupees: e.target.value })} className="w-28 rounded-lg border border-slate-200 px-2 py-1.5 text-sm" placeholder="Use base" /></td>
                            <td className="px-3 py-2"><input value={variant.sku} onChange={(e) => updateVariant(variant.key, { sku: e.target.value })} className="w-32 rounded-lg border border-slate-200 px-2 py-1.5 text-sm" placeholder="Optional" /></td>
                            <td className="px-3 py-2"><input type="checkbox" checked={variant.isActive !== false} onChange={(e) => updateVariant(variant.key, { isActive: e.target.checked })} className="h-4 w-4 cursor-pointer rounded text-slate-900" /></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {form.options.some((option) => option.enabled && option.values.length > 0) && (
                  <div className="space-y-3">
                    <div>
                      <h3 className="text-sm font-semibold text-slate-900">Media by option value</h3>
                      <p className="text-xs text-slate-500">
                        Upload images and one video for each Color, Size, or Custom value. Selecting that value on the storefront shows this media in the gallery. Values without media use the main product gallery.
                      </p>
                    </div>

                    {form.options
                      .filter((option) => option.enabled && option.values.length > 0)
                      .map((option) => {
                        const normalizedOption = { ...option, name: optionNameFor(option) };
                        const label = option.kind === "color" ? "Color" : option.kind === "size" ? "Size" : "Custom";
                        const heading = normalizedOption.name === label ? label : `${label} — ${normalizedOption.name}`;
                        return (
                          <div key={option.kind} className="rounded-xl border border-slate-200 p-3">
                            <p className="text-sm font-semibold text-slate-800">
                              {heading}
                            </p>

                            <div className="mt-3 space-y-3">
                              {option.values
                                .filter((value) => String(value.label || "").trim())
                                .map((value) => {
                                  const valueLabel = String(value.label).trim();
                                  const media =
                                    findOptionMediaEntry(form.optionMedia, normalizedOption, valueLabel)?.media || [];
                                  const hasOptionVideo = countProductVideos(media) > 0;
                                  return (
                                    <div key={valueLabel} className="rounded-lg border border-slate-200 bg-slate-50/60 p-3">
                                      <div className="flex flex-wrap items-center justify-between gap-2">
                                        <p className="text-sm font-semibold text-slate-800">{valueLabel}</p>
                                        <div className="flex flex-wrap gap-2">
                                          <label className={`${buttonSecondary} cursor-pointer`}>
                                            <AdminIcon name="upload" className="h-4 w-4" />
                                            {uploading ? "Uploading…" : "Upload images"}
                                            <input
                                              type="file"
                                              accept="image/*"
                                              multiple
                                              onChange={(event) => uploadOptionImages(normalizedOption, valueLabel, event)}
                                              className="hidden"
                                              disabled={uploading}
                                            />
                                          </label>
                                          {!hasOptionVideo && (
                                            <label className={`${buttonSecondary} cursor-pointer`}>
                                              <span aria-hidden="true">▶</span>
                                              {uploadingVideo ? "Uploading…" : "Add video"}
                                              <input
                                                type="file"
                                                accept="video/mp4,video/webm"
                                                onChange={(event) => uploadOptionVideo(normalizedOption, valueLabel, event)}
                                                className="hidden"
                                                disabled={uploadingVideo}
                                              />
                                            </label>
                                          )}
                                        </div>
                                      </div>

                                      {media.length === 0 ? (
                                        <p className="mt-2 text-[11px] text-slate-400">No media attached to this value yet.</p>
                                      ) : (
                                        <div className="mt-3 grid gap-2 sm:grid-cols-3">
                                          {media.map((item, mediaIndex) => {
                                            const isVideoItem = item?.resourceType === "video";
                                            return (
                                              <div key={`${item.url}-${mediaIndex}`} className="rounded-lg border border-slate-200 bg-white p-2">
                                                <div className={`relative aspect-square overflow-hidden rounded ${isVideoItem ? "bg-slate-900" : "bg-slate-100"}`}>
                                                  {isVideoItem ? (
                                                    <>
                                                      {item.posterUrl ? (
                                                        <Image src={item.posterUrl} alt={item.alt || "Video poster"} fill sizes="120px" className="object-cover opacity-80" />
                                                      ) : (
                                                        <span className="absolute inset-0 grid place-items-center text-xl text-white" aria-hidden="true">▶</span>
                                                      )}
                                                      <span className="absolute inset-0 z-10 grid place-items-center">
                                                        <span className="grid h-7 w-7 place-items-center rounded-full bg-black/65 text-[10px] text-white" aria-hidden="true">▶</span>
                                                      </span>
                                                    </>
                                                  ) : (
                                                    <Image src={item.url} alt={item.alt || valueLabel} fill sizes="120px" className="object-cover" />
                                                  )}
                                                  <span className="absolute bottom-1 left-1 rounded bg-black/70 px-1.5 py-0.5 text-[9px] font-medium text-white">
                                                    {isVideoItem ? "Video" : `Image ${mediaIndex + 1}`}
                                                  </span>
                                                </div>
                                                <div className="mt-2 flex flex-wrap items-center gap-1">
                                                  <button type="button" onClick={() => moveOptionMedia(normalizedOption, valueLabel, mediaIndex, -1)} disabled={mediaIndex === 0} aria-label="Move option media up" className="inline-flex items-center rounded border border-slate-300 px-1.5 py-1 text-slate-600 disabled:opacity-40">
                                                    <AdminIcon name="arrowUp" className="h-3.5 w-3.5" />
                                                  </button>
                                                  <button type="button" onClick={() => moveOptionMedia(normalizedOption, valueLabel, mediaIndex, 1)} disabled={mediaIndex === media.length - 1} aria-label="Move option media down" className="inline-flex items-center rounded border border-slate-300 px-1.5 py-1 text-slate-600 disabled:opacity-40">
                                                    <AdminIcon name="arrowDown" className="h-3.5 w-3.5" />
                                                  </button>
                                                  {isVideoItem && (
                                                    <label className="inline-flex cursor-pointer items-center rounded border border-slate-300 px-2 py-1 text-[11px] font-medium text-slate-700 hover:border-slate-900">
                                                      Replace
                                                      <input
                                                        type="file"
                                                        accept="video/mp4,video/webm"
                                                        onChange={(event) => uploadOptionVideo(normalizedOption, valueLabel, event, mediaIndex)}
                                                        className="hidden"
                                                        disabled={uploadingVideo}
                                                      />
                                                    </label>
                                                  )}
                                                  <button type="button" onClick={() => removeOptionMedia(normalizedOption, valueLabel, mediaIndex)} className="ml-auto inline-flex items-center gap-1 rounded border border-slate-300 px-2 py-1 text-[11px] font-medium text-slate-700 hover:border-slate-900">
                                                    <AdminIcon name="trash" className="h-3.5 w-3.5" /> Remove
                                                  </button>
                                                </div>
                                              </div>
                                            );
                                          })}
                                        </div>
                                      )}
                                    </div>
                                  );
                                })}
                            </div>
                          </div>
                        );
                      })}
                  </div>
                )}
              </div>
            )}
          </Card>

        </div>

        <div className="space-y-6">
          <Card>
            <h2 className="text-lg font-semibold text-slate-900">Visibility</h2>
            <div className="mt-4 space-y-3">
              <label className="flex cursor-pointer items-center justify-between gap-3 rounded-md border border-slate-200 px-3 py-2.5">
                <span>
                  <span className="block text-sm font-medium text-slate-900">Active</span>
                  <span className="block text-xs text-slate-500">Visible on the storefront.</span>
                </span>
                <input type="checkbox" name="isActive" checked={form.isActive} onChange={update} className="h-4 w-4 cursor-pointer rounded text-slate-900" />
              </label>
              <label className="flex cursor-pointer items-center justify-between gap-3 rounded-md border border-slate-200 px-3 py-2.5">
                <span>
                  <span className="block text-sm font-medium text-slate-900">Featured</span>
                  <span className="block text-xs text-slate-500">Show in featured sections.</span>
                </span>
                <input type="checkbox" name="isFeatured" checked={form.isFeatured} onChange={update} className="h-4 w-4 cursor-pointer rounded text-slate-900" />
              </label>
            </div>

            {form.slug && (
              <p className="mt-3 break-all rounded-lg bg-slate-50 px-2.5 py-2 text-[11px] text-slate-500">
                /product/{form.slug}
              </p>
            )}
          </Card>

          <Card>
            <h2 className="text-lg font-semibold text-slate-900">Preview</h2>
            <div className="mt-3 overflow-hidden rounded-lg border border-slate-200">
              <div className="relative aspect-square bg-slate-100">
                {previewImage?.url ? (
                  <Image src={previewImage.url} alt={previewImage.alt || form.name || "Preview"} fill sizes="300px" className="object-cover" />
                ) : (
                  <div className="grid h-full place-items-center text-slate-300">
                    <AdminIcon name="imageOff" className="h-8 w-8" />
                  </div>
                )}
              </div>
              <div className="p-3">
                <p className="line-clamp-2 text-sm font-medium text-slate-900">{form.name || "Product name"}</p>
                <p className="mt-1 text-base font-semibold text-slate-900">{formatPrice(previewPrice)}</p>
              </div>
            </div>
          </Card>

          <Card>
            <h2 className="text-lg font-semibold text-slate-900">Collections</h2>
            <p className="text-xs text-slate-500">Choose where this product appears.</p>
            <div className="mt-3 max-h-64 space-y-1.5 overflow-auto pr-1">
              {collections.length === 0 && (
                <p className="text-xs text-slate-400">No collections yet.</p>
              )}
              {collections.map((collection) => (
                <label key={collection._id} className="flex cursor-pointer items-center gap-2 rounded-lg px-1 py-1.5 text-sm hover:bg-slate-50">
                  <input
                    type="checkbox"
                    checked={form.collectionIds.includes(collection._id)}
                    onChange={() => toggleCollection(collection._id)}
                    className="h-4 w-4 cursor-pointer rounded text-slate-900"
                  />
                  <span className="font-semibold text-slate-700">{collection.name}</span>
                  <span className="ml-auto text-[10px] text-slate-400">{collection.productCount ?? 0}</span>
                </label>
              ))}
            </div>
          </Card>

          <Card>
            <h2 className="text-lg font-semibold text-slate-900">Age group *</h2>
            <p className="text-xs text-slate-500">
              Select which age groups can use this product. Choose at least one.
            </p>
            <div className="mt-3 space-y-1.5">
              <label className="flex cursor-pointer items-center gap-2 rounded-lg px-1 py-1.5 text-sm hover:bg-slate-50">
                <input
                  type="checkbox"
                  checked={hasAllAgeBuckets(form.ageBuckets)}
                  onChange={() => toggleAgeBucket("all")}
                  className="h-4 w-4 cursor-pointer rounded text-slate-900"
                />
                <span className="font-semibold text-slate-700">All ages</span>
              </label>
              {AGE_BUCKET_OPTIONS.map((option) => (
                <label
                  key={option.value}
                  className="flex cursor-pointer items-center gap-2 rounded-lg px-1 py-1.5 text-sm hover:bg-slate-50"
                >
                  <input
                    type="checkbox"
                    checked={form.ageBuckets.includes(option.value)}
                    onChange={() => toggleAgeBucket(option.value)}
                    className="h-4 w-4 cursor-pointer rounded text-slate-900"
                  />
                  <span className="font-semibold text-slate-700">{option.label}</span>
                </label>
              ))}
            </div>
          </Card>

          <button type="submit" disabled={saving} className={`${buttonPrimary} w-full`}>
            <AdminIcon name="check" className="h-4 w-4" />
            {saving ? "Saving…" : isEdit ? "Save changes" : "Create product"}
          </button>
        </div>
      </div>
    </form>
  );
}
