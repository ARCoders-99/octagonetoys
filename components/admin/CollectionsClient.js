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

const SORT_OPTIONS = [
  ["position", "Custom order"],
  ["name_asc", "Name A–Z"],
  ["name_desc", "Name Z–A"],
  ["newest", "Newest first"],
];

export default function CollectionsClient() {
  const toast = useAdminToast();
  const [collections, setCollections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("position");
  const [busyId, setBusyId] = useState("");
  const [orderDirty, setOrderDirty] = useState(false);
  const [savingOrder, setSavingOrder] = useState(false);

  const load = useCallback(async (term = "", nextSort = "position") => {
    setLoading(true);
    setError("");
    try {
      const query = new URLSearchParams({ limit: "100", sort: nextSort });
      if (term.trim()) query.set("search", term.trim());
      const data = await adminFetch(`/api/admin/collections?${query.toString()}`);
      setCollections(data.collections || []);
      setOrderDirty(false);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load("", "position");
  }, [load]);

  const reorderCollections = useCallback((sourceId, targetId) => {
    setCollections((current) => {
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

  const drag = useDragReorder(reorderCollections);
  const canReorder = !loading && !search.trim() && sort === "position";

  const saveOrder = async () => {
    setSavingOrder(true);
    setError("");
    try {
      await adminFetch("/api/admin/collections/reorder", {
        method: "POST",
        body: JSON.stringify({ ids: collections.map((collection) => collection._id), start: 0 }),
      });
      setOrderDirty(false);
      toast.success("Collection order saved.");
    } catch (requestError) {
      const message = requestError.message || "Could not save collection order.";
      setError(message);
      toast.error(message);
    } finally {
      setSavingOrder(false);
    }
  };

  const toggleField = async (collection, field) => {
    setBusyId(collection._id);
    setError("");
    try {
      const data = await adminFetch(`/api/admin/collections/${collection._id}`, {
        method: "PATCH",
        body: JSON.stringify({ [field]: !collection[field] }),
      });
      setCollections((current) =>
        current.map((item) =>
          item._id === collection._id ? { ...item, ...data.collection } : item
        )
      );
      const labels = { isActive: "Collection visibility", isFeatured: "Featured status" };
      toast.success(`${labels[field] || "Collection"} updated.`);
    } catch (requestError) {
      const message = requestError.message || "Could not update collection.";
      setError(message);
      toast.error(message);
    } finally {
      setBusyId("");
    }
  };

  const removeCollection = async (collection) => {
    if (!window.confirm(`Delete “${collection.name}”? Products stay in the catalogue but this collection will disappear.`)) {
      return;
    }

    setBusyId(collection._id);
    setError("");
    try {
      await adminFetch(`/api/admin/collections/${collection._id}`, { method: "DELETE" });
      setCollections((current) => current.filter((item) => item._id !== collection._id));
      setOrderDirty(true);
      toast.success("Collection deleted.");
    } catch (requestError) {
      const message = requestError.message || "Could not delete collection.";
      setError(message);
      toast.error(message);
    } finally {
      setBusyId("");
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Collections"
        description="Group products into themed collections. Drag the handle to set their storefront order, then save."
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
        <Link href="/admin/collections/new" className={buttonPrimary}>
          <AdminIcon name="plus" className="h-4 w-4" />
          New collection
        </Link>
      </PageHeader>

      <ErrorBanner message={error} onRetry={() => load(search, sort)} />

      <div className="rounded-lg border border-slate-200 bg-white p-4">
        <form
          onSubmit={(event) => {
            event.preventDefault();
            load(search, sort);
          }}
          className="flex flex-wrap items-center gap-2"
        >
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search collections…"
            className={`${inputClass} max-w-sm`}
          />
          <button type="submit" className={buttonPrimary}>
            <AdminIcon name="search" className="h-4 w-4" />
            Search
          </button>
          <SortMenu
            options={SORT_OPTIONS}
            value={sort}
            ariaLabel="Sort collections"
            onChange={(nextSort) => {
              setSort(nextSort);
              load(search, nextSort);
            }}
            className="ml-auto"
          />
        </form>
      </div>

      {loading ? (
        <Spinner label="Loading collections…" />
      ) : collections.length === 0 ? (
        <EmptyState
          icon="collections"
          title="No collections yet"
          description="Create your first collection to organise the storefront."
        >
          <Link href="/admin/collections/new" className={buttonPrimary}>
            New collection
          </Link>
        </EmptyState>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {collections.map((collection) => {
            const dragging = drag.draggingId === collection._id;

            return (
              <div
                key={collection._id}
                onDragOver={canReorder ? drag.onDragOver : undefined}
                onDrop={
                  canReorder
                    ? (event) => drag.onDrop(event, collection._id)
                    : undefined
                }
                className={`overflow-hidden rounded-lg border border-slate-200 bg-white transition hover:border-slate-900 ${
                  dragging ? "opacity-50" : ""
                }`}
              >
                <div className="relative aspect-[16/9] bg-slate-100">
                  {collection.image ? (
                    <Image src={collection.image} alt={collection.name} fill sizes="(max-width: 768px) 90vw, 33vw" className="object-cover" />
                  ) : (
                    <div className="grid h-full place-items-center text-slate-300">
                      <AdminIcon name="collections" className="h-8 w-8" />
                    </div>
                  )}
                  <div className="absolute left-3 top-3">
                    <StatusDot active={collection.isActive} deleted={collection.isDeleted} boxed />
                  </div>
                  <div className="absolute right-3 top-3">
                    <button
                      type="button"
                      draggable={canReorder}
                      disabled={!canReorder}
                      onDragStart={(event) => drag.onDragStart(event, collection._id)}
                      onDragEnd={drag.onDragEnd}
                      aria-label={`Drag to reorder ${collection.name}`}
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

                <div className="p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h2 className="truncate text-base font-semibold text-slate-900">{collection.name}</h2>
                      <p className="truncate text-xs text-slate-400">/collections/{collection.slug}</p>
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5">
                      {collection.isFeatured && <Badge tone="slate">Featured</Badge>}
                      <Badge tone="slate">{collection.productCount ?? 0} products</Badge>
                    </div>
                  </div>

                  <p className="mt-2 line-clamp-2 min-h-10 text-xs leading-5 text-slate-500">
                    {collection.description || "No description yet."}
                  </p>

                  <div className="mt-4 flex flex-wrap items-center gap-2">
                    <Link
                      href={`/admin/collections/${collection._id}/edit`}
                      className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:border-slate-400"
                    >
                      <AdminIcon name="pencil" className="h-3.5 w-3.5" />
                      Edit
                    </Link>
                    <button
                      type="button"
                      onClick={() => toggleField(collection, "isActive")}
                      disabled={busyId === collection._id}
                      className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:border-slate-400 disabled:opacity-50"
                    >
                      <AdminIcon
                        name={collection.isActive ? "eyeOff" : "eye"}
                        className="h-3.5 w-3.5"
                      />
                      {collection.isActive ? "Hide" : "Publish"}
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleField(collection, "isFeatured")}
                      disabled={busyId === collection._id}
                      className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:border-slate-400 disabled:opacity-50"
                    >
                      <AdminIcon name="reviews" className="h-3.5 w-3.5" />
                      {collection.isFeatured ? "Unfeature" : "Feature"}
                    </button>
                    <button
                      type="button"
                      onClick={() => removeCollection(collection)}
                      disabled={busyId === collection._id}
                      className="ml-auto inline-flex items-center gap-1.5 rounded-md border border-red-200 bg-red-50 px-2.5 py-1.5 text-xs font-medium text-red-700 transition hover:border-red-300 hover:bg-red-100 disabled:opacity-50"
                    >
                      <AdminIcon name="trash" className="h-3.5 w-3.5" />
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
