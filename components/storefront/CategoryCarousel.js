"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

// Fallback cards used only when the admin has not created any categories yet.
const FALLBACK_CATEGORIES = [
  { label: "Toy Guns", query: "toy gun", emoji: "🔫" },
  { label: "Potty Chairs", query: "potty chair", emoji: "🪑" },
  { label: "Shopping Carts", query: "shopping cart", emoji: "🛒" },
  { label: "Basketball", query: "basketball", emoji: "🏀" },
  { label: "Rockers", query: "rocker", emoji: "🐎" },
  { label: "Rocking Chairs", query: "rocking chair", emoji: "🪑" },
  { label: "Bather", query: "bather", emoji: "🛁" },
  { label: "Learning Boards", query: "learning board", emoji: "📒" },
  { label: "Teddy Bears", query: "teddy bear", emoji: "🧸" },
  { label: "RC Cars", query: "rc car", emoji: "🚗" },
  { label: "Puzzles", query: "puzzle", emoji: "🧩" },
  { label: "Building Blocks", query: "building block", emoji: "🧱" },
  { label: "Space Toys", query: "space toy", emoji: "🚀" },
  { label: "Arts & Crafts", query: "arts crafts", emoji: "🎨" },
  { label: "Science Kits", query: "science kit", emoji: "🔬" },
  { label: "Dollhouses", query: "dollhouse", emoji: "🏠" },
  { label: "Board Games", query: "board game", emoji: "🎲" },
  { label: "Outdoor Play", query: "outdoor play", emoji: "🪁" },
  { label: "Robots", query: "robot", emoji: "🤖" },
  { label: "Baby Toys", query: "baby toy", emoji: "👶" },
];

const PER_PAGE = { sm: 5, md: 4, lg: 8 };
const BREAKPOINTS = { sm: 640, md: 768, lg: 1024 };

function IconArrow({ direction = "right", className = "h-5 w-5" }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      className={className}
      aria-hidden="true"
    >
      {direction === "right" ? (
        <path d="M5 12h14m-6-6 6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
      ) : (
        <path d="M19 12H5m6 6-6-6 6-6" strokeLinecap="round" strokeLinejoin="round" />
      )}
    </svg>
  );
}

function buildItems(categories) {
  if (Array.isArray(categories) && categories.length) {
    return categories.map((category) => {
      const customImage = category.image || "";
      const fallbackImage = category.fallbackImage || category.collection?.image || "";
      return {
        id: category._id,
        name: category.name,
        image: customImage,
        fallbackImage,
        cropped: !customImage && Boolean(fallbackImage),
        href:
          category.href ||
          (category.collection
            ? `/collections/${category.collection.slug}`
            : `/shop?q=${encodeURIComponent(category.name)}`),
        emoji: "",
      };
    });
  }

  return FALLBACK_CATEGORIES.map((category) => ({
    id: category.label,
    name: category.label,
    image: "",
    fallbackImage: "",
    cropped: false,
    href: `/shop?q=${encodeURIComponent(category.query)}`,
    emoji: category.emoji,
  }));
}

export default function CategoryCarousel({ categories = [] }) {
  const trackRef = useRef(null);
  const [atStart, setAtStart] = useState(true);
  const [atEnd, setAtEnd] = useState(false);
  const [perPage, setPerPage] = useState(PER_PAGE.lg);
  const [currentPage, setCurrentPage] = useState(0);

  const items = useMemo(() => buildItems(categories), [categories]);
  const totalPages = Math.ceil(items.length / perPage);

  const updatePerPage = useCallback(() => {
    const w = window.innerWidth;
    if (w >= BREAKPOINTS.lg) setPerPage(PER_PAGE.lg);
    else if (w >= BREAKPOINTS.md) setPerPage(PER_PAGE.md);
    else setPerPage(PER_PAGE.sm);
  }, []);

  // Distance between the starts of two consecutive cards. Measuring the real
  // geometry is exact at every breakpoint — the old code read `columnGap` from
  // the scroll container (always "normal") and silently fell back to 16px,
  // which made the page math wrong on tablet (20px gap) and desktop (24px).
  const measureStep = useCallback(() => {
    const track = trackRef.current;
    const cards = track?.querySelectorAll("a");
    const first = cards?.[0];
    if (!track || !first) return null;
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

  const syncState = useCallback(() => {
    const measured = measureStep();
    if (!measured) return;
    const { track, step, maxScroll } = measured;

    // Where each dot actually lands. The final targets are clamped to the real
    // scroll limit so the last dot can always be reached (e.g. a partly filled
    // last page). Active dot = the target closest to the current scroll offset,
    // which also makes a mid-page swipe pick the correct neighbour.
    const pages = Math.max(1, Math.ceil(items.length / perPage));
    const pageStep = step * perPage;
    const targets = Array.from({ length: pages }, (_, page) =>
      Math.min(maxScroll, pageStep * page)
    );

    let nearest = 0;
    let best = Infinity;
    targets.forEach((target, page) => {
      const distance = Math.abs(track.scrollLeft - target);
      if (distance < best) {
        best = distance;
        nearest = page;
      }
    });

    setCurrentPage(nearest);
    setAtStart(track.scrollLeft <= 2);
    setAtEnd(track.scrollLeft >= maxScroll - 2);
  }, [items.length, measureStep, perPage]);

  useEffect(() => {
    updatePerPage();
  }, [updatePerPage]);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return undefined;
    const handleResize = () => {
      updatePerPage();
      syncState();
    };
    track.addEventListener("scroll", syncState, { passive: true });
    track.addEventListener("scrollend", syncState);
    window.addEventListener("resize", handleResize);
    syncState();
    return () => {
      track.removeEventListener("scroll", syncState);
      track.removeEventListener("scrollend", syncState);
      window.removeEventListener("resize", handleResize);
    };
  }, [syncState, updatePerPage]);

  const scrollByPage = useCallback(
    (direction) => {
      const measured = measureStep();
      if (!measured) return;
      const { track, step, maxScroll } = measured;
      const pageStep = step * perPage;
      const target = Math.max(
        0,
        Math.min(maxScroll, track.scrollLeft + (direction === "right" ? pageStep : -pageStep))
      );
      track.scrollTo({ left: target, behavior: "smooth" });
    },
    [measureStep, perPage]
  );

  const goToPage = useCallback(
    (page) => {
      const measured = measureStep();
      if (!measured) return;
      const { track, step, maxScroll } = measured;
      const target = Math.max(0, Math.min(maxScroll, step * perPage * page));
      track.scrollTo({ left: target, behavior: "smooth" });
    },
    [measureStep, perPage]
  );

  return (
    <section className="bg-white pb-4 pt-4 sm:pb-8 sm:pt-8 lg:pb-10 lg:pt-10">
      <div className="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-8">
        <div className="mb-6 text-center sm:mb-14 lg:mb-9">
          <div className="mb-[7px] sm:mb-0">
            <span className="inline-flex items-center gap-2 rounded-full border border-[#ffd0e2] bg-[#ffe4ef] px-3 py-1.5 text-[9px] font-black uppercase tracking-[0.2em] text-[#ff3f7f]">
              Shop by category
            </span>
          </div>
          <h2 className="mt-0 text-[22px] font-extrabold leading-[1.1] tracking-tight text-[#1b1b3a] sm:mt-5 sm:text-[38px]">
            Explore Your Favourite{" "}
            <span className="text-[#ff3f7f]">Category</span>
          </h2>
        </div>

        <div className="relative px-0 sm:px-14">
          <button
            type="button"
            onClick={() => scrollByPage("left")}
            disabled={atStart}
            aria-label="Previous categories"
            className="absolute left-0 top-1/2 z-20 hidden h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-toy-orange text-white shadow-lg transition hover:bg-toy-orange-deep disabled:cursor-not-allowed disabled:opacity-40 sm:grid sm:h-12 sm:w-12"
          >
            <IconArrow direction="left" className="h-5 w-5" />
          </button>

          <div
            ref={trackRef}
            className="overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            <div className="flex gap-4 sm:gap-5 lg:gap-6">
              {items.map((item) => {
                const displayImage = item.image || item.fallbackImage;
                return (
                  <Link
                    key={item.id}
                    href={item.href}
                    className="category-card group flex shrink-0 flex-col"
                  >
                    <div
                      className={`relative h-[72px] w-full transition duration-200 group-hover:-translate-y-1 sm:h-32 lg:h-[150px] ${
                        item.cropped ? "overflow-hidden rounded-xl bg-slate-50 sm:rounded-2xl" : ""
                      }`}
                    >
                      {displayImage ? (
                        <Image
                          src={displayImage}
                          alt={item.name}
                          fill
                          sizes="(max-width: 640px) 18vw, (max-width: 1024px) 22vw, 160px"
                          className={
                            item.cropped
                              ? "object-cover"
                              : "object-contain object-bottom p-0.5"
                          }
                        />
                      ) : (
                        <span
                          className="grid h-full place-items-center text-[34px] leading-none sm:text-[58px]"
                          aria-hidden="true"
                        >
                          {item.emoji || "🧸"}
                        </span>
                      )}
                    </div>
                    <p className="mt-1.5 px-0.5 text-center text-[9px] font-extrabold uppercase leading-[1.15] tracking-[0.01em] text-[#1b1b3a] transition-colors group-hover:text-toy-purple sm:mt-2.5 sm:text-sm sm:tracking-[0.02em]">
                      {item.name}
                    </p>
                  </Link>
                );
              })}
            </div>
          </div>

          <button
            type="button"
            onClick={() => scrollByPage("right")}
            disabled={atEnd}
            aria-label="Next categories"
            className="absolute right-0 top-1/2 z-20 hidden h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-toy-orange text-white shadow-lg transition hover:bg-toy-orange-deep disabled:cursor-not-allowed disabled:opacity-40 sm:grid sm:h-12 sm:w-12"
          >
            <IconArrow direction="right" className="h-5 w-5" />
          </button>
        </div>

        {totalPages > 1 && (
          <div className="mt-5 flex items-center justify-center gap-2 sm:mt-6">
            {Array.from({ length: totalPages }).map((_, page) => (
              <button
                key={page}
                type="button"
                onClick={() => goToPage(page)}
                aria-label={`Go to category page ${page + 1}`}
                aria-current={currentPage === page ? "true" : undefined}
                className={`h-2.5 rounded-full transition-all duration-300 ${
                  currentPage === page
                    ? "w-8 bg-toy-orange"
                    : "w-2.5 bg-slate-300 hover:bg-toy-orange/60"
                }`}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
