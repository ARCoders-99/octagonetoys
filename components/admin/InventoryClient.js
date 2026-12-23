"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import AdminIcon from "@/components/admin/AdminIcon";
import { adminFetch } from "@/components/admin/adminFetch";
import { useAdminToast } from "@/components/admin/ToastProvider";
import {
  Badge,
  EmptyState,
  ErrorBanner,
  PageHeader,
  Spinner,
  buttonPrimary,
  inputClass,
} from "@/components/admin/ui";
import { formatPrice } from "@/lib/format";

export default function InventoryClient() {
  const toast = useAdminToast();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [lowStockOnly, setLowStockOnly] = useState(false);
  const [search, setSearch] = useState("");
  const [drafts, setDrafts] = useState({});
  const [busyId, setBusyId] = useState("");

  const load = useCallback(async (term = "", lowOnly = false) => {
    setLoading(true);
    setError("");
    try {
      const query = new URLSearchParams({ limit: "100", sort: "stock_asc" });
      if (term.trim()) query.set("search", term.trim());
      if (lowOnly) query.set("lowStock", "true");
      const data = await adminFetch(`/api/admin/products?${query.toString()}`);
      const list = data.products || [];
      setProducts(list);
      setDrafts(
        Object.fromEntries(list.map((product) => [product._id, String(product.stock ?? 0)]))
      );
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load("", false);
  }, [load]);

  const summary = useMemo(() => {
    const out = products.filter((product) => Number(product.stock) <= 0).length;
    const low = products.filter(
      (product) =>
        Number(product.stock) > 0 &&
        Number(product.stock) <= (Number(product.lowStockThreshold) || 5)
    ).length;
    const units = products.reduce((sum, product) => sum + (Number(product.stock) || 0), 0);
    return { out, low, units };
  }, [products]);

  const adjust = (product, delta) => {
    setDrafts((current) => {
      const next = Math.max(0, Math.round(Number(current[product._id] ?? product.stock) + delta));
      return { ...current, [product._id]: String(next) };
    });
  };

  const saveStock = async (product) => {
    const raw = drafts[product._id];
    const value = Math.round(Number(raw));
    if (!Number.isFinite(value) || value < 0) {
      const message = "Stock must be a whole number 0 or greater.";
      setError(message);
      toast.error(message);
      return;
    }

    setBusyId(product._id);
    setError("");
    setSuccess("");
    try {
      const data = await adminFetch(`/api/admin/products/${product._id}`, {
        method: "PATCH",
        body: JSON.stringify({ stock: value }),
      });
      setProducts((current) =>
        current.map((item) => (item._id === product._id ? { ...item, ...data.product } : item))
      );
      const message = `Stock updated for “${product.name}”.`;
      setSuccess(message);
      toast.success(message);
      window.setTimeout(() => setSuccess(""), 2500);
    } catch (requestError) {
      const message = requestError.message || "Could not update stock.";
      setError(message);
      toast.error(message);
    } finally {
      setBusyId("");
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Inventory"
        description="Real-time stock levels. Products at or below their alert threshold are highlighted."
      >
        <Link href="/admin/products" className={buttonPrimary}>
          Manage products
        </Link>
      </PageHeader>

      <ErrorBanner message={error} onRetry={() => load(search, lowStockOnly)} />
      {success && (
        <div className="flex items-center gap-2 rounded-md border border-slate-300 bg-white px-4 py-3 text-sm text-slate-700">
          <AdminIcon name="check" className="h-4 w-4 shrink-0 text-slate-500" />
          {success}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-lg border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Units in stock</p>
          <p className="mt-1 text-2xl font-semibold tracking-tight text-slate-900">{summary.units}</p>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Low stock</p>
          <p className="mt-1 text-2xl font-semibold tracking-tight text-slate-900">{summary.low}</p>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Out of stock</p>
          <p className="mt-1 text-2xl font-semibold tracking-tight text-slate-900">{summary.out}</p>
        </div>
      </div>

      <div className="rounded-lg border border-slate-200 bg-white p-4">
        <form
          onSubmit={(event) => {
            event.preventDefault();
            load(search, lowStockOnly);
          }}
          className="flex flex-wrap items-center gap-3"
        >
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search products…"
            className={`${inputClass} max-w-sm`}
          />
          <label className="flex items-center gap-2 text-sm font-medium text-slate-700">
            <input
              type="checkbox"
              checked={lowStockOnly}
              onChange={(event) => {
                setLowStockOnly(event.target.checked);
                load(search, event.target.checked);
              }}
              className="h-4 w-4 rounded border-slate-300 text-slate-900 focus:ring-slate-900"
            />
            Low stock only
          </label>
          <button type="submit" className={buttonPrimary}>
            <AdminIcon name="search" className="h-4 w-4" />
            Search
          </button>
        </form>
      </div>

      {loading ? (
        <Spinner label="Loading inventory…" />
      ) : products.length === 0 ? (
        <EmptyState icon="inventory" title="No products found" description="Add products to start tracking stock." />
      ) : (
        <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-400">
                <tr>
                  <th className="px-4 py-3 font-medium">Product</th>
                  <th className="px-4 py-3 font-medium">Price</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Stock</th>
                  <th className="px-4 py-3 text-right font-medium">Update</th>
                </tr>
              </thead>
              <tbody>
                {products.map((product) => {
                  const stock = Number(product.stock) || 0;
                  const threshold = Number(product.lowStockThreshold) || 5;
                  const low = stock > 0 && stock <= threshold;
                  const out = stock <= 0;

                  return (
                    <tr key={product._id} className="border-t border-slate-100">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-lg bg-slate-100">
                            {product.images?.[0]?.url ? (
                              <Image src={product.images[0].url} alt={product.name} fill sizes="44px" className="object-cover" />
                            ) : (
                              <div className="grid h-full place-items-center text-slate-300">
                                <AdminIcon name="imageOff" className="h-5 w-5" />
                              </div>
                            )}
                          </div>
                          <div className="min-w-0">
                            <Link href={`/admin/products/${product._id}/edit`} className="block truncate font-medium text-slate-900 hover:text-slate-700">
                              {product.name}
                            </Link>
                            <p className="text-xs text-slate-400">
                              Alert at {threshold} · {product.sku || product.slug}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 font-medium text-slate-900">{formatPrice(product.price)}</td>
                      <td className="px-4 py-3">
                        <Badge tone={out ? "danger" : low ? "warning" : "success"}>
                          {out ? "Out of stock" : low ? "Low stock" : "Healthy"}
                        </Badge>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => adjust(product, -1)}
                            disabled={Number(drafts[product._id]) <= 0}
                            aria-label="Decrease stock"
                            className="grid h-8 w-8 place-items-center rounded-md border border-slate-300 text-slate-600 hover:border-slate-400 disabled:opacity-40"
                          >
                            <AdminIcon name="minus" className="h-4 w-4" />
                          </button>
                          <input
                            type="number"
                            min="0"
                            step="1"
                            value={drafts[product._id] ?? String(stock)}
                            onChange={(event) =>
                              setDrafts((current) => ({ ...current, [product._id]: event.target.value }))
                            }
                            className="w-20 rounded-md border border-slate-300 px-2 py-1.5 text-center text-sm font-medium text-slate-900 outline-none focus:border-slate-900 focus:ring-1 focus:ring-slate-900"
                          />
                          <button
                            type="button"
                            onClick={() => adjust(product, 1)}
                            aria-label="Increase stock"
                            className="grid h-8 w-8 place-items-center rounded-md border border-slate-300 text-slate-600 hover:border-slate-400"
                          >
                            <AdminIcon name="plus" className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => saveStock(product)}
                          disabled={busyId === product._id || String(stock) === String(drafts[product._id])}
                          className={`${buttonPrimary} px-3 py-1.5 text-xs disabled:opacity-40`}
                        >
                          <AdminIcon name="check" className="h-3.5 w-3.5" />
                          {busyId === product._id ? "Saving…" : "Save"}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <p className="text-xs text-slate-400">
        Low-stock alerts use each product&apos;s own threshold. You can change the threshold while editing a product.
      </p>
    </div>
  );
}
