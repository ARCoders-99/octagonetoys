"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import AdminIcon from "@/components/admin/AdminIcon";
import { adminFetch } from "@/components/admin/adminFetch";
import { useAdminToast } from "@/components/admin/ToastProvider";
import SortMenu from "@/components/admin/SortMenu";
import { useDragReorder } from "@/components/admin/useDragReorder";
import {
  EmptyState,
  ErrorBanner,
  PageHeader,
  Spinner,
  StatusDot,
  buttonPrimary,
  buttonSecondary,
  inputClass,
} from "@/components/admin/ui";

const SORT_OPTIONS = [
  ["position", "Custom order"],
  ["name_asc", "Name A–Z"],
  ["name_desc", "Name Z–A"],
  ["newest", "Newest first"],
];

function stopCardNavigation(event) {
  event.stopPropagation();
}

function ConfirmDeleteDialog({ category, busy, onCancel, onConfirm }) {
  if (!category) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !busy) onCancel();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="delete-category-title"
        className="w-full max-w-md rounded-lg border border-slate-200 bg-white p-6 shadow-xl"
      >
        <div className="flex items-start gap-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-red-200 bg-red-50 text-red-600">
            <AdminIcon name="trash" className="h-5 w-5" />
          </span>
          <div>
            <h2 id="delete-category-title" className="text-lg font-semibold text-slate-900">
              Delete category?
            </h2>
            <p className="mt-1 text-sm leading-6 text-slate-500">
              “{category.name}” will disappear from the storefront. Its linked collection and products
              will not be deleted.
            </p>
          </div>
        </div>

        <div className="mt-6 flex justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            disabled={busy}
            autoFocus
            className={buttonSecondary}
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={busy}
            className="inline-flex items-center justify-center gap-2 rounded-md bg-red-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <AdminIcon name="trash" className="h-4 w-4" />
            {busy ? "Deleting…" : "Confirm delete"}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function CategoriesClient() {
  const router = useRouter();
  const toast = useAdminToast();
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("position");
  const [busyId, setBusyId] = useState("");
  const [pendingDelete, setPendingDelete] = useState(null);
  const [orderDirty, setOrderDirty] = useState(false);
  const [savingOrder, setSavingOrder] = useState(false);
  const searchTimerRef = useRef(null);

  const load = useCallback(async (term = "", nextSort = "position") => {
    setLoading(true);
    setError("");
    try {
      const query = new URLSearchParams({ sort: nextSort });
      if (term.trim()) query.set("search", term.trim());
      const data = await adminFetch(`/api/admin/categories?${query.toString()}`);
      setCategories(data.categories || []);
      setOrderDirty(false);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (searchTimerRef.current) clearTimeout(searchTimerRef.current);
    searchTimerRef.current = setTimeout(() => {
      searchTimerRef.current = null;
      load(search, sort);
    }, 250);
    return () => clearTimeout(searchTimerRef.current);
  }, [load, search, sort]);

  useEffect(() => {
    if (!pendingDelete) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === "Escape" && !busyId) setPendingDelete(null);
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [pendingDelete, busyId]);

  const reorderCategories = useCallback((sourceId, targetId) => {
    setCategories((current) => {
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

  const drag = useDragReorder(reorderCategories);
  const canReorder = !loading && !search.trim() && sort === "position" && !Boolean(pendingDelete);

  const saveOrder = async () => {
    setSavingOrder(true);
    setError("");
    try {
      await adminFetch("/api/admin/categories/reorder", {
        method: "POST",
        body: JSON.stringify({ ids: categories.map((category) => category._id), start: 0 }),
      });
      setOrderDirty(false);
      toast.success("Category order saved.");
      router.refresh();
    } catch (requestError) {
      const message = requestError.message || "Could not save category order.";
      setError(message);
      toast.error(message);
    } finally {
      setSavingOrder(false);
    }
  };

  const toggleActive = async (category) => {
    setBusyId(category._id);
    setError("");
    try {
      const data = await adminFetch(`/api/admin/categories/${category._id}`, {
        method: "PATCH",
        body: JSON.stringify({ isActive: !category.isActive }),
      });
      setCategories((current) =>
        current.map((item) => (item._id === category._id ? { ...item, ...data.category } : item))
      );
      toast.success(category.isActive ? "Category hidden." : "Category published.");
    } catch (requestError) {
      const message = requestError.message || "Could not update category.";
      setError(message);
      toast.error(message);
    } finally {
      setBusyId("");
    }
  };

  const confirmDelete = async () => {
    if (!pendingDelete) return;

    setBusyId(pendingDelete._id);
    setError("");
    try {
      await adminFetch(`/api/admin/categories/${pendingDelete._id}`, { method: "DELETE" });
      setCategories((current) => current.filter((item) => item._id !== pendingDelete._id));
      toast.success("Category deleted.");
      setPendingDelete(null);
      setOrderDirty(true);
    } catch (requestError) {
      const message = requestError.message || "Could not delete category.";
      setError(message);
      toast.error(message);
      setPendingDelete(null);
    } finally {
      setBusyId("");
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Categories"
        description="The 'Shop by Category' cards on the home page. Drag the handle to set their storefront order, then save. Click a card to edit it."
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
        <Link href="/admin/categories/new" className={buttonPrimary}>
          <AdminIcon name="plus" className="h-4 w-4" />
          New category
        </Link>
      </PageHeader>

      <ErrorBanner message={error} onRetry={() => load(search, sort)} />

      <div className="rounded-lg border border-slate-200 bg-white p-4">
        <form
          onSubmit={(event) => {
            event.preventDefault();
            if (searchTimerRef.current) clearTimeout(searchTimerRef.current);
            searchTimerRef.current = null;
            load(search, sort);
          }}
          className="flex flex-wrap items-center gap-2"
        >
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search categories…"
            className={`${inputClass} max-w-sm`}
          />
          <button type="submit" className={buttonPrimary}>
            <AdminIcon name="search" className="h-4 w-4" />
            Search
          </button>
          <SortMenu
            options={SORT_OPTIONS}
            value={sort}
            ariaLabel="Sort categories"
            onChange={setSort}
            className="ml-auto"
          />
        </form>
      </div>

      {loading ? (
        <Spinner label="Loading categories…" />
      ) : categories.length === 0 ? (
        <EmptyState
          icon="categories"
          title="No categories yet"
          description="Add your first category card to show it on the storefront."
        >
          <Link href="/admin/categories/new" className={buttonPrimary}>
            New category
          </Link>
        </EmptyState>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {categories.map((category) => {
            const linkLabel = category.collectionId
              ? category.collectionId.name
              : "Shop search fallback";
            const busy = busyId === category._id;
            const dragging = drag.draggingId === category._id;

            return (
              <div
                key={category._id}
                onClick={() => router.push(`/admin/categories/${category._id}/edit`)}
                onDragOver={canReorder ? drag.onDragOver : undefined}
                onDrop={
                  canReorder
                    ? (event) => {
                        event.stopPropagation();
                        drag.onDrop(event, category._id);
                      }
                    : undefined
                }
                className={`group flex cursor-pointer flex-col overflow-hidden rounded-lg border border-slate-200 bg-white transition hover:border-slate-900 hover:shadow-md focus-within:border-slate-900 ${
                  dragging ? "opacity-50" : ""
                }`}
              >
                <div className="relative aspect-square bg-slate-50">
                  {category.image ? (
                    <Image
                      src={category.image}
                      alt={category.name}
                      fill
                      sizes="(max-width: 640px) 45vw, 240px"
                      className="object-contain p-4 transition group-hover:scale-[1.02]"
                    />
                  ) : (
                    <div className="grid h-full place-items-center text-slate-300">
                      <AdminIcon name="categories" className="h-8 w-8" />
                    </div>
                  )}
                  <div className="absolute left-3 top-3">
                    <StatusDot active={category.isActive} deleted={category.isDeleted} boxed />
                  </div>
                  <div className="absolute right-3 top-3">
                    <button
                      type="button"
                      draggable={canReorder}
                      disabled={!canReorder}
                      onDragStart={(event) => {
                        stopCardNavigation(event);
                        drag.onDragStart(event, category._id);
                      }}
                      onDragEnd={drag.onDragEnd}
                      onClick={stopCardNavigation}
                      aria-label={`Drag to reorder ${category.name}`}
                      title={canReorder ? "Drag to reorder" : "Use Custom order to drag"}
                      className={`grid h-7 w-7 place-items-center rounded-md border border-slate-200 bg-white/90 shadow-sm transition ${
                        canReorder
                          ? "cursor-grab text-slate-500 hover:border-slate-900 hover:text-slate-900 active:cursor-grabbing"
                          : "cursor-not-allowed text-slate-300 opacity-60"
                      }`}
                    >
                      <AdminIcon name="grip" className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div className="p-4 pb-2">
                  <h2 className="truncate text-base font-semibold uppercase text-slate-900">
                    {category.name}
                  </h2>
                  <p className="truncate text-xs text-slate-400">/{category.slug}</p>

                  <p className="mt-2 flex items-center gap-1.5 text-xs text-slate-500">
                    <span className="font-medium text-slate-400">Links to:</span>
                    <span className="truncate">{linkLabel}</span>
                  </p>
                </div>

                <div className="mt-auto flex flex-wrap items-center gap-2 p-4 pt-2">
                  <Link
                    href={`/admin/categories/${category._id}/edit`}
                    onClick={stopCardNavigation}
                    className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:border-slate-400 hover:bg-slate-50"
                  >
                    <AdminIcon name="pencil" className="h-3.5 w-3.5" />
                    Edit
                  </Link>
                  <button
                    type="button"
                    onClick={(event) => {
                      stopCardNavigation(event);
                      toggleActive(category);
                    }}
                    disabled={busy}
                    className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium transition disabled:opacity-50 ${
                      category.isActive
                        ? "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                        : "border-slate-300 bg-white text-slate-700 hover:border-slate-400 hover:bg-slate-50"
                    }`}
                  >
                    <AdminIcon
                      name={category.isActive ? "eyeOff" : "eye"}
                      className="h-3.5 w-3.5"
                    />
                    {category.isActive ? "Hide" : "Publish"}
                  </button>
                  <button
                    type="button"
                    onClick={(event) => {
                      stopCardNavigation(event);
                      setPendingDelete(category);
                    }}
                    disabled={busy}
                    className="ml-auto inline-flex items-center gap-1.5 rounded-md border border-red-200 bg-red-50 px-2.5 py-1.5 text-xs font-medium text-red-700 transition hover:border-red-300 hover:bg-red-100 disabled:opacity-50"
                  >
                    <AdminIcon name="trash" className="h-3.5 w-3.5" />
                    Delete
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <ConfirmDeleteDialog
        category={pendingDelete}
        busy={Boolean(busyId && pendingDelete)}
        onCancel={() => setPendingDelete(null)}
        onConfirm={confirmDelete}
      />
    </div>
  );
}
