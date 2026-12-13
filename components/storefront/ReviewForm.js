"use client";

import Image from "next/image";
import { useEffect, useState } from "react";

export default function ReviewForm({ productId }) {
  const [rating, setRating] = useState(5);
  const [form, setForm] = useState({ name: "", email: "", title: "", comment: "" });
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState("");
  const [status, setStatus] = useState({ type: "", message: "" });
  const [saving, setSaving] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!imageFile) {
      setImagePreview("");
      return undefined;
    }
    const url = URL.createObjectURL(imageFile);
    setImagePreview(url);
    return () => URL.revokeObjectURL(url);
  }, [imageFile]);

  const update = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  };

  const handleImageChange = (event) => {
    const file = event.target.files?.[0];
    if (!file) {
      setImageFile(null);
      return;
    }
    setImageFile(file);
  };

  const removeImage = () => {
    setImageFile(null);
    setImagePreview("");
  };

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setStatus({ type: "", message: "" });

    try {
      const formData = new FormData();
      formData.append("productId", productId);
      formData.append("rating", String(rating));
      formData.append("name", form.name);
      formData.append("email", form.email);
      formData.append("title", form.title);
      formData.append("comment", form.comment);
      if (imageFile) formData.append("image", imageFile);

      const response = await fetch("/api/reviews", {
        method: "POST",
        body: formData,
      });
      const data = await response.json();

      if (!response.ok) throw new Error(data.error || "Could not submit your review");

      setStatus({
        type: "success",
        message: data.message || "Thank you! Your review will appear after approval.",
      });
      setForm({ name: "", email: "", title: "", comment: "" });
      setRating(5);
      setImageFile(null);
      setImagePreview("");
      event.target.reset();
    } catch (error) {
      setStatus({ type: "error", message: error.message });
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-lg font-black text-ink-900">Write a review</h3>
          <p className="mt-1 text-sm text-slate-500">
            Share how the toy worked for your family. Reviews are published after moderation.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          aria-expanded={open}
          aria-controls="review-form-fields"
          aria-label={open ? "Collapse review form" : "Expand review form"}
          className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#f4edff] text-toy-purple transition hover:bg-toy-purple hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-toy-purple/50"
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            className={`h-5 w-5 transition-transform duration-300 ${open ? "rotate-180" : ""}`}
            aria-hidden="true"
          >
            <path d="m6 9 6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      </div>

      {open && (
        <div id="review-form-fields">

      {status.message && (
        <div
          className={`mt-4 rounded-xl px-4 py-3 text-sm font-medium ${
            status.type === "success"
              ? "bg-emerald-50 text-emerald-700"
              : "bg-rose-50 text-rose-700"
          }`}
        >
          {status.message}
        </div>
      )}

      <div className="mt-4">
        <span className="text-xs font-bold uppercase tracking-wide text-slate-500">Your rating</span>
        <div className="mt-1 flex gap-1">
          {[1, 2, 3, 4, 5].map((star) => (
            <button
              key={star}
              type="button"
              onClick={() => setRating(star)}
              className={`text-2xl transition ${star <= rating ? "text-toy-orange" : "text-slate-200 hover:text-amber-300"}`}
              aria-label={`${star} star${star > 1 ? "s" : ""}`}
            >
              ★
            </button>
          ))}
        </div>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <label className="block text-sm">
          <span className="mb-1 block font-semibold text-slate-700">Name</span>
          <input
            name="name"
            value={form.name}
            onChange={update}
            required
            className="w-full rounded-xl border border-slate-200 px-3 py-2.5 outline-none focus:border-toy-orange"
            placeholder="Your name"
          />
        </label>
        <label className="block text-sm">
          <span className="mb-1 block font-semibold text-slate-700">Email (optional)</span>
          <input
            name="email"
            type="email"
            value={form.email}
            onChange={update}
            className="w-full rounded-xl border border-slate-200 px-3 py-2.5 outline-none focus:border-toy-orange"
            placeholder="you@example.com"
          />
        </label>
      </div>

      <label className="mt-3 block text-sm">
        <span className="mb-1 block font-semibold text-slate-700">Title (optional)</span>
        <input
          name="title"
          value={form.title}
          onChange={update}
          className="w-full rounded-xl border border-slate-200 px-3 py-2.5 outline-none focus:border-toy-orange"
          placeholder="Great gift for a 5-year-old"
        />
      </label>

      <label className="mt-3 block text-sm">
        <span className="mb-1 block font-semibold text-slate-700">Review</span>
        <textarea
          name="comment"
          value={form.comment}
          onChange={update}
          rows={4}
          className="w-full rounded-xl border border-slate-200 px-3 py-2.5 outline-none focus:border-toy-orange"
          placeholder="What did you like? Was it durable and safe?"
        />
      </label>

      <div className="mt-3">
        <span className="mb-1 block text-sm font-semibold text-slate-700">Add a photo (optional)</span>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
          <label className="inline-flex w-full cursor-pointer items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-3 text-sm font-medium text-slate-600 transition hover:border-toy-orange hover:bg-amber-50 sm:w-auto">
            <input
              type="file"
              name="image"
              accept="image/jpeg,image/png,image/webp,image/avif"
              onChange={handleImageChange}
              className="sr-only"
            />
            {imageFile ? "Change photo" : "Choose photo"}
          </label>

          {imagePreview ? (
            <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-xl border border-slate-200 bg-white">
              <Image src={imagePreview} alt="Review preview" fill sizes="96px" className="object-cover" />
              <button
                type="button"
                onClick={removeImage}
                aria-label="Remove selected image"
                className="absolute right-1 top-1 grid h-6 w-6 place-items-center rounded-full bg-black/65 text-xs font-bold text-white transition hover:bg-black"
              >
                ×
              </button>
            </div>
          ) : (
            <p className="text-xs text-slate-500 sm:pt-3">JPG, PNG, WebP or AVIF. Max 5 MB.</p>
          )}
        </div>
      </div>

      <button
        type="submit"
        disabled={saving}
        className="mt-4 rounded-full bg-toy-orange px-6 py-3 text-xs font-black uppercase tracking-wide text-white shadow-sm transition hover:bg-toy-orange-deep disabled:opacity-60"
      >
        {saving ? "Submitting…" : "Submit review"}
      </button>
        </div>
      )}
    </form>
  );
}
