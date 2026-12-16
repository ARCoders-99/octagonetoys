"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import ProductGallery from "./ProductGallery";
import ProductBuyBox from "./ProductBuyBox";
import StickyAddToCart from "./StickyAddToCart";
import { formatPrice } from "@/lib/format";

function Stars({ rating = 0, size = "text-base" }) {
  const rounded = Math.round(Number(rating) || 0);
  return (
    <span className={`${size} tracking-tight text-toy-orange`} aria-hidden="true">
      {"★★★★★".slice(0, rounded)}
      <span className="text-slate-200">{"★★★★★".slice(rounded)}</span>
    </span>
  );
}

const TRUST_ITEMS = [
  { title: "Cash on Delivery", text: "All across Pakistan", emoji: "💵", bg: "bg-emerald-100" },
  { title: "3–5 Days Delivery", text: "Working days", emoji: "🚚", bg: "bg-blue-100" },
  { title: "Easy Return & Exchange", text: "If damaged or incorrect", emoji: "↩️", bg: "bg-fuchsia-100" },
  { title: "100,000+ Happy Parents", text: "Trusted across Pakistan", emoji: "❤️", bg: "bg-orange-100" },
];

function isLightColor(hex = "") {
  const raw = hex.replace("#", "").trim();
  const full = raw.length === 3 ? raw.split("").map((c) => c + c).join("") : raw;
  if (full.length !== 6) return false;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  return (r * 299 + g * 587 + b * 114) / 1000 > 170;
}

function buildKey(options, selected) {
  return options.map((o) => `${o.name}:${selected[o.name] || ""}`).join("|");
}

export default function ProductDetailClient({ product, collections = [] }) {
  const options = useMemo(() => (Array.isArray(product?.options) ? product.options : []), [product]);
  const variants = useMemo(() => (Array.isArray(product?.variants) ? product.variants : []), [product]);
  const hasVariants = Boolean(product?.hasVariants && options.length > 0 && variants.length > 0);

  const initialSelected = useMemo(() => {
    const sel = {};
    if (!hasVariants) return sel;
    const firstActive = variants.find((v) => v.isActive !== false && Number(v.stock) > 0) || variants[0];
    for (const opt of options) {
      const fromVariant = firstActive?.selections?.find((s) => s.name === opt.name)?.value;
      sel[opt.name] = fromVariant || opt.values?.[0]?.label || "";
    }
    return sel;
  }, [hasVariants, options, variants]);

  const [selected, setSelected] = useState(initialSelected);

  useEffect(() => {
    setSelected(initialSelected);
  }, [initialSelected]);

  const selectedVariant = useMemo(() => {
    if (!hasVariants) return null;
    const key = buildKey(options, selected);
    return variants.find((v) => v.key === key) || null;
  }, [hasVariants, options, selected, variants]);

  const selectedColor = useMemo(() => {
    const colorOpt = options.find((o) => o.kind === "color");
    return colorOpt ? selected[colorOpt.name] || "" : "";
  }, [options, selected]);

  const galleryImages = useMemo(() => {
    const general = Array.isArray(product?.images) ? product.images : [];
    if (!selectedColor || !Array.isArray(product?.colorImages)) return general;
    const entry = product.colorImages.find((c) => c?.color === selectedColor);
    const specific = Array.isArray(entry?.images) ? entry.images.filter((img) => img?.url) : [];
    return specific.length > 0 ? specific : general;
  }, [product, selectedColor]);

  const baseEffective = product?.salePrice && product.salePrice < product.price ? product.salePrice : product.price;
  const displayPrice = selectedVariant?.price !== null && selectedVariant?.price !== undefined
    ? Number(selectedVariant.price)
    : (Number(baseEffective) || 0);

  const stock = hasVariants
    ? (selectedVariant && selectedVariant.isActive !== false ? Math.max(0, Number(selectedVariant.stock) || 0) : 0)
    : Math.max(0, Number(product?.stock) || 0);

  const stockStatus = stock <= 0
    ? { label: "Out of stock", tone: "danger" }
    : stock <= (Number(product?.lowStockThreshold) || 5)
      ? { label: `Only ${stock} left`, tone: "warning" }
      : { label: "In stock", tone: "success" };

  const salePercent = product?.salePrice && product.salePrice < product.price
    ? Math.round(((product.price - product.salePrice) / product.price) * 100)
    : 0;
  const sale = salePercent > 0 && (!hasVariants || selectedVariant?.price == null);
  const comparePrice = sale ? product.price : 0;
  const savedAmount = sale ? Math.max(0, product.price - displayPrice) : 0;

  const optionIsAvailable = (optionName, value) => {
    if (!hasVariants) return true;
    return variants.some((v) => {
      if (v.isActive === false) return false;
      if (Number(v.stock) <= 0) return false;
      const matchesValue = (v.selections || []).some((s) => s.name === optionName && s.value === value);
      if (!matchesValue) return false;
      // compatible with other selected options
      return options.every((o) => {
        if (o.name === optionName) return true;
        const sel = selected[o.name];
        if (!sel) return true;
        return (v.selections || []).some((s) => s.name === o.name && s.value === sel);
      });
    });
  };

  const selectOption = (name, value) => {
    setSelected((prev) => {
      const next = { ...prev, [name]: value };
      // If current combination becomes unavailable, try to find a compatible variant.
      const key = buildKey(options, next);
      const exact = variants.find((v) => v.key === key && v.isActive !== false && Number(v.stock) > 0);
      if (exact) return next;
      const fallback = variants.find((v) => v.isActive !== false && Number(v.stock) > 0 && (v.selections || []).some((s) => s.name === name && s.value === value));
      if (fallback) {
        const fixed = { ...next };
        for (const s of fallback.selections || []) fixed[s.name] = s.value;
        return fixed;
      }
      return next;
    });
  };

  const ratingCount = product?.ratingCount || 0;
  const ratingAverage = product?.ratingAverage || 0;

  const cartProduct = {
    ...product,
    price: displayPrice,
    stock,
    variantKey: selectedVariant?.key || "",
    variantLabel: selectedVariant ? (selectedVariant.selections || []).map((s) => `${s.name}: ${s.value}`).join(" / ") : "",
    selections: selectedVariant?.selections || [],
    image: galleryImages?.[0]?.url || product?.images?.[0]?.url || "",
  };

  const selectionComplete = !hasVariants || options.every((o) => selected[o.name]);
  const canAdd = selectionComplete && (!hasVariants || (selectedVariant && selectedVariant.isActive !== false)) && stock > 0;

  return (
    <>
    <div className="grid gap-6 sm:grid-cols-2 lg:gap-12">
      <div className="flex min-w-0 flex-col">
        <ProductGallery images={galleryImages} name={product.name} salePercent={salePercent} />

        <div className="mt-6 hidden flex-1 flex-col gap-3 sm:flex lg:gap-2">
          {TRUST_ITEMS.map((item) => (
            <div key={item.title} className="flex flex-1 items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 sm:p-4 lg:p-2">
              <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-full text-xl lg:h-9 lg:w-9 lg:text-lg ${item.bg}`} aria-hidden="true">
                {item.emoji}
              </span>
              <span className="min-w-0">
                <span className="block text-[13px] font-bold leading-tight text-slate-900 sm:text-sm">{item.title}</span>
                <span className="mt-0.5 block text-[11px] font-medium leading-tight text-slate-500 sm:text-xs">{item.text}</span>
              </span>
            </div>
          ))}
        </div>
      </div>

      <div>
        <div className="flex flex-wrap items-center gap-2">
          {collections.map((collection) => (
            <Link
              key={collection._id}
              href={`/collections/${collection.slug}`}
              className="rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-800 hover:bg-amber-100"
            >
              {collection.name}
            </Link>
          ))}
          {product.isFeatured && (
            <span className="rounded-full bg-toy-yellow px-3 py-1 text-xs font-bold text-slate-900">
              Featured
            </span>
          )}
        </div>

        <h1 className="mt-3 text-[22px] font-semibold leading-tight tracking-tight text-ink-900 sm:text-[26px] sm:font-bold lg:text-4xl lg:font-semibold">
          {product.name}
        </h1>

        <div className="mt-2 flex flex-wrap items-baseline gap-x-2 gap-y-1 sm:hidden">
          <p className="text-[18px] font-medium text-ink-900">{formatPrice(displayPrice)}</p>
          {sale && (
            <>
              <p className="text-[16px] font-normal text-slate-400 line-through">{formatPrice(comparePrice)}</p>
              <span className="self-center rounded-full bg-toy-purple px-2.5 py-1 text-xs font-bold text-white">
                Save {formatPrice(savedAmount)}
              </span>
            </>
          )}
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-3">
          <Stars rating={ratingAverage} size="text-[18px] font-medium sm:text-base sm:font-normal" />
          <span className="text-sm text-slate-500">
            {ratingCount > 0
              ? `${ratingAverage.toFixed(1)} • ${ratingCount} review${ratingCount === 1 ? "" : "s"}`
              : "No reviews yet"}
          </span>
          {(selectedVariant?.sku || product.sku) && (
            <span className="text-xs font-semibold text-slate-400 max-sm:hidden">SKU: {selectedVariant?.sku || product.sku}</span>
          )}
        </div>

        {product.shortDescription && (
          <p className="mt-4 text-base leading-7 text-slate-600">{product.shortDescription}</p>
        )}

        {hasVariants && (
          <div className="mt-5 space-y-4">
            {options.map((option) => {
              const current = selected[option.name] || "";
              return (
                <div key={option.name}>
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-sm font-bold text-slate-900">
                      {option.name}
                      {current && <span className="ml-2 font-medium text-slate-500">{current}</span>}
                    </p>
                  </div>

                  {option.kind === "color" ? (
                    <div className="mt-2 flex flex-wrap gap-2.5">
                      {option.values.map((value) => {
                        const active = current === value.label;
                        const available = optionIsAvailable(option.name, value.label);
                        const color = value.color || "#94a3b8";
                        const light = isLightColor(color);
                        return (
                          <button
                            key={value.label}
                            type="button"
                            onClick={() => selectOption(option.name, value.label)}
                            title={value.label}
                            aria-label={`${option.name}: ${value.label}`}
                            aria-pressed={active}
                            className={`relative h-10 w-10 rounded-full border-2 transition sm:h-11 sm:w-11 ${
                              active ? "border-slate-900 ring-2 ring-slate-900 ring-offset-2" : "border-slate-200 hover:border-slate-400"
                            } ${!available ? "opacity-40" : ""}`}
                            style={{ backgroundColor: color }}
                          >
                            {active && (
                              <span className={`absolute inset-0 grid place-items-center text-sm font-black ${light ? "text-slate-900" : "text-white"}`}>
                                ✓
                              </span>
                            )}
                            {!available && (
                              <span className="absolute left-1/2 top-1/2 h-[2px] w-12 -translate-x-1/2 -translate-y-1/2 -rotate-45 bg-slate-500/70" aria-hidden="true" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="mt-2 flex flex-wrap gap-2">
                      {option.values.map((value) => {
                        const active = current === value.label;
                        const available = optionIsAvailable(option.name, value.label);
                        return (
                          <button
                            key={value.label}
                            type="button"
                            onClick={() => selectOption(option.name, value.label)}
                            aria-pressed={active}
                            className={`min-w-[44px] rounded-xl border px-3 py-2 text-sm font-semibold transition ${
                              active
                                ? "border-slate-900 bg-slate-900 text-white"
                                : "border-slate-200 bg-white text-slate-700 hover:border-slate-400"
                            } ${!available ? "opacity-45" : ""}`}
                          >
                            {value.label}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
            {!selectionComplete && (
              <p className="text-xs font-medium text-amber-700">Please select all options.</p>
            )}
          </div>
        )}

        <div className="mt-6 space-y-4">
          <div className="hidden sm:block">
            <p className="text-sm font-semibold text-slate-400">Price</p>
            <div className="mt-1 flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <p className="text-2xl font-black text-slate-900 sm:text-3xl">{formatPrice(displayPrice)}</p>
              {sale && (
                <>
                  <p className="text-base font-medium text-slate-400 line-through">{formatPrice(comparePrice)}</p>
                  <span className="rounded-full bg-rose-100 px-2.5 py-1 text-xs font-bold text-rose-700">
                    Save {salePercent}%
                  </span>
                </>
              )}
            </div>
          </div>

          <ProductBuyBox
            product={cartProduct}
            basePrice={displayPrice}
            stockStatus={stockStatus}
            soldCount={product.soldCount || 0}
            canAddToCart={canAdd}
            selectionMessage={!selectionComplete ? "Please select options first" : (!canAdd && hasVariants ? "This option is unavailable" : "")}
            priceSlot={
              <>
                <p className="text-xs font-bold uppercase tracking-[0.14em] text-slate-400 sm:hidden">Price</p>
                <div className="mt-1 hidden flex-wrap items-baseline gap-x-3 gap-y-1 sm:flex">
                  <p className="text-3xl font-black text-slate-900">{formatPrice(displayPrice)}</p>
                  {sale && (
                    <>
                      <p className="text-base font-semibold text-slate-400 line-through">{formatPrice(comparePrice)}</p>
                      <span className="rounded-full bg-rose-100 px-2.5 py-1 text-xs font-bold text-rose-700">
                        Save {salePercent}%
                      </span>
                    </>
                  )}
                </div>
              </>
            }
          />

          <p className="max-sm:hidden text-sm leading-6 text-slate-500">
            <span className="font-semibold text-slate-700">Delivery:</span> Free on advance payment. Cash on delivery adds a flat Rs 250.
          </p>
        </div>
      </div>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-3 sm:hidden">
        {TRUST_ITEMS.map((item) => (
          <div key={item.title} className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 sm:p-4">
            <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-full text-xl ${item.bg}`} aria-hidden="true">
              {item.emoji}
            </span>
            <span className="min-w-0">
              <span className="block text-[13px] font-bold leading-tight text-slate-900 sm:text-sm">{item.title}</span>
              <span className="mt-0.5 block text-[11px] font-medium leading-tight text-slate-500 sm:text-xs">{item.text}</span>
            </span>
          </div>
        ))}
      </div>

      <StickyAddToCart product={cartProduct} canAddToCart={canAdd} selectionMessage={!selectionComplete ? "Select options" : ""} />
    </>
  );
}
