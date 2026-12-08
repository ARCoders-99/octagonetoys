"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";

function Chevron({ direction = "right" }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={`h-4 w-4 ${direction === "left" ? "rotate-180" : ""}`}
    >
      <path d="m9 18 6-6-6-6" />
    </svg>
  );
}

const arrowClass =
  "grid h-9 w-9 shrink-0 place-items-center rounded-full border border-slate-200 bg-white text-slate-700 shadow-sm transition hover:bg-toy-orange hover:text-white disabled:cursor-not-allowed disabled:opacity-30 sm:h-10 sm:w-10";

// At most twelve collections are surfaced on the home page. Phones show them
// as a static two-per-row grid, tablets get the swipeable carousel and desktop
// turns the row into a static three-column grid (dots and arrows hidden there).
const MAX_COLLECTIONS = 12;

function visibleCountForWidth(width) {
  if (width >= 1024) return 0;
  return width >= 640 ? 2 : 1;
}

export default function CollectionsCarousel({ collections = [] }) {
  const trackRef = useRef(null);
  const restoreTimer = useRef(null);
  const restoreSnap = useRef(null);
  const [visible, setVisible] = useState(1);
  const [index, setIndex] = useState(0);
  const [edges, setEdges] = useState({ start: true, end: false });

  const items = collections.slice(0, MAX_COLLECTIONS);
  const maxIndex = Math.max(0, items.length - visible);
  const totalDots = visible > 0 ? maxIndex + 1 : 0;

  // Measure the distance between the starts of two consecutive cards so the
  // dot math stays exact at every breakpoint, regardless of fractional widths.
  const measure = useCallback(() => {
    const track = trackRef.current;
    if (!track) return null;
    const cards = track.querySelectorAll("[data-collection-card]");
    const first = cards[0];
    if (!first) return null;
    const firstRect = first.getBoundingClientRect();
    const secondRect = cards[1]?.getBoundingClientRect();
    const step = secondRect ? secondRect.left - firstRect.left : firstRect.width;
    if (!step) return null;
    return {
      track,
      step,
      maxScroll: Math.max(0, track.scrollWidth - track.clientWidth),
    };
  }, []);

  const syncIndex = useCallback(() => {
    if (visible === 0) return;
    const measured = measure();
    if (!measured) return;
    const { track, maxScroll } = measured;
    const next = Math.round(track.scrollLeft / measured.step);
    setIndex(Math.min(maxIndex, Math.max(0, next)));
    setEdges({
      start: track.scrollLeft <= 2,
      end: track.scrollLeft >= maxScroll - 2,
    });
  }, [measure, maxIndex, visible]);

  useEffect(() => {
    const updateVisible = () => setVisible(visibleCountForWidth(window.innerWidth));
    updateVisible();
    window.addEventListener("resize", updateVisible);
    return () => window.removeEventListener("resize", updateVisible);
  }, []);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return undefined;

    const handleScrollEnd = () => syncIndex();
    const handleResize = () => {
      const maxScroll = track.scrollWidth - track.clientWidth;
      if (track.scrollLeft > maxScroll) track.scrollLeft = Math.max(0, maxScroll);
      syncIndex();
    };

    track.addEventListener("scrollend", handleScrollEnd);
    window.addEventListener("resize", handleResize);
    syncIndex();

    return () => {
      track.removeEventListener("scrollend", handleScrollEnd);
      window.removeEventListener("resize", handleResize);
      clearTimeout(restoreTimer.current);
      if (restoreSnap.current) {
        track.removeEventListener("scrollend", restoreSnap.current);
        restoreSnap.current = null;
      }
    };
  }, [syncIndex]);

  // Chrome cancels a smooth programmatic scroll inside a mandatory snap
  // container and snaps back to the current card. Disable snapping for the
  // duration of the animation and restore it once the scroll settles so
  // manual swiping still snaps.
  const animateTo = (target) => {
    const track = trackRef.current;
    if (!track) return;

    clearTimeout(restoreTimer.current);
    if (restoreSnap.current) {
      // A second action interrupted the first animation. Cancel its cleanup
      // so its stale closure cannot leave snapping disabled.
      track.removeEventListener("scrollend", restoreSnap.current);
      restoreSnap.current = null;
    }
    track.style.scrollSnapType = "none";

    let settled = false;
    const restore = () => {
      if (settled) return;
      settled = true;
      clearTimeout(restoreTimer.current);
      track.removeEventListener("scrollend", restore);
      track.style.scrollSnapType = "";
      restoreSnap.current = null;
      syncIndex();
    };

    restoreSnap.current = restore;
    track.addEventListener("scrollend", restore);
    restoreTimer.current = setTimeout(restore, 700);
    track.scrollTo({ left: target, behavior: "smooth" });
  };

  const goToDot = (dot) => {
    const measured = measure();
    if (!measured) return;
    const { step, maxScroll } = measured;
    const target = Math.max(0, Math.min(maxScroll, step * dot));

    setIndex(Math.min(maxIndex, Math.max(0, dot)));
    animateTo(target);
  };

  const scrollByStep = (direction) => {
    const measured = measure();
    if (!measured) return;
    const { track, step, maxScroll } = measured;
    const target = Math.max(0, Math.min(maxScroll, track.scrollLeft + step * direction));

    // Give instant feedback, then let syncIndex correct it once settled.
    setIndex((previous) => Math.min(maxIndex, Math.max(0, previous + direction)));
    animateTo(target);
  };

  return (
    <div className="mt-8">
      <div
        ref={trackRef}
        onScroll={syncIndex}
        className="no-scrollbar grid grid-cols-2 gap-3 sm:flex sm:snap-x sm:snap-mandatory sm:gap-4 sm:overflow-x-auto sm:pb-3 lg:grid lg:grid-cols-3 lg:overflow-visible lg:pb-0"
      >
        {items.map((collection) => (
          <Link
            key={collection._id}
            href={`/collections/${collection.slug}`}
            data-collection-card
            className="group relative block aspect-[4/3] overflow-hidden rounded-2xl bg-slate-100 sm:w-[calc((100%_-_1rem)/2)] sm:shrink-0 sm:snap-start sm:rounded-3xl lg:w-auto lg:shrink"
          >
            {collection.image ? (
              <Image
                src={collection.image}
                alt={collection.name}
                fill
                sizes="(max-width: 640px) 50vw, 520px"
                className="object-cover transition duration-500 group-hover:scale-105"
              />
            ) : (
              <div className="absolute inset-0 bg-[#ede9fe]" />
            )}
            <div className="absolute inset-0 bg-slate-950/55" />

            <div className="absolute inset-x-0 bottom-0 flex flex-col items-start gap-2 p-3 sm:gap-3 sm:p-6">
              <div>
                <p className="text-[8px] font-black uppercase tracking-[0.14em] text-toy-yellow sm:text-[10px] sm:tracking-[0.2em]">
                  {collection.productCount} {collection.productCount === 1 ? "toy" : "toys"}
                </p>
                <h3 className="mt-0.5 text-[13px] font-black uppercase leading-tight tracking-tight text-white sm:mt-1 sm:text-2xl font-sans">
                  {collection.name}
                </h3>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[8px] font-black uppercase tracking-[0.08em] text-amber-600 transition group-hover:bg-toy-orange group-hover:text-white sm:gap-2 sm:px-5 sm:py-2.5 sm:text-[10px] sm:tracking-[0.12em]">
                Shop now
                <span aria-hidden="true">→</span>
              </span>
            </div>
          </Link>
        ))}
      </div>

      {totalDots > 1 && (
        <div className="mt-5 hidden items-center justify-center gap-3 sm:mt-6 sm:flex lg:hidden">
          <button
            type="button"
            onClick={() => scrollByStep(-1)}
            disabled={edges.start}
            aria-label="Show previous collections"
            className={arrowClass}
          >
            <Chevron direction="left" />
          </button>

          <div className="flex items-center justify-center gap-2">
            {Array.from({ length: totalDots }).map((_, dot) => (
              <button
                key={dot}
                type="button"
                onClick={() => goToDot(dot)}
                aria-label={`Go to collection position ${dot + 1}`}
                aria-current={index === dot ? "true" : undefined}
                className={`h-2.5 rounded-full transition-all duration-300 ${
                  index === dot ? "w-8 bg-toy-orange" : "w-2.5 bg-slate-300 hover:bg-toy-orange/60"
                }`}
              />
            ))}
          </div>

          <button
            type="button"
            onClick={() => scrollByStep(1)}
            disabled={edges.end}
            aria-label="Show more collections"
            className={arrowClass}
          >
            <Chevron direction="right" />
          </button>
        </div>
      )}
    </div>
  );
}
