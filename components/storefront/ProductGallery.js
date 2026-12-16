"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";

const ZOOM_SCALE = 2.2;
const DESKTOP_PREVIEW_LIMIT = 5;
const TABLET_PREVIEW_LIMIT = 3;

function ExpandIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-5 w-5" aria-hidden="true">
      <path d="M9 3H4.5A1.5 1.5 0 0 0 3 4.5V9M15 3h4.5A1.5 1.5 0 0 1 21 4.5V9M9 21H4.5A1.5 1.5 0 0 1 3 19.5V15M15 21h4.5a1.5 1.5 0 0 0 1.5-1.5V15" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function Chevron({ direction = "left", className = "h-5 w-5", strokeWidth = 2 }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} className={className} aria-hidden="true">
      <path d={direction === "left" ? "m15 18-6-6 6-6" : "m9 6 6 6-6 6"} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export default function ProductGallery({ images = [], name = "Product", salePercent = 0 }) {
  const [selected, setSelected] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [zoomed, setZoomed] = useState(false);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const [isDesktop, setIsDesktop] = useState(false);
  const [isTablet, setIsTablet] = useState(false);
  const [previewsExpanded, setPreviewsExpanded] = useState(false);

  const previewLimit = isDesktop ? DESKTOP_PREVIEW_LIMIT : TABLET_PREVIEW_LIMIT;

  const dragState = useRef(null);
  const movedRef = useRef(false);
  const frameRef = useRef(null);

  const hasMultiple = images.length > 1;

  const resetZoom = useCallback(() => {
    setZoomed(false);
    setPan({ x: 0, y: 0 });
    setDragging(false);
    dragState.current = null;
    movedRef.current = false;
  }, []);

  useEffect(() => {
    setSelected(0);
    resetZoom();
  }, [images, resetZoom]);

  const goPrev = useCallback(() => {
    setSelected((index) => (index - 1 + images.length) % images.length);
    resetZoom();
  }, [images.length, resetZoom]);

  const goNext = useCallback(() => {
    setSelected((index) => (index + 1) % images.length);
    resetZoom();
  }, [images.length, resetZoom]);

  const openZoomed = useCallback(() => {
    resetZoom();
    setZoomed(true);
    setLightboxOpen(true);
  }, [resetZoom]);

  const closeLightbox = useCallback(() => {
    setLightboxOpen(false);
    resetZoom();
  }, [resetZoom]);

  useEffect(() => {
    const desktopQuery = window.matchMedia("(min-width: 1024px)");
    const tabletQuery = window.matchMedia("(min-width: 640px) and (max-width: 1023px)");
    const update = () => {
      setIsDesktop(desktopQuery.matches);
      setIsTablet(tabletQuery.matches);
    };
    update();
    desktopQuery.addEventListener("change", update);
    tabletQuery.addEventListener("change", update);
    return () => {
      desktopQuery.removeEventListener("change", update);
      tabletQuery.removeEventListener("change", update);
    };
  }, []);

  useEffect(() => {
    if ((isDesktop || isTablet) && selected >= previewLimit) setPreviewsExpanded(true);
  }, [isDesktop, isTablet, previewLimit, selected]);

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
      <div className="relative mx-auto flex aspect-square w-full max-w-[520px] items-center justify-center overflow-hidden rounded-3xl border border-slate-200 bg-slate-50 text-7xl">
        🧸
      </div>
    );
  }

  const active = images[selected] || images[0];

  // Tablet shows the first 3 previews and desktop the first 5; when there are
  // more, the last tile carries a "+N more" badge and clicking it reveals the
  // rest (scrollable in the same strip).
  const hasHiddenPreviews = (isDesktop || isTablet) && !previewsExpanded && images.length > previewLimit;
  const visiblePreviews = hasHiddenPreviews ? images.slice(0, previewLimit) : images;
  const hiddenPreviewCount = images.length - previewLimit;
  const isMoreTile = (index) => hasHiddenPreviews && index === previewLimit - 1;

  const toggleZoom = () => {
    if (zoomed) {
      resetZoom();
    } else {
      setPan({ x: 0, y: 0 });
      setZoomed(true);
    }
  };

  const handleImageClick = () => {
    if (movedRef.current) {
      movedRef.current = false;
      return;
    }
    toggleZoom();
  };

  const onPointerDown = (event) => {
    if (!zoomed) return;
    event.currentTarget.setPointerCapture?.(event.pointerId);
    dragState.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      originX: pan.x,
      originY: pan.y,
    };
    movedRef.current = false;
    setDragging(true);
  };

  const onPointerMove = (event) => {
    const drag = dragState.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    const dx = event.clientX - drag.startX;
    const dy = event.clientY - drag.startY;
    if (Math.abs(dx) + Math.abs(dy) > 3) movedRef.current = true;

    const frame = frameRef.current;
    const maxX = frame ? (frame.clientWidth * (ZOOM_SCALE - 1)) / 2 : 0;
    const maxY = frame ? (frame.clientHeight * (ZOOM_SCALE - 1)) / 2 : 0;
    setPan({
      x: Math.max(-maxX, Math.min(maxX, drag.originX + dx)),
      y: Math.max(-maxY, Math.min(maxY, drag.originY + dy)),
    });
  };

  const endDrag = (event) => {
    const drag = dragState.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    dragState.current = null;
    setDragging(false);
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex gap-2 sm:gap-3">
        {/* Main image — fills the frame edge to edge */}
        <div className="relative min-w-0 flex-1">
          <div
            role="button"
            tabIndex={0}
            onClick={openZoomed}
            onKeyDown={(event) => {
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                openZoomed();
              }
            }}
            aria-label="Zoom image"
            className="group relative block aspect-square w-full cursor-zoom-in overflow-hidden rounded-3xl border border-slate-200 bg-white max-sm:mx-auto max-sm:w-5/6"
          >
            <Image
              src={active.url}
              alt={active.alt || name}
              fill
              priority
              sizes="(max-width: 639px) 100vw, (max-width: 1023px) 46vw, 560px"
              className="object-cover transition duration-500 group-hover:scale-[1.02]"
            />

            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                openZoomed();
              }}
              aria-label="Zoom image"
              className="absolute right-3 top-3 z-10 grid h-10 w-10 place-items-center rounded-full bg-white/95 text-slate-700 shadow-md ring-1 ring-slate-200 transition hover:bg-toy-purple hover:text-white"
            >
              <ExpandIcon />
            </button>

            {salePercent > 0 && (
              <span className="absolute left-3 top-3 z-10 rounded-full bg-toy-purple px-3 py-1.5 text-[11px] font-black leading-none text-white shadow-md">
                -{salePercent}%
              </span>
            )}
          </div>
        </div>

        {/* Desktop/tablet previews — capped strip on the right, rest scrolls.
            Desktop shows 5; extra images collapse behind a "+N more" tile on the 5th. */}
        {hasMultiple && (
          <div className="hidden w-16 shrink-0 flex-col sm:flex md:w-20">
            <div className="flex min-h-0 flex-col gap-2 overflow-y-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:max-h-[212px] md:max-h-[260px] lg:gap-1.5 lg:max-h-[304px] xl:gap-2 xl:max-h-[432px]">
              {visiblePreviews.map((image, index) => (
                <button
                  key={`thumb-${image.url}-${index}`}
                  type="button"
                  onClick={() => {
                    if (isMoreTile(index)) {
                      setPreviewsExpanded(true);
                      return;
                    }
                    setSelected(index);
                    resetZoom();
                  }}
                  aria-label={isMoreTile(index) ? `Show ${hiddenPreviewCount} more images` : `View image ${index + 1}`}
                  aria-pressed={!isMoreTile(index) && index === selected}
                  className={`relative aspect-square w-full shrink-0 overflow-hidden rounded-xl border-2 bg-white transition lg:mx-auto lg:w-14 xl:w-full ${
                    !isMoreTile(index) && index === selected ? "border-toy-purple shadow-sm" : "border-slate-200 hover:border-slate-400"
                  }`}
                >
                  <Image src={image.url} alt={image.alt || `${name} image ${index + 1}`} fill sizes="80px" className="object-cover" />
                  {isMoreTile(index) && (
                    <span className="absolute inset-0 z-10 grid place-items-center bg-toy-purple/85 text-sm font-black text-white">
                      +{hiddenPreviewCount} more
                    </span>
                  )}
                </button>
              ))}
            </div>

            {/* Plain chevrons to the right of the image, at its bottom edge */}
            <div className="mt-auto flex items-center justify-center pt-2">
              <button
                type="button"
                onClick={goPrev}
                aria-label="Previous image"
                className="grid h-10 w-8 place-items-center text-slate-900 transition hover:text-toy-purple active:scale-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-toy-purple/50 md:w-10"
              >
                <Chevron direction="left" className="h-6 w-6 md:h-7 md:w-7" strokeWidth={2.75} />
              </button>
              <button
                type="button"
                onClick={goNext}
                aria-label="Next image"
                className="grid h-10 w-8 place-items-center text-slate-900 transition hover:text-toy-purple active:scale-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-toy-purple/50 md:w-10"
              >
                <Chevron direction="right" className="h-6 w-6 md:h-7 md:w-7" strokeWidth={2.75} />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Mobile: previews below the big image with the arrows on their right */}
      {hasMultiple && (
        <div className="flex items-center gap-2 sm:hidden">
          <div className="flex flex-1 gap-2 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {images.map((image, index) => (
              <button
                key={`mthumb-${image.url}-${index}`}
                type="button"
                onClick={() => {
                  setSelected(index);
                  resetZoom();
                }}
                aria-label={`View image ${index + 1}`}
                aria-pressed={index === selected}
                style={{ width: "calc((100% - 1.5rem) / 3.5)" }}
                className={`relative aspect-square shrink-0 overflow-hidden rounded-lg border-2 bg-white transition ${
                  index === selected ? "border-toy-purple" : "border-slate-200"
                }`}
              >
                <Image src={image.url} alt={image.alt || `${name} image ${index + 1}`} fill sizes="80px" className="object-cover" />
              </button>
            ))}
          </div>
          <div className="flex shrink-0 items-center">
            <button
              type="button"
              onClick={goPrev}
              aria-label="Previous image"
              className="grid h-10 w-8 place-items-center text-slate-900 transition hover:text-toy-purple active:scale-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-toy-purple/50"
            >
              <Chevron direction="left" className="h-6 w-6" strokeWidth={2.75} />
            </button>
            <button
              type="button"
              onClick={goNext}
              aria-label="Next image"
              className="grid h-10 w-8 place-items-center text-slate-900 transition hover:text-toy-purple active:scale-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-toy-purple/50"
            >
              <Chevron direction="right" className="h-6 w-6" strokeWidth={2.75} />
            </button>
          </div>
        </div>
      )}

      {lightboxOpen && (
        <div className="fixed inset-0 z-[100] bg-black/90" role="dialog" aria-modal="true" aria-label="Product image viewer">
          <div className="flex h-full flex-col">
            <div className="flex items-center justify-between gap-3 px-4 py-3 sm:px-6">
              <p className="truncate text-sm font-semibold text-white/85">
                {name}
                {hasMultiple ? (
                  <span className="ml-2 text-white/60">
                    {selected + 1} / {images.length}
                  </span>
                ) : null}
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={toggleZoom}
                  aria-label={zoomed ? "Zoom out" : "Zoom in"}
                  className="grid h-10 w-10 place-items-center rounded-full bg-white/10 text-white transition hover:bg-white/20"
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-5 w-5" aria-hidden="true">
                    {zoomed ? <path d="M5 12h14" strokeLinecap="round" /> : <path d="M12 5v14M5 12h14" strokeLinecap="round" />}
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
                  <Chevron direction="left" />
                </button>
              )}

              <div
                ref={frameRef}
                className={`relative flex h-full w-full max-w-5xl touch-none items-center justify-center overflow-hidden ${
                  zoomed ? (dragging ? "cursor-grabbing" : "cursor-grab") : "cursor-zoom-in"
                }`}
                onClick={handleImageClick}
                onPointerDown={onPointerDown}
                onPointerMove={onPointerMove}
                onPointerUp={endDrag}
                onPointerCancel={endDrag}
                role="button"
                tabIndex={0}
                aria-label={zoomed ? "Zoomed image, drag to pan" : "Zoom in image"}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    toggleZoom();
                  }
                }}
              >
                <div
                  className="relative h-full w-full"
                  style={
                    zoomed
                      ? { transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${ZOOM_SCALE})`, transition: dragging ? "none" : "transform 180ms ease-out" }
                      : { transform: "translate3d(0, 0, 0) scale(1)", transition: "transform 180ms ease-out" }
                  }
                >
                  <Image
                    src={active.url}
                    alt={active.alt || name}
                    fill
                    sizes="100vw"
                    className="pointer-events-none select-none object-contain"
                    priority
                    draggable={false}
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
                  <Chevron direction="right" />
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
                        resetZoom();
                      }}
                      aria-label={`View image ${index + 1}`}
                      className={`relative h-14 w-14 shrink-0 overflow-hidden rounded-lg border-2 bg-white/5 sm:h-16 sm:w-16 ${
                        index === selected ? "border-white" : "border-transparent opacity-70 hover:opacity-100"
                      }`}
                    >
                      <Image src={image.url} alt={image.alt || `${name} image ${index + 1}`} fill sizes="64px" className="object-cover" />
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
