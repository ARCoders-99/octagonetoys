"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import ProductCard from "@/components/storefront/ProductCard";

function Spinner() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5 animate-spin" aria-hidden="true">
      <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeOpacity="0.25" strokeWidth="3" />
      <path d="M21 12a9 9 0 0 0-9-9" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

function buildQuery(filtersKey, page, limit) {
  const query = new URLSearchParams();
  const filters = JSON.parse(filtersKey || "{}");
  Object.entries(filters).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      query.set(key, String(value));
    }
  });
  query.set("page", String(page));
  query.set("limit", String(limit));
  return query.toString();
}

export default function ShopProductGrid({
  initialProducts = [],
  initialPage = 1,
  total = 0,
  pageSize = 12,
  filters = {},
}) {
  const filtersKey = JSON.stringify(filters);
  const stateKey = `${filtersKey}|${initialPage}`;
  const [state, setState] = useState({
    key: stateKey,
    products: initialProducts,
    page: initialPage,
    exhausted: false,
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const sentinelRef = useRef(null);
  const loadingRef = useRef(false);

  // Sync with fresh server props when filters, sort, page or collection change.
  useEffect(() => {
    setState((current) =>
      current.key === stateKey
        ? current
        : { key: stateKey, products: initialProducts, page: initialPage, exhausted: false }
    );
    setError("");
    setLoading(false);
    loadingRef.current = false;
  }, [stateKey, initialPage, initialProducts]);

  const active = state.key === stateKey ? state : { products: initialProducts, page: initialPage, exhausted: false };
  const { products, page, exhausted } = active;
  const hasMore = products.length < total && !exhausted;

  const loadMore = useCallback(async () => {
    if (loadingRef.current || !hasMore) return;
    loadingRef.current = true;
    setLoading(true);
    setError("");

    const nextPage = page + 1;
    try {
      const response = await fetch(`/api/products?${buildQuery(filtersKey, nextPage, pageSize)}`);
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.ok) {
        throw new Error(data.error || "Could not load more toys.");
      }

      const incoming = Array.isArray(data.products) ? data.products : [];
      setState((current) => {
        if (current.key !== stateKey) return current;
        const seen = new Set(current.products.map((item) => item._id));
        return {
          ...current,
          products: [...current.products, ...incoming.filter((item) => !seen.has(item._id))],
          page: nextPage,
          exhausted: incoming.length === 0,
        };
      });
    } catch (requestError) {
      setError(requestError.message || "Could not load more toys.");
    } finally {
      loadingRef.current = false;
      setLoading(false);
    }
  }, [filtersKey, hasMore, page, pageSize, stateKey]);

  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel || !hasMore) return undefined;
    if (typeof IntersectionObserver === "undefined") return undefined;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          void loadMore();
        }
      },
      { rootMargin: "400px 0px" }
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [hasMore, loadMore]);

  return (
    <div>
      <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-3 xl:grid-cols-4">
        {products.map((product, index) => (
          <ProductCard key={product._id} product={product} priority={index < 3} />
        ))}
      </div>

      <div ref={sentinelRef} className="mt-8 flex min-h-12 flex-col items-center justify-center gap-2 text-sm text-slate-500">
        {loading && (
          <span className="inline-flex items-center gap-2 font-semibold">
            <Spinner />
            Loading more toys…
          </span>
        )}

        {error && !loading && (
          <div className="flex flex-col items-center gap-2">
            <p className="font-semibold text-red-600">{error}</p>
            <button
              type="button"
              onClick={() => void loadMore()}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 font-bold text-ink-800 hover:border-brand-400"
            >
              Try again
            </button>
          </div>
        )}

        {hasMore && !loading && !error && (
          <button
            type="button"
            onClick={() => void loadMore()}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-ink-700 hover:border-brand-400"
          >
            Load more toys
          </button>
        )}

        {!hasMore && products.length > 0 && (
          <p className="text-xs font-semibold text-slate-400">
            You&apos;ve seen all {total} {total === 1 ? "toy" : "toys"}
          </p>
        )}
      </div>
    </div>
  );
}
