"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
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
  buttonDanger,
  buttonPrimary,
  buttonSecondary,
  inputClass,
} from "@/components/admin/ui";

const EMPTY_FORM = {
  name: "",
  slug: "",
  image: "",
  imagePublicId: "",
  collectionId: "",
  isActive: true,
};

function slugify(value = "") {
  return String(value)
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, "")
    .replace(/[\s_-]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export default function CategoryForm({ categoryId = null }) {
  const isEdit = Boolean(categoryId);
  const router = useRouter();
  const toast = useAdminToast();

  const [form, setForm] = useState(EMPTY_FORM);
  const [slugTouched, setSlugTouched] = useState(false);
  const [collections, setCollections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    const load = async () => {
      try {
        const collectionsData = await adminFetch("/api/admin/collections?limit=200");
        if (!active) return;
        setCollections(collectionsData.collections || []);

        if (isEdit) {
          const data = await adminFetch(`/api/admin/categories/${categoryId}`);
          if (!active) return;
          const category = data.category;
          setForm({
            name: category.name || "",
            slug: category.slug || "",
            image: category.image || "",
            imagePublicId: category.imagePublicId || "",
            collectionId: category.collectionId?._id || "",
            isActive: category.isActive !== false,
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
  }, [isEdit, categoryId]);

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

  const uploadImage = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setUploading(true);
    setError("");
    try {
      const body = new FormData();
      body.append("files", file);
      const data = await adminFetch("/api/admin/upload", { method: "POST", body });
      const uploaded = data.images?.[0];
      setForm((current) => ({
        ...current,
        image: uploaded?.url || "",
        imagePublicId: uploaded?.publicId || "",
      }));
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setUploading(false);
    }
  };

  const releaseMedia = async (media) => {
    if (!media?.publicId && !String(media?.url || "").startsWith("/uploads/")) return;
    try {
      await adminFetch("/api/admin/media/release", {
        method: "POST",
        body: JSON.stringify({
          publicId: media.publicId || "",
          url: media.url || "",
          resourceType: "image",
        }),
      });
    } catch (requestError) {
      setError(`Image was removed, but cleanup failed: ${requestError.message}`);
    }
  };

  const removeImage = () => {
    const removed = { url: form.image, publicId: form.imagePublicId };
    setForm((current) => ({ ...current, image: "", imagePublicId: "" }));
    if (removed.url || removed.publicId) void releaseMedia(removed);
  };

  const submit = async (event) => {
    event.preventDefault();
    setError("");

    if (!form.name.trim()) {
      const message = "Category name is required.";
      setError(message);
      toast.error(message);
      return;
    }

    const payload = {
      name: form.name.trim(),
      slug: form.slug || slugify(form.name),
      image: form.image,
      imagePublicId: form.imagePublicId,
      collectionId: form.collectionId || "none",
      isActive: form.isActive,
    };

    setSaving(true);
    try {
      await adminFetch(isEdit ? `/api/admin/categories/${categoryId}` : "/api/admin/categories", {
        method: isEdit ? "PUT" : "POST",
        body: JSON.stringify(payload),
      });
      toast.success(isEdit ? "Category updated successfully." : "Category created successfully.");
      router.push("/admin/categories");
      router.refresh();
    } catch (requestError) {
      const message = requestError.message || "Could not save category.";
      setError(message);
      toast.error(message);
      setSaving(false);
    }
  };

  if (loading) return <Spinner label="Loading category…" />;

  return (
    <form onSubmit={submit} className="space-y-6">
      <PageHeader
        title={isEdit ? "Edit category" : "New category"}
        description="This card appears in the home page 'Shop by Category' section. A transparent PNG looks best on the white card."
      >
        <Link href="/admin/categories" className={buttonSecondary}>
          <AdminIcon name="close" className="h-4 w-4" />
          Cancel
        </Link>
        <button type="submit" disabled={saving} className={buttonPrimary}>
          <AdminIcon name="check" className="h-4 w-4" />
          {saving ? "Saving…" : isEdit ? "Save changes" : "Create category"}
        </button>
      </PageHeader>

      <ErrorBanner message={error} />

      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="space-y-6">
          <Card>
            <h2 className="text-lg font-semibold text-slate-900">Details</h2>
            <div className="mt-4 space-y-4">
              <Field label="Category name *" hint="Shown under the image on the storefront.">
                <input
                  name="name"
                  value={form.name}
                  onChange={updateName}
                  className={inputClass}
                  placeholder="Play Houses"
                />
              </Field>
              <Field label="Slug" hint="Internal identifier. Must be unique.">
                <input
                  name="slug"
                  value={form.slug}
                  onChange={(event) => {
                    setSlugTouched(true);
                    update(event);
                  }}
                  className={inputClass}
                />
              </Field>
            </div>
          </Card>

          <Card>
            <h2 className="text-lg font-semibold text-slate-900">Where it links</h2>
            <p className="mt-1 text-xs text-slate-500">
              Pick the collection this card should open. Leave it empty to fall back to a shop search
              for the category name.
            </p>
            <div className="mt-4 space-y-4">
              <Field label="Linked collection">
                <select
                  name="collectionId"
                  value={form.collectionId}
                  onChange={update}
                  className={inputClass}
                >
                  <option value="">No collection — use shop search</option>
                  {collections.map((collection) => (
                    <option key={collection._id} value={collection._id}>
                      {collection.name}
                    </option>
                  ))}
                </select>
              </Field>
              {form.collectionId && (
                <Link
                  href={`/admin/collections/${form.collectionId}/edit`}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-900 underline underline-offset-2"
                >
                  Edit the linked collection
                  <AdminIcon name="arrowRight" className="h-3.5 w-3.5" />
                </Link>
              )}
            </div>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <h2 className="text-lg font-semibold text-slate-900">Card image</h2>
            <p className="mt-1 text-xs text-slate-500">
              Transparent PNG recommended so it blends into the white card.
            </p>
            <div className="mt-3 overflow-hidden rounded-md border border-slate-200 bg-slate-50">
              <div className="relative aspect-square">
                {form.image ? (
                  <Image
                    src={form.image}
                    alt={form.name || "Category image"}
                    fill
                    sizes="340px"
                    className="object-contain p-5"
                  />
                ) : (
                  <div className="grid h-full place-items-center text-slate-300">
                    <AdminIcon name="categories" className="h-8 w-8" />
                  </div>
                )}
              </div>
            </div>

            <div className="mt-3 flex gap-2">
              <label className={`${buttonSecondary} flex-1 cursor-pointer justify-center`}>
                <AdminIcon name="upload" className="h-4 w-4" />
                {uploading ? "Uploading…" : "Upload image"}
                <input
                  type="file"
                  accept="image/*"
                  onChange={uploadImage}
                  className="hidden"
                  disabled={uploading}
                />
              </label>
              {form.image && (
                <button
                  type="button"
                  onClick={removeImage}
                  className={buttonDanger}
                >
                  <AdminIcon name="trash" className="h-4 w-4" />
                  Remove
                </button>
              )}
            </div>

            <input
              value={form.image}
              onChange={(event) =>
                setForm((current) => ({ ...current, image: event.target.value }))
              }
              placeholder="Or paste an image URL"
              className={`${inputClass} mt-2`}
            />
          </Card>

          <Card>
            <h2 className="text-lg font-semibold text-slate-900">Publishing</h2>
            <div className="mt-4 space-y-3">
              <label className="flex items-center justify-between gap-3 rounded-md border border-slate-200 px-3 py-2.5">
                <span>
                  <span className="block text-sm font-medium text-slate-900">Active</span>
                  <span className="block text-xs text-slate-500">Show on the storefront.</span>
                </span>
                <input
                  type="checkbox"
                  name="isActive"
                  checked={form.isActive}
                  onChange={update}
                  className="h-4 w-4 rounded text-slate-900"
                />
              </label>
            </div>
          </Card>

          <button type="submit" disabled={saving} className={`${buttonPrimary} w-full`}>
            <AdminIcon name="check" className="h-4 w-4" />
            {saving ? "Saving…" : isEdit ? "Save changes" : "Create category"}
          </button>
        </div>
      </div>
    </form>
  );
}
