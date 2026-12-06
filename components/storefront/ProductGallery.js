"use client";

import Image from "next/image";
import { useCallback, useEffect, useState } from "react";

export default function ProductGallery({ images = [], name = "Product", salePercent = 0 }) {
  const [selected, setSelected] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [zoomed, setZoomed] = useState(false);

  const hasMultiple = images.length > 1;

  const goPrev = useCallback(() => {
    setSelected((index) => (index - 1 + images.length) % images.length);
    setZoomed(false);
  }, [images.length]);

  const goNext = useCallback(() => {
    setSelected((index) => (index + 1) % images.length);
    setZoomed(false);
  }, [images.length]);

  const closeLightbox = useCallback(() => {
    setLightboxOpen(false);
    setZoomed(false);
  }, []);

  useEffect(() => {
    if (!lightboxOpen) return undefined;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (event) => {
      if (event.key === "Escape") closeLightbox();
      if (event.key === "ArrowLeft") goPrev();
      if (event.key === "ArrowRight") goNext();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [lightboxOpen, closeLightbox, goPrev, goNext]);

  if (!images.length) {
    return (
      <div className="relative mx-auto flex aspect-square w-full max-w-[420px] items-center justify-center overflow-hidden rounded-3xl border border-slate-200 bg-slate-50 text-7xl">
        🧸
      </div>
    );
  }

  const active = images[selected] || images[0];

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
      {hasMultiple && (
        <div className="order-2 flex gap-2 overflow-x-auto pb-1 sm:order-1 sm:max-h-[460px] sm:w-[84px] sm:shrink-0 sm:flex-col sm:overflow-y-auto sm:overflow-x-hidden sm:pb-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {images.map((image, index) => (
            <button
              key={`${image.url}-${index}`}
              type="button"
              onClick={() => setSelected(index)}
              aria-label={`View image ${index + 1}`}
              aria-pressed={index === selected}
              className={`relative aspect-square w-16 shrink-0 overflow-hidden rounded-xl border-2 bg-white transition sm:w-full ${
                index === selected
                  ? "border-toy-purple shadow-sm"
                  : "border-slate-200 hover:border-slate-400"
              }`}
            >
              <Image
                src={image.url}
                alt={image.alt || `${name} image ${index + 1}`}
                fill
                sizes="84px"
                className="object-cover"
              />
            </button>
          ))}
        </div>
      )}

      <div className="order-1 w-full max-w-[420px] sm:order-2 sm:max-w-[460px]">
        <div className="relative aspect-square w-full overflow-hidden rounded-3xl border border-slate-200 bg-white">
          <Image
            src={active.url}
            alt={active.alt || name}
            fill
            priority
            sizes="(max-width: 640px) 100vw, 460px"
            className="object-contain p-3 sm:p-4"
          />
          <button
            type="button"
            onClick={() => {
              setZoomed(false);
              setLightboxOpen(true);
            }}
            aria-label="Open image full screen"
            className="absolute right-3 top-3 grid h-10 w-10 place-items-center rounded-full border border-slate-200 bg-white/95 text-slate-700 shadow-sm transition hover:border-toy-purple hover:text-toy-purple"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-5 w-5" aria-hidden="true">
              <path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
          {salePercent > 0 && (
            <span className="absolute left-4 top-4 rounded-full bg-toy-purple px-3 py-1.5 text-[11px] font-black leading-none text-white shadow-md">
              -{salePercent}%
            </span>
          )}
        </div>

        {hasMultiple && (
          <div className="mt-3 flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={goPrev}
              aria-label="Previous image"
              className="grid h-10 w-10 place-items-center rounded-full border border-slate-200 bg-white text-slate-700 shadow-sm transition hover:border-toy-purple hover:text-toy-purple active:scale-95"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-5 w-5" aria-hidden="true">
                <path d="m15 18-6-6 6-6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
            <span className="min-w-[52px] text-center text-xs font-bold text-slate-500">
              {selected + 1} / {images.length}
            </span>
            <button
              type="button"
              onClick={goNext}
              aria-label="Next image"
              className="grid h-10 w-10 place-items-center rounded-full border border-slate-200 bg-white text-slate-700 shadow-sm transition hover:border-toy-purple hover:text-toy-purple active:scale-95"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-5 w-5" aria-hidden="true">
                <path d="m9 6 6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          </div>
        )}
      </div>

      {lightboxOpen && (
        <div
          className="fixed inset-0 z-[100] bg-black/90"
          role="dialog"
          aria-modal="true"
          aria-label="Product image viewer"
        >
          <div className="flex h-full flex-col">
            <div className="flex items-center justify-between gap-3 px-4 py-3 sm:px-6">
              <p className="truncate text-sm font-semibold text-white/85">
                {name}
                {hasMultiple ? <span className="ml-2 text-white/60">{selected + 1} / {images.length}</span> : null}
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setZoomed((value) => !value)}
                  aria-label={zoomed ? "Zoom out" : "Zoom in"}
                  className="grid h-10 w-10 place-items-center rounded-full bg-white/10 text-white transition hover:bg-white/20"
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-5 w-5" aria-hidden="true">
                    {zoomed ? (
                      <path d="M5 12h14" strokeLinecap="round" />
                    ) : (
                      <path d="M12 5v14M5 12h14" strokeLinecap="round" />
                    )}
                  </svg>
                </button>
                <button
                  type="button"
                  onClick={closeLightbox}
                  aria-label="Close image viewer"
                  className="grid h-10 w-10 place-items-center rounded-full bg-white/10 text-white transition hover:bg-white/20"
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-5 w-5" aria-hidden="true">
                    <path d="M6 6l12 12M18 6 6 18" strokeLinecap="round" />
                  </svg>
                </button>
              </div>
            </div>

            <div className="relative flex min-h-0 flex-1 items-center justify-center px-4 pb-4 sm:px-8">
              {hasMultiple && (
                <button
                  type="button"
                  onClick={goPrev}
                  aria-label="Previous image"
                  className="absolute left-2 top-1/2 z-10 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-white/10 text-white transition hover:bg-white/20 sm:left-4 sm:h-12 sm:w-12"
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-5 w-5 sm:h-6 sm:w-6" aria-hidden="true">
                    <path d="m15 18-6-6 6-6" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </button>
              )}

              <div
                className={`relative flex h-full w-full max-w-5xl items-center justify-center ${zoomed ? "overflow-auto cursor-zoom-out" : "overflow-hidden cursor-zoom-in"}`}
                onClick={() => setZoomed((value) => !value)}
                role="button"
                tabIndex={0}
                aria-label={zoomed ? "Zoom out image" : "Zoom in image"}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    setZoomed((value) => !value);
                  }
                }}
              >
                <div className={`relative transition-all duration-200 ${zoomed ? "h-[140%] w-[140%] min-h-[500px] min-w-[300px] sm:min-h-[700px] sm:min-w-[700px]" : "h-full w-full"}`}>
                  <Image
                    src={active.url}
                    alt={active.alt || name}
                    fill
                    sizes="100vw"
                    className="object-contain"
                    priority
                  />
                </div>
              </div>

              {hasMultiple && (
                <button
                  type="button"
                  onClick={goNext}
                  aria-label="Next image"
                  className="absolute right-2 top-1/2 z-10 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-white/10 text-white transition hover:bg-white/20 sm:right-4 sm:h-12 sm:w-12"
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-5 w-5 sm:h-6 sm:w-6" aria-hidden="true">
                    <path d="m9 6 6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </button>
              )}
            </div>

            {hasMultiple && (
              <div className="px-4 pb-4">
                <div className="mx-auto flex max-w-3xl gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                  {images.map((image, index) => (
                    <button
                      key={`lightbox-${image.url}-${index}`}
                      type="button"
                      onClick={() => {
                        setSelected(index);
                        setZoomed(false);
                      }}
                      aria-label={`View image ${index + 1}`}
                      className={`relative h-14 w-14 shrink-0 overflow-hidden rounded-lg border-2 bg-white/5 sm:h-16 sm:w-16 ${
                        index === selected ? "border-white" : "border-transparent opacity-70 hover:opacity-100"
                      }`}
                    >
                      <Image
                        src={image.url}
                        alt={image.alt || `${name} image ${index + 1}`}
                        fill
                        sizes="64px"
                        className="object-cover"
                      />
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
