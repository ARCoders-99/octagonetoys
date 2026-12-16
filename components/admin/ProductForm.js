"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import AdminIcon from "@/components/admin/AdminIcon";
import { adminFetch } from "@/components/admin/adminFetch";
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

const DEFAULT_OPTIONS = [
  { name: "Color", kind: "color", enabled: false, values: [] },
  { name: "Size", kind: "size", enabled: false, values: [] },
  { name: "Custom", kind: "custom", enabled: false, values: [] },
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
  images: [],
  options: DEFAULT_OPTIONS,
  variants: [],
  colorImages: [],
  hasVariants: false,
  metaTitle: "",
  metaDescription: "",
  metaKeywords: "",
};

function variantKeyFromSelections(selections) {
  return selections.map((s) => `${s.name}:${s.value}`).join("|");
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

  const [form, setForm] = useState(EMPTY_FORM);
  const [slugTouched, setSlugTouched] = useState(false);
  const [collections, setCollections] = useState([]);
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [imageUrl, setImageUrl] = useState("");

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
              values: (found.values || []).map((v) => ({ label: v.label || "", color: v.color || (def.kind === "color" ? "#94a3b8" : "") })),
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
            images: (product.images || []).map((image) => ({
              url: image.url,
              alt: image.alt || "",
              publicId: image.publicId || "",
            })),
            options: loadedOptions,
            variants: loadedVariants,
            colorImages: (product.colorImages || []).map((entry) => ({
              color: entry.color || "",
              images: (entry.images || []).map((image) => ({ url: image.url, alt: image.alt || "", publicId: image.publicId || "" })),
            })),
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
    setForm((current) => ({
      ...current,
      options: current.options.map((o) => (o.kind === kind ? { ...o, ...patch } : o)),
    }));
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

  const updateOptionValue = (kind, index, patch) => {
    setForm((current) => ({
      ...current,
      options: current.options.map((o) => {
        if (o.kind !== kind) return o;
        return { ...o, values: o.values.map((v, i) => (i === index ? { ...v, ...patch } : v)) };
      }),
    }));
  };

  const removeOptionValue = (kind, index) => {
    setForm((current) => ({
      ...current,
      options: current.options.map((o) => {
        if (o.kind !== kind) return o;
        return { ...o, values: o.values.filter((_, i) => i !== index) };
      }),
    }));
  };

  const regenerateVariants = () => {
    setForm((current) => {
      const enabled = current.options
        .filter((o) => o.enabled && o.values.some((v) => String(v.label || "").trim()))
        .map((o) => ({
          ...o,
          name: String(o.name || (o.kind === "color" ? "Color" : o.kind === "size" ? "Size" : "Custom")).trim() || o.kind,
          values: o.values
            .map((v) => ({ label: String(v.label || "").trim(), color: v.color || (o.kind === "color" ? "#94a3b8" : "") }))
            .filter((v) => v.label),
        }));
      const variants = generateVariantsFromOptions(enabled, current.variants);
      // sync colorImages for enabled color values
      const colorOpt = enabled.find((o) => o.kind === "color");
      const colorImages = colorOpt
        ? colorOpt.values.map((v) => {
            const existing = (current.colorImages || []).find((c) => c.color === v.label);
            return { color: v.label, images: existing?.images || [] };
          })
        : [];
      return { ...current, variants, colorImages };
    });
  };

  const updateVariant = (key, patch) => {
    setForm((current) => ({
      ...current,
      variants: current.variants.map((v) => (v.key === key ? { ...v, ...patch } : v)),
    }));
  };

  const uploadColorImages = async (color, event) => {
    const files = [...(event.target.files || [])];
    event.target.value = "";
    if (!files.length) return;
    setUploading(true);
    setError("");
    try {
      const body = new FormData();
      files.forEach((file) => body.append("files", file));
      const data = await adminFetch("/api/admin/upload", { method: "POST", body });
      setForm((current) => ({
        ...current,
        colorImages: (current.colorImages || []).map((entry) =>
          entry.color === color ? { ...entry, images: [...(entry.images || []), ...(data.images || [])] } : entry
        ),
      }));
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setUploading(false);
    }
  };

  const removeColorImage = (color, index) => {
    setForm((current) => ({
      ...current,
      colorImages: (current.colorImages || []).map((entry) =>
        entry.color === color ? { ...entry, images: (entry.images || []).filter((_, i) => i !== index) } : entry
      ),
    }));
  };

  const uploadImages = async (event) => {
    const files = [...(event.target.files || [])];
    event.target.value = "";
    if (!files.length) return;

    setUploading(true);
    setError("");
    try {
      const body = new FormData();
      files.forEach((file) => body.append("files", file));
      const data = await adminFetch("/api/admin/upload", { method: "POST", body });
      setForm((current) => ({
        ...current,
        images: [...current.images, ...(data.images || [])],
      }));
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setUploading(false);
    }
  };

  const addImageUrl = () => {
    const url = imageUrl.trim();
    if (!url) return;
    setForm((current) => ({
      ...current,
      images: [...current.images, { url, alt: current.name || "", publicId: "" }],
    }));
    setImageUrl("");
  };

  const removeImage = (index) => {
    setForm((current) => ({
      ...current,
      images: current.images.filter((_, itemIndex) => itemIndex !== index),
    }));
  };

  const moveImage = (index, direction) => {
    setForm((current) => {
      const images = [...current.images];
      const target = index + direction;
      if (target < 0 || target >= images.length) return current;
      [images[index], images[target]] = [images[target], images[index]];
      return { ...current, images };
    });
  };

  const updateImageAlt = (index, value) => {
    setForm((current) => ({
      ...current,
      images: current.images.map((image, itemIndex) =>
        itemIndex === index ? { ...image, alt: value } : image
      ),
    }));
  };

  const submit = async (event) => {
    event.preventDefault();
    setError("");

    if (!form.name.trim()) {
      setError("Product name is required.");
      return;
    }

    const price = Number(form.priceRupees);
    if (!Number.isFinite(price) || price < 0) {
      setError("Enter a valid regular price.");
      return;
    }

    let salePrice = null;
    if (form.salePriceRupees !== "") {
      const parsed = Number(form.salePriceRupees);
      if (!Number.isFinite(parsed) || parsed < 0) {
        setError("Enter a valid sale price or leave it blank.");
        return;
      }
      if (parsed >= price) {
        setError("Sale price must be lower than the regular price.");
        return;
      }
      salePrice = Math.round(parsed * 100);
    }

    const ageBuckets = normalizeAgeBuckets(form.ageBuckets);
    if (ageBuckets.length === 0) {
      setError("Select at least one age group.");
      return;
    }

    const enabledOptions = form.hasVariants
      ? form.options
          .filter((o) => o.enabled)
          .map((o) => ({
            name: String(o.name || "").trim() || (o.kind === "color" ? "Color" : o.kind === "size" ? "Size" : "Custom"),
            kind: o.kind,
            values: (o.values || [])
              .map((v) => ({ label: String(v.label || "").trim(), color: o.kind === "color" ? (String(v.color || "").trim() || "#94a3b8") : "" }))
              .filter((v) => v.label),
          }))
          .filter((o) => o.values.length > 0)
      : [];

    if (form.hasVariants && enabledOptions.length === 0) {
      setError("Add at least one option (Color, Size, or Custom) with values, or turn off variants.");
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
      setError("Generate variants and keep at least one variant active.");
      return;
    }

    const colorImages = form.hasVariants
      ? (form.colorImages || [])
          .filter((entry) => enabledOptions.find((o) => o.kind === "color")?.values.some((v) => v.label === entry.color))
          .map((entry) => ({ color: entry.color, images: entry.images || [] }))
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
      images: form.images,
      hasVariants: form.hasVariants && enabledOptions.length > 0,
      options: enabledOptions,
      variants,
      colorImages,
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
      router.push("/admin/products");
      router.refresh();
    } catch (requestError) {
      setError(requestError.message);
      setSaving(false);
    }
  };

  const previewPrice = useMemo(() => {
    const price = Number(form.priceRupees) || 0;
    const sale = form.salePriceRupees === "" ? 0 : Number(form.salePriceRupees) || 0;
    return Math.round((sale > 0 && sale < price ? sale : price) * 100);
  }, [form.priceRupees, form.salePriceRupees]);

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
                <input name="saleStart" type="date" value={form.saleStart} onChange={update} className={inputClass} />
              </Field>
              <Field label="Sale ends">
                <input name="saleEnd" type="date" value={form.saleEnd} onChange={update} className={inputClass} />
              </Field>
            </div>
          </Card>

          <Card>
            <h2 className="text-lg font-semibold text-slate-900">Inventory</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <Field label="Stock quantity" hint={form.hasVariants ? "Stock is calculated from variants." : undefined}>
                <input name="stock" type="number" min="0" step="1" value={form.hasVariants ? String((form.variants||[]).reduce((sum,v)=>sum + (v.isActive!==false?Math.max(0,Math.round(Number(v.stock)||0)):0),0)) : form.stock} onChange={update} disabled={form.hasVariants} className={inputClass} />
              </Field>
              <Field label="Low-stock alert at" hint="Alert when stock reaches this number.">
                <input name="lowStockThreshold" type="number" min="0" step="1" value={form.lowStockThreshold} onChange={update} className={inputClass} />
              </Field>
            </div>
          </Card>

          <Card>
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-lg font-semibold text-slate-900">Images</h2>
                <p className="text-xs text-slate-500">Upload from your device or paste an image URL. First image is the cover.</p>
              </div>
              <label className={`${buttonSecondary} cursor-pointer`}>
                <AdminIcon name="upload" className="h-4 w-4" />
                {uploading ? "Uploading…" : "Upload images"}
                <input type="file" accept="image/*" multiple onChange={uploadImages} className="hidden" disabled={uploading} />
              </label>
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

            {form.images.length === 0 ? (
              <div className="mt-4 rounded-md border border-dashed border-slate-300 px-4 py-8 text-center text-sm text-slate-400">
                No images yet. Upload at least one so customers can see the toy.
              </div>
            ) : (
              <ul className="mt-4 grid gap-3 sm:grid-cols-2">
                {form.images.map((image, index) => (
                  <li key={`${image.url}-${index}`} className="rounded-md border border-slate-200 p-3">
                    <div className="flex gap-3">
                      <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-lg bg-slate-100">
                        <Image src={image.url} alt={image.alt || "Product image"} fill sizes="80px" className="object-cover" />
                        {index === 0 && (
                          <span className="absolute left-1 top-1 rounded bg-slate-900 px-1.5 py-0.5 text-[9px] font-medium text-white">
                            Cover
                          </span>
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <input
                          value={image.alt}
                          onChange={(event) => updateImageAlt(index, event.target.value)}
                          placeholder="Alt text"
                          className="w-full rounded-lg border border-slate-200 px-2 py-1.5 text-xs outline-none focus:border-slate-900"
                        />
                        <p className="mt-1 truncate text-[10px] text-slate-400">{image.url}</p>
                        <div className="mt-2 flex gap-1">
                          <button type="button" onClick={() => moveImage(index, -1)} disabled={index === 0} aria-label="Move image up" className="inline-flex items-center rounded border border-slate-300 px-1.5 py-1 text-slate-600 disabled:opacity-40">
                            <AdminIcon name="arrowUp" className="h-3.5 w-3.5" />
                          </button>
                          <button type="button" onClick={() => moveImage(index, 1)} disabled={index === form.images.length - 1} aria-label="Move image down" className="inline-flex items-center rounded border border-slate-300 px-1.5 py-1 text-slate-600 disabled:opacity-40">
                            <AdminIcon name="arrowDown" className="h-3.5 w-3.5" />
                          </button>
                          <button type="button" onClick={() => removeImage(index)} className="ml-auto inline-flex items-center gap-1.5 rounded border border-slate-300 px-2 py-1 text-[11px] font-medium text-slate-700 hover:border-slate-900 hover:text-slate-900">
                            <AdminIcon name="trash" className="h-3.5 w-3.5" />
                            Remove
                          </button>
                        </div>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card>
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold text-slate-900">Options & variants</h2>
                <p className="text-xs text-slate-500">Add Color / Size / Custom options. Variants control stock and optional price per combination.</p>
              </div>
              <label className="flex items-center gap-2 rounded-md border border-slate-200 px-3 py-2 text-sm">
                <input type="checkbox" checked={form.hasVariants} onChange={(e) => setForm((c) => ({ ...c, hasVariants: e.target.checked }))} className="h-4 w-4 rounded text-slate-900" />
                <span className="font-medium text-slate-700">This product has options</span>
              </label>
            </div>

            {form.hasVariants && (
              <div className="mt-4 space-y-4">
                {form.options.map((option) => (
                  <div key={option.kind} className="rounded-xl border border-slate-200 p-4">
                    <div className="flex flex-wrap items-center gap-3">
                      <label className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                        <input type="checkbox" checked={option.enabled} onChange={(e) => setOption(option.kind, { enabled: e.target.checked })} className="h-4 w-4 rounded text-slate-900" />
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
                        <button type="button" onClick={() => addOptionValue(option.kind)} className="ml-auto inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 hover:border-slate-900">
                          <AdminIcon name="plus" className="h-3.5 w-3.5" /> Add value
                        </button>
                      )}
                    </div>

                    {option.enabled && (
                      <div className="mt-3 space-y-2">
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
                  <button type="button" onClick={regenerateVariants} className={buttonSecondary}>
                    <AdminIcon name="refresh" className="h-4 w-4" /> Generate / sync variants
                  </button>
                  <p className="text-xs text-slate-500">Regenerate after changing options/values. Existing stock/price/SKU is kept where possible.</p>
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
                            <td className="px-3 py-2"><input type="checkbox" checked={variant.isActive !== false} onChange={(e) => updateVariant(variant.key, { isActive: e.target.checked })} className="h-4 w-4 rounded text-slate-900" /></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {form.options.find((o) => o.kind === "color" && o.enabled) && (form.colorImages || []).length > 0 && (
                  <div className="space-y-3">
                    <div>
                      <h3 className="text-sm font-semibold text-slate-900">Images by color</h3>
                      <p className="text-xs text-slate-500">When a customer selects a color, these images will show. If a color has no images, the main product images are used.</p>
                    </div>
                    {form.colorImages.map((entry) => (
                      <div key={entry.color} className="rounded-xl border border-slate-200 p-3">
                        <div className="flex items-center justify-between gap-3">
                          <p className="text-sm font-semibold text-slate-800">{entry.color}</p>
                          <label className={`${buttonSecondary} cursor-pointer`}>
                            <AdminIcon name="upload" className="h-4 w-4" />
                            Upload
                            <input type="file" accept="image/*" multiple onChange={(e) => uploadColorImages(entry.color, e)} className="hidden" disabled={uploading} />
                          </label>
                        </div>
                        {(entry.images || []).length > 0 && (
                          <div className="mt-3 grid gap-2 sm:grid-cols-3">
                            {entry.images.map((img, idx) => (
                              <div key={`${img.url}-${idx}`} className="rounded-lg border border-slate-200 p-2">
                                <div className="relative aspect-square overflow-hidden rounded bg-slate-100">
                                  <Image src={img.url} alt={img.alt || entry.color} fill sizes="120px" className="object-cover" />
                                </div>
                                <button type="button" onClick={() => removeColorImage(entry.color, idx)} className="mt-2 inline-flex items-center gap-1 rounded border border-slate-300 px-2 py-1 text-[11px] font-medium text-slate-700 hover:border-slate-900">
                                  <AdminIcon name="trash" className="h-3.5 w-3.5" /> Remove
                                </button>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </Card>

          <Card>
            <h2 className="text-lg font-semibold text-slate-900">SEO</h2>
            <div className="mt-4 space-y-4">
              <Field label="Meta title" hint="Leave blank to use the product name.">
                <input name="metaTitle" value={form.metaTitle} onChange={update} className={inputClass} />
              </Field>
              <Field label="Meta description">
                <textarea name="metaDescription" value={form.metaDescription} onChange={update} rows={2} className={inputClass} />
              </Field>
              <Field label="Meta keywords" hint="Comma separated.">
                <input name="metaKeywords" value={form.metaKeywords} onChange={update} className={inputClass} />
              </Field>
            </div>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <h2 className="text-lg font-semibold text-slate-900">Visibility</h2>
            <div className="mt-4 space-y-3">
              <label className="flex items-center justify-between gap-3 rounded-md border border-slate-200 px-3 py-2.5">
                <span>
                  <span className="block text-sm font-medium text-slate-900">Active</span>
                  <span className="block text-xs text-slate-500">Visible on the storefront.</span>
                </span>
                <input type="checkbox" name="isActive" checked={form.isActive} onChange={update} className="h-4 w-4 rounded text-slate-900" />
              </label>
              <label className="flex items-center justify-between gap-3 rounded-md border border-slate-200 px-3 py-2.5">
                <span>
                  <span className="block text-sm font-medium text-slate-900">Featured</span>
                  <span className="block text-xs text-slate-500">Show in featured sections.</span>
                </span>
                <input type="checkbox" name="isFeatured" checked={form.isFeatured} onChange={update} className="h-4 w-4 rounded text-slate-900" />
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
                {form.images[0]?.url ? (
                  <Image src={form.images[0].url} alt={form.images[0].alt || form.name || "Preview"} fill sizes="300px" className="object-cover" />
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
                <label key={collection._id} className="flex items-center gap-2 rounded-lg px-1 py-1.5 text-sm hover:bg-slate-50">
                  <input
                    type="checkbox"
                    checked={form.collectionIds.includes(collection._id)}
                    onChange={() => toggleCollection(collection._id)}
                    className="h-4 w-4 rounded text-slate-900"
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
              <label className="flex items-center gap-2 rounded-lg px-1 py-1.5 text-sm hover:bg-slate-50">
                <input
                  type="checkbox"
                  checked={hasAllAgeBuckets(form.ageBuckets)}
                  onChange={() => toggleAgeBucket("all")}
                  className="h-4 w-4 rounded text-slate-900"
                />
                <span className="font-semibold text-slate-700">All ages</span>
              </label>
              {AGE_BUCKET_OPTIONS.map((option) => (
                <label
                  key={option.value}
                  className="flex items-center gap-2 rounded-lg px-1 py-1.5 text-sm hover:bg-slate-50"
                >
                  <input
                    type="checkbox"
                    checked={form.ageBuckets.includes(option.value)}
                    onChange={() => toggleAgeBucket(option.value)}
                    className="h-4 w-4 rounded text-slate-900"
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
