"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import ProductCard from "./ProductCard";

// Two and a half cards visible on phones/tablets so the next card peeks in,
// four on desktop.
function visibleCountForWidth(width) {
  return width >= 1024 ? 4 : 2.5;
}

export default function NewArrivalsCarousel({ products = [] }) {
  const trackRef = useRef(null);
  const restoreTimer = useRef(null);
  const restoreSnap = useRef(null);
  const [visible, setVisible] = useState(2.5);
  const [index, setIndex] = useState(0);

  // Each swipe advances exactly one product. The final usable position keeps
  // the last full cards on screen (a 2.5-card viewport needs three card starts
  // to reach the final pair, so round up the visible count here).
  const maxIndex = Math.max(0, products.length - Math.ceil(visible));
  const totalDots = maxIndex + 1;

  // Measure the distance between the starts of two consecutive cards. Reading
  // the actual card geometry is exact even when the browser rounds fractional
  // pixel widths (which made the old gap-based math drift between breakpoints).
  const measure = useCallback(() => {
    const track = trackRef.current;
    if (!track) return null;
    const cards = track.querySelectorAll("[data-product-card]");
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
    const measured = measure();
    if (!measured) return;
    const next = Math.round(measured.track.scrollLeft / measured.step);
    setIndex(Math.min(maxIndex, Math.max(0, next)));
  }, [measure, maxIndex]);

  useEffect(() => {
    const updateVisible = () => setVisible(visibleCountForWidth(window.innerWidth));
    updateVisible();
    window.addEventListener("resize", updateVisible);
    return () => window.removeEventListener("resize", updateVisible);
  }, []);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return undefined;

    // `scrollend` fires after a native swipe finishes snapping, and also after
    // a programmatic smooth scroll settles. Re-syncing here keeps the active
    // dot correct even when `scroll` events are throttled or coalesced.
    const handleScrollEnd = () => syncIndex();
    const handleResize = () => {
      // A breakpoint change can shrink the scrollable width; clamp first so the
      // dot cannot point past the new last position.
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

  const goToDot = (dot) => {
    const measured = measure();
    if (!measured) return;
    const { track, step, maxScroll } = measured;
    // The last dot aligns the final card to the end of the viewport so the
    // last product is shown completely; earlier dots align card starts.
    const target = dot === maxIndex ? maxScroll : Math.max(0, Math.min(maxScroll, step * dot));

    // Give instant feedback, then let syncIndex correct it once settled.
    setIndex(Math.min(maxIndex, Math.max(0, dot)));

    // Chrome cancels a smooth programmatic scroll inside a mandatory snap
    // container and snaps back to the current card. Disable snapping while the
    // dot animation runs, then restore it so swiping still snaps.
    clearTimeout(restoreTimer.current);
    if (restoreSnap.current) {
      // A second dot click interrupted the first animation. Cancel its cleanup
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

  return (
    <div className="mt-8">
      <div
        ref={trackRef}
        onScroll={syncIndex}
        className="overflow-x-auto snap-x snap-mandatory [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        <div className="flex gap-3 lg:gap-5">
          {products.map((product, cardIndex) => (
            <div
              key={product._id}
              data-product-card
              className={`w-[calc(40%_-_0.45rem)] shrink-0 lg:w-[calc((100%_-_3.75rem)/4)] ${
                cardIndex === products.length - 1 ? "snap-end" : "snap-start"
              }`}
            >
              <ProductCard product={product} />
            </div>
          ))}
        </div>
      </div>

      {totalDots > 1 && (
        <div className="mt-5 flex items-center justify-center gap-2 sm:mt-6">
          {Array.from({ length: totalDots }).map((_, dot) => (
            <button
              key={dot}
              type="button"
              onClick={() => goToDot(dot)}
              aria-label={`Go to new arrivals position ${dot + 1}`}
              aria-current={index === dot ? "true" : undefined}
              className={`h-2.5 rounded-full transition-all duration-300 ${
                index === dot ? "w-8 bg-toy-orange" : "w-2.5 bg-slate-300 hover:bg-toy-orange/60"
              }`}
            />
          ))}
        </div>
      )}
    </div>
  );
}
