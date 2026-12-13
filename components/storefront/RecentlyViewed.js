"use client";

import { useEffect, useState } from "react";
import ProductCard from "./ProductCard";

const STORAGE_KEY = "octagonetoys-recently-viewed-v1";
const MAX_ITEMS = 8;

function pickProduct(product) {
  return {
    _id: product._id,
    slug: product.slug,
    name: product.name,
    price: product.price,
    salePrice: product.salePrice ?? null,
    saleStart: product.saleStart ?? null,
    saleEnd: product.saleEnd ?? null,
    images: product.images || [],
    stock: product.stock,
    lowStockThreshold: product.lowStockThreshold,
    ratingAverage: product.ratingAverage,
    ratingCount: product.ratingCount,
    isFeatured: product.isFeatured,
  };
}

export default function RecentlyViewed({ product, currentSlug = "" }) {
  const [items, setItems] = useState([]);

  useEffect(() => {
    if (!product?.slug) return;

    let stored = [];
    try {
      stored = JSON.parse(window.localStorage.getItem(STORAGE_KEY) || "[]");
      if (!Array.isArray(stored)) stored = [];
    } catch {
      stored = [];
    }

    const next = [pickProduct(product), ...stored.filter((item) => item?.slug !== product.slug)].slice(0, MAX_ITEMS);

    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Storage can be unavailable in private mode — the section simply stays hidden.
    }

    setItems(next.filter((item) => item?.slug && item.slug !== (currentSlug || product.slug)).slice(0, 4));
  }, [product, currentSlug]);

  if (!items.length) return null;

  return (
    <section className="mt-14">
      <div className="flex items-end justify-between gap-3">
        <h2 className="text-2xl font-bold text-ink-900">Recently viewed</h2>
        <span className="text-sm font-semibold text-slate-400">{items.length} item{items.length === 1 ? "" : "s"}</span>
      </div>
      <div className="mt-5 grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-4">
        {items.map((item) => (
          <ProductCard key={item.slug} product={item} />
        ))}
      </div>
    </section>
  );
}
