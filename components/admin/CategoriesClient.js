"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { adminFetch } from "@/components/admin/adminFetch";
import {
  Badge,
  EmptyState,
  ErrorBanner,
  PageHeader,
  Spinner,
  buttonPrimary,
  inputClass,
} from "@/components/admin/ui";

export default function CategoriesClient() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [busyId, setBusyId] = useState("");

  const load = useCallback(async (term = "") => {
    setLoading(true);
    setError("");
    try {
      const query = new URLSearchParams();
      if (term.trim()) query.set("search", term.trim());
      const data = await adminFetch(`/api/admin/categories?${query.toString()}`);
      setCategories(data.categories || []);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load("");
  }, [load]);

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
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusyId("");
    }
  };

  const removeCategory = async (category) => {
    if (!window.confirm(`Delete “${category.name}”? It will disappear from the storefront.`)) {
      return;
    }

    setBusyId(category._id);
    setError("");
    try {
      await adminFetch(`/api/admin/categories/${category._id}`, { method: "DELETE" });
      setCategories((current) => current.filter((item) => item._id !== category._id));
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusyId("");
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Categories"
        description="The 'Shop by Category' cards on the home page. Upload a transparent image, name it, and link it to a collection. Lower order numbers appear first."
      >
        <Link href="/admin/categories/new" className={buttonPrimary}>
          + New category
        </Link>
      </PageHeader>

      <ErrorBanner message={error} onRetry={() => load(search)} />

      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <form
          onSubmit={(event) => {
            event.preventDefault();
            load(search);
          }}
          className="flex flex-wrap gap-2"
        >
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search categories…"
            className={`${inputClass} max-w-sm`}
          />
          <button type="submit" className="rounded-xl bg-ink-900 px-4 py-2.5 text-sm font-bold text-white hover:bg-ink-800">
            Search
          </button>
        </form>
      </div>

      {loading ? (
        <Spinner label="Loading categories…" />
      ) : categories.length === 0 ? (
        <EmptyState
          icon="🎠"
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
            return (
              <div key={category._id} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                <div className="relative aspect-square bg-slate-50">
                  {category.image ? (
                    <Image
                      src={category.image}
                      alt={category.name}
                      fill
                      sizes="(max-width: 640px) 45vw, 240px"
                      className="object-contain p-4"
                    />
                  ) : (
                    <div className="grid h-full place-items-center text-5xl">🎠</div>
                  )}
                  <div className="absolute left-3 top-3 flex gap-2">
                    <Badge tone={category.isActive ? "success" : "slate"}>
                      {category.isActive ? "Active" : "Hidden"}
                    </Badge>
                  </div>
                </div>

                <div className="p-4">
                  <h2 className="truncate text-base font-black uppercase text-ink-900">{category.name}</h2>
                  <p className="truncate text-xs text-slate-400">/{category.slug}</p>

                  <p className="mt-2 flex items-center gap-1.5 text-xs text-slate-500">
                    <span className="font-bold text-slate-400">Links to:</span>
                    <span className="truncate">{linkLabel}</span>
                  </p>
                  <p className="mt-1 text-xs text-slate-400">Order: {category.position ?? 0}</p>

                  <div className="mt-4 flex flex-wrap items-center gap-2">
                    <Link
                      href={`/admin/categories/${category._id}/edit`}
                      className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-bold text-ink-700 hover:border-slate-300"
                    >
                      Edit
                    </Link>
                    <button
                      type="button"
                      onClick={() => toggleActive(category)}
                      disabled={busyId === category._id}
                      className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-bold text-slate-600 hover:border-slate-300 disabled:opacity-50"
                    >
                      {category.isActive ? "Hide" : "Publish"}
                    </button>
                    <button
                      type="button"
                      onClick={() => removeCategory(category)}
                      disabled={busyId === category._id}
                      className="ml-auto rounded-lg border border-rose-200 px-2.5 py-1.5 text-xs font-bold text-rose-600 hover:bg-rose-50 disabled:opacity-50"
                    >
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
