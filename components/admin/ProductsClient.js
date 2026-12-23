"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import AdminIcon from "@/components/admin/AdminIcon";
import { adminFetch } from "@/components/admin/adminFetch";
import { useAdminToast } from "@/components/admin/ToastProvider";
import SortMenu from "@/components/admin/SortMenu";
import { useDragReorder } from "@/components/admin/useDragReorder";
import {
  Badge,
  EmptyState,
  ErrorBanner,
  PageHeader,
  Spinner,
  StatusDot,
  buttonPrimary,
  buttonSecondary,
  inputClass,
} from "@/components/admin/ui";
import { formatPrice } from "@/lib/format";

const PAGE_SIZE = 200;

const SORT_OPTIONS = [
  ["position", "Custom order"],
  ["name_asc", "Name A–Z"],
  ["name_desc", "Name Z–A"],
  ["newest", "Newest first"],
];

export default function ProductsClient() {
  const toast = useAdminToast();
  const [products, setProducts] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState("");
  const [orderDirty, setOrderDirty] = useState(false);
  const [savingOrder, setSavingOrder] = useState(false);

  const [filters, setFilters] = useState({
    search: "",
    isActive: "",
    isFeatured: "",
    lowStock: "",
    sort: "position",
    page: 1,
  });

  const load = useCallback(async (nextFilters = filters) => {
    setLoading(true);
    setError("");
    try {
      const query = new URLSearchParams({ limit: String(PAGE_SIZE) });
      Object.entries(nextFilters).forEach(([key, value]) => {
        if (value !== "" && value != null) query.set(key, String(value));
      });
      const data = await adminFetch(`/api/admin/products?${query.toString()}`);
      setProducts(data.products || []);
      setPagination(data.pagination || { page: 1, totalPages: 1, total: 0 });
      setOrderDirty(false);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    load(filters);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters]);

  const updateFilter = (key, value) => {
    setFilters((current) => ({ ...current, [key]: value, page: key === "page" ? value : 1 }));
  };

  const reorderProducts = useCallback((sourceId, targetId) => {
    setProducts((current) => {
      const from = current.findIndex((item) => item._id === sourceId);
      const to = current.findIndex((item) => item._id === targetId);
      if (from === -1 || to === -1 || from === to) return current;

      const next = [...current];
      const [moved] = next.splice(from, 1);
      next.splice(to, 0, moved);
      return next;
    });
    setOrderDirty(true);
  }, []);

  const drag = useDragReorder(reorderProducts);
  const canReorder =
    !loading &&
    filters.sort === "position" &&
    !filters.search.trim() &&
    !filters.isActive &&
    !filters.isFeatured &&
    !filters.lowStock;

  const saveOrder = async () => {
    setSavingOrder(true);
    setError("");
    try {
      await adminFetch("/api/admin/products/reorder", {
        method: "POST",
        body: JSON.stringify({
          ids: products.map((product) => product._id),
          start: (pagination.page - 1) * PAGE_SIZE,
        }),
      });
      setOrderDirty(false);
      toast.success("Product order saved.");
    } catch (requestError) {
      const message = requestError.message || "Could not save product order.";
      setError(message);
      toast.error(message);
    } finally {
      setSavingOrder(false);
    }
  };

  const toggleField = async (product, field) => {
    setBusyId(product._id);
    setError("");
    try {
      const data = await adminFetch(`/api/admin/products/${product._id}`, {
        method: "PATCH",
        body: JSON.stringify({ [field]: !product[field] }),
      });
      setProducts((current) =>
        current.map((item) => (item._id === product._id ? { ...item, ...data.product } : item))
      );
      const labels = { isActive: "Product visibility", isFeatured: "Featured status" };
      toast.success(`${labels[field] || "Product"} updated.`);
    } catch (requestError) {
      const message = requestError.message || "Could not update product.";
      setError(message);
      toast.error(message);
    } finally {
      setBusyId("");
    }
  };

  const removeProduct = async (product) => {
    if (!window.confirm(`Delete “${product.name}”? It will be hidden from the store but order history is kept.`)) {
      return;
    }

    setBusyId(product._id);
    setError("");
    try {
      await adminFetch(`/api/admin/products/${product._id}`, { method: "DELETE" });
      setProducts((current) => current.filter((item) => item._id !== product._id));
      setPagination((current) => ({ ...current, total: Math.max(0, current.total - 1) }));
      setOrderDirty(true);
      toast.success("Product deleted.");
    } catch (requestError) {
      const message = requestError.message || "Could not delete product.";
      setError(message);
      toast.error(message);
    } finally {
      setBusyId("");
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Products"
        description="Drag the handle to set the storefront product order, then save. Deleted products are soft-deleted so order history stays intact."
      >
        <button
          type="button"
          onClick={saveOrder}
          disabled={!orderDirty || savingOrder || loading}
          className={buttonSecondary}
        >
          <AdminIcon name="check" className="h-4 w-4" />
          {savingOrder ? "Saving order…" : "Save order"}
        </button>
        <Link href="/admin/products/new" className={buttonPrimary}>
          <AdminIcon name="plus" className="h-4 w-4" />
          Add product
        </Link>
      </PageHeader>

      <ErrorBanner message={error} onRetry={() => load(filters)} />

      <div className="rounded-lg border border-slate-200 bg-white p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
          <div className="grid flex-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
            <input
              value={filters.search}
              onChange={(event) => updateFilter("search", event.target.value)}
              placeholder="Search name, SKU, slug…"
              className={inputClass}
            />
            <select value={filters.isActive} onChange={(event) => updateFilter("isActive", event.target.value)} className={inputClass}>
              <option value="">All statuses</option>
              <option value="true">Active</option>
              <option value="false">Inactive</option>
            </select>
            <select value={filters.isFeatured} onChange={(event) => updateFilter("isFeatured", event.target.value)} className={inputClass}>
              <option value="">Featured: any</option>
              <option value="true">Featured only</option>
              <option value="false">Not featured</option>
            </select>
            <select value={filters.lowStock} onChange={(event) => updateFilter("lowStock", event.target.value)} className={inputClass}>
              <option value="">Stock: any</option>
              <option value="true">Low stock only</option>
            </select>
          </div>
          <SortMenu
            options={SORT_OPTIONS}
            value={filters.sort}
            ariaLabel="Sort products"
            onChange={(nextSort) => updateFilter("sort", nextSort)}
            className="self-end sm:self-auto sm:ml-auto"
          />
        </div>
        <p className="mt-3 text-xs text-slate-400">
          {pagination.total} product{pagination.total === 1 ? "" : "s"} found
        </p>
      </div>

      {loading ? (
        <Spinner label="Loading products…" />
      ) : products.length === 0 ? (
        <EmptyState
          icon="products"
          title="No products match these filters"
          description="Try clearing the filters or add your first product."
        >
          <Link href="/admin/products/new" className={buttonPrimary}>
            Add product
          </Link>
        </EmptyState>
      ) : (
        <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[920px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-400">
                <tr>
                  <th className="w-12 px-2 py-3 font-medium">
                    <span className="sr-only">Order</span>
                  </th>
                  <th className="px-4 py-3 font-medium">Product</th>
                  <th className="px-4 py-3 font-medium">Price</th>
                  <th className="px-4 py-3 font-medium">Stock</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Featured</th>
                  <th className="px-4 py-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {products.map((product) => {
                  const stock = Number(product.stock) || 0;
                  const low = stock <= (Number(product.lowStockThreshold) || 5);
                  const image = product.images?.[0]?.url;
                  const dragging = drag.draggingId === product._id;

                  return (
                    <tr
                      key={product._id}
                      onDragOver={canReorder ? drag.onDragOver : undefined}
                      onDrop={canReorder ? (event) => drag.onDrop(event, product._id) : undefined}
                      className={`border-t border-slate-100 align-middle ${dragging ? "opacity-50" : ""}`}
                    >
                      <td className="px-2 py-3">
                        <button
                          type="button"
                          draggable={canReorder}
                          disabled={!canReorder}
                          onDragStart={(event) => drag.onDragStart(event, product._id)}
                          onDragEnd={drag.onDragEnd}
                          aria-label={`Drag to reorder ${product.name}`}
                          title={canReorder ? "Drag to reorder" : "Use Custom order to drag"}
                          className={`grid h-8 w-8 place-items-center rounded-md border border-slate-200 transition ${
                            canReorder
                              ? "cursor-grab text-slate-500 hover:border-slate-900 hover:text-slate-900 active:cursor-grabbing"
                              : "cursor-not-allowed text-slate-300 opacity-60"
                          }`}
                        >
                          <AdminIcon name="grip" className="h-4 w-4" />
                        </button>
                      </td>

                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-md bg-slate-100">
                            {image ? (
                              <Image src={image} alt={product.name} fill sizes="48px" className="object-cover" />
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
                            <p className="truncate text-xs text-slate-400">
                              {product.sku ? `SKU ${product.sku}` : product.slug}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-4 py-3">
                        <p className="font-medium text-slate-900">{formatPrice(product.price)}</p>
                        {product.salePrice != null && (
                          <p className="text-xs font-semibold text-slate-700">
                            Sale {formatPrice(product.salePrice)}
                          </p>
                        )}
                      </td>

                      <td className="px-4 py-3">
                        <Badge tone={stock === 0 ? "danger" : low ? "warning" : "success"}>
                          {stock === 0 ? "Out of stock" : `${stock} in stock`}
                        </Badge>
                        {stock > 0 && low && (
                          <p className="mt-1 text-[11px] text-slate-600">At or below alert level</p>
                        )}
                      </td>

                      <td className="px-4 py-3">
                        <StatusDot active={product.isActive} deleted={product.isDeleted} />
                      </td>

                      <td className="px-4 py-3">
                        <button
                          type="button"
                          onClick={() => toggleField(product, "isFeatured")}
                          disabled={busyId === product._id}
                          className={`relative h-6 w-11 cursor-pointer rounded-full transition ${
                            product.isFeatured ? "bg-slate-900" : "bg-slate-200"
                          } disabled:cursor-not-allowed disabled:opacity-50`}
                          aria-label={product.isFeatured ? "Remove featured" : "Mark featured"}
                        >
                          <span
                            className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition ${
                              product.isFeatured ? "left-[22px]" : "left-0.5"
                            }`}
                          />
                        </button>
                      </td>

                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => toggleField(product, "isActive")}
                            disabled={busyId === product._id}
                            className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-slate-300 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:border-slate-400 disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            <AdminIcon
                              name={product.isActive ? "eyeOff" : "eye"}
                              className="h-3.5 w-3.5"
                            />
                            {product.isActive ? "Hide" : "Publish"}
                          </button>
                          <Link
                            href={`/admin/products/${product._id}/edit`}
                            className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:border-slate-400"
                          >
                            <AdminIcon name="pencil" className="h-3.5 w-3.5" />
                            Edit
                          </Link>
                          <button
                            type="button"
                            onClick={() => removeProduct(product)}
                            disabled={busyId === product._id}
                            className="ml-auto inline-flex items-center gap-1.5 rounded-md border border-red-200 bg-red-50 px-2.5 py-1.5 text-xs font-medium text-red-700 transition hover:border-red-300 hover:bg-red-100 disabled:opacity-50"
                          >
                            <AdminIcon name="trash" className="h-3.5 w-3.5" />
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 px-4 py-3 text-sm">
            <p className="text-xs text-slate-400">
              Page {pagination.page} of {pagination.totalPages}
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => updateFilter("page", Math.max(1, pagination.page - 1))}
                disabled={pagination.page <= 1}
                className={buttonSecondary}
              >
                Previous
              </button>
              <button
                type="button"
                onClick={() => updateFilter("page", Math.min(pagination.totalPages, pagination.page + 1))}
                disabled={pagination.page >= pagination.totalPages}
                className={buttonSecondary}
              >
                Next
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
