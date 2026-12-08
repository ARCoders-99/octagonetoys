"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import ReviewCard from "./ReviewCard";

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

// Three cards visible on phones, four on tablets, five on desktop and six on
// very wide screens. The width formulas mirror the gap utilities below:
// base gap-2 (1rem total for 3 cards), sm gap-3, lg gap-4, xl gap-4.
const CARD_WIDTH =
  "w-[calc((100%_-_1rem)/3)] sm:w-[calc((100%_-_2.25rem)/4)] lg:w-[calc((100%_-_4rem)/5)] xl:w-[calc((100%_-_5rem)/6)]";

const arrowClass =
  "grid h-9 w-9 shrink-0 place-items-center rounded-full border border-slate-200 bg-white text-slate-700 shadow-sm transition hover:bg-toy-purple hover:text-white disabled:cursor-not-allowed disabled:opacity-30 sm:h-10 sm:w-10";

export default function ReviewsCarousel({ reviews = [], children }) {
  const trackRef = useRef(null);
  const restoreTimer = useRef(null);
  const restoreSnap = useRef(null);
  const [edges, setEdges] = useState({ start: true, end: false });

  const measure = useCallback(() => {
    const track = trackRef.current;
    const card = track?.querySelector("[data-review-card]");
    if (!track || !card) return null;
    const gap = parseFloat(getComputedStyle(card.parentElement).columnGap || "0") || 8;
    return { track, step: card.getBoundingClientRect().width + gap };
  }, []);

  const syncArrows = useCallback(() => {
    const track = trackRef.current;
    if (!track) return;
    const max = track.scrollWidth - track.clientWidth;
    setEdges({
      start: track.scrollLeft <= 2,
      end: track.scrollLeft >= max - 2,
    });
  }, []);

  useEffect(() => {
    const track = trackRef.current;
    syncArrows();
    window.addEventListener("resize", syncArrows);
    return () => {
      window.removeEventListener("resize", syncArrows);
      clearTimeout(restoreTimer.current);
      if (track && restoreSnap.current) {
        track.removeEventListener("scrollend", restoreSnap.current);
        restoreSnap.current = null;
      }
    };
  }, [syncArrows]);

  const scrollByCard = (direction) => {
    const measured = measure();
    if (!measured) return;
    const { track, step } = measured;

    // Chrome cancels smooth programmatic scrolling inside a mandatory snap
    // container. Disable snapping for the duration of the animation and
    // restore it once the scroll settles so manual swiping still snaps.
    clearTimeout(restoreTimer.current);
    if (restoreSnap.current) {
      // Cancel an in-flight restore from a rapid second click so its stale
      // closure cannot leave snapping disabled.
      track.removeEventListener("scrollend", restoreSnap.current);
      restoreSnap.current = null;
    }
    track.style.scrollSnapType = "none";

    const restore = () => {
      clearTimeout(restoreTimer.current);
      track.removeEventListener("scrollend", restore);
      track.style.scrollSnapType = "";
      restoreSnap.current = null;
      syncArrows();
    };

    restoreSnap.current = restore;
    track.addEventListener("scrollend", restore);
    restoreTimer.current = setTimeout(restore, 800);
    track.scrollBy({ left: step * direction, behavior: "smooth" });
  };

  return (
    <div className="mt-6 sm:mt-8">
      <div
        ref={trackRef}
        onScroll={syncArrows}
        className="overflow-x-auto snap-x snap-mandatory [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        <div className="flex gap-2 sm:gap-3 lg:gap-4">
          {reviews.map((review) => (
            <div key={review._id} data-review-card className={`${CARD_WIDTH} shrink-0 snap-start`}>
              <ReviewCard review={review} />
            </div>
          ))}
        </div>
      </div>

      <div className="mt-6 flex items-center justify-center gap-3 sm:mt-8 sm:gap-4">
        <button
          type="button"
          onClick={() => scrollByCard(-1)}
          disabled={edges.start}
          aria-label="Show previous reviews"
          className={arrowClass}
        >
          <Chevron direction="left" />
        </button>
        {children}
        <button
          type="button"
          onClick={() => scrollByCard(1)}
          disabled={edges.end}
          aria-label="Show more reviews"
          className={arrowClass}
        >
          <Chevron direction="right" />
        </button>
      </div>
    </div>
  );
}
