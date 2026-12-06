"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";

// Category cards. Add an `image` URL to any entry and it replaces the emoji.
const CATEGORIES = [
  { label: "Toy Guns", query: "toy gun", emoji: "🔫", tint: "#FFF7ED" },
  { label: "Potty Chairs", query: "potty chair", emoji: "🪑", tint: "#F5F3FF" },
  { label: "Shopping Carts", query: "shopping cart", emoji: "🛒", tint: "#FFFBEB" },
  { label: "Basketball", query: "basketball", emoji: "🏀", tint: "#FFF7ED" },
  { label: "Rockers", query: "rocker", emoji: "🐎", tint: "#F5F3FF" },
  { label: "Rocking Chairs", query: "rocking chair", emoji: "🪑", tint: "#FFFBEB" },
  { label: "Bather", query: "bather", emoji: "🛁", tint: "#F0F9FF" },
  { label: "Learning Boards", query: "learning board", emoji: "📒", tint: "#F5F3FF" },
  { label: "Teddy Bears", query: "teddy bear", emoji: "🧸", tint: "#FFF7ED" },
  { label: "RC Cars", query: "rc car", emoji: "🚗", tint: "#F5F3FF" },
  { label: "Puzzles", query: "puzzle", emoji: "🧩", tint: "#FFFBEB" },
  { label: "Building Blocks", query: "building block", emoji: "🧱", tint: "#FFF7ED" },
  { label: "Space Toys", query: "space toy", emoji: "🚀", tint: "#F5F3FF" },
  { label: "Arts & Crafts", query: "arts crafts", emoji: "🎨", tint: "#FFFBEB" },
  { label: "Science Kits", query: "science kit", emoji: "🔬", tint: "#F0F9FF" },
  { label: "Dollhouses", query: "dollhouse", emoji: "🏠", tint: "#FFF7ED" },
  { label: "Board Games", query: "board game", emoji: "🎲", tint: "#F5F3FF" },
  { label: "Outdoor Play", query: "outdoor play", emoji: "🪁", tint: "#FFFBEB" },
  { label: "Robots", query: "robot", emoji: "🤖", tint: "#F0F9FF" },
  { label: "Baby Toys", query: "baby toy", emoji: "👶", tint: "#FFF7ED" },
];

const PER_PAGE = { sm: 2, md: 4, lg: 8 };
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

export default function CategoryCarousel() {
  const trackRef = useRef(null);
  const [atStart, setAtStart] = useState(true);
  const [atEnd, setAtEnd] = useState(false);
  const [perPage, setPerPage] = useState(PER_PAGE.lg);
  const [currentPage, setCurrentPage] = useState(0);

  const totalPages = Math.ceil(CATEGORIES.length / perPage);

  const updatePerPage = useCallback(() => {
    const w = window.innerWidth;
    if (w >= BREAKPOINTS.lg) setPerPage(PER_PAGE.lg);
    else if (w >= BREAKPOINTS.md) setPerPage(PER_PAGE.md);
    else setPerPage(PER_PAGE.sm);
  }, []);

  const syncEdges = useCallback(() => {
    const track = trackRef.current;
    if (!track) return;
    const maxScroll = Math.max(track.scrollWidth - track.clientWidth, 1);
    setAtStart(track.scrollLeft <= 2);
    setAtEnd(track.scrollLeft >= maxScroll - 2);
    const firstCard = track.querySelector("a");
    const gap = parseFloat(getComputedStyle(track).columnGap || "0") || 16;
    const cardWidth = (firstCard?.getBoundingClientRect().width || 190) + gap;
    const pages = Math.max(1, Math.ceil(CATEGORIES.length / perPage));
    const page = Math.min(pages - 1, Math.max(0, Math.round(track.scrollLeft / (cardWidth * perPage))));
    setCurrentPage(page);
  }, [perPage]);

  useEffect(() => {
    updatePerPage();
  }, [updatePerPage]);

  useEffect(() => {
    syncEdges();
    const track = trackRef.current;
    if (!track) return undefined;
    const handleResize = () => {
      updatePerPage();
      syncEdges();
    };
    track.addEventListener("scroll", syncEdges, { passive: true });
    window.addEventListener("resize", handleResize);
    return () => {
      track.removeEventListener("scroll", syncEdges);
      window.removeEventListener("resize", handleResize);
    };
  }, [syncEdges, updatePerPage]);

  const scrollByPage = useCallback(
    (direction) => {
      const track = trackRef.current;
      if (!track) return;
      const firstCard = track.querySelector("a");
      if (!firstCard) return;
      const gap = parseFloat(getComputedStyle(track).columnGap || "0") || 16;
      const cardWidth = firstCard.getBoundingClientRect().width + gap;
      const distance = Math.round(cardWidth * perPage);
      track.scrollBy({ left: direction === "right" ? distance : -distance, behavior: "smooth" });
    },
    [perPage]
  );

  const goToPage = useCallback(
    (page) => {
      const track = trackRef.current;
      if (!track) return;
      const firstCard = track.querySelector("a");
      if (!firstCard) return;
      const gap = parseFloat(getComputedStyle(track).columnGap || "0") || 16;
      const cardWidth = firstCard.getBoundingClientRect().width + gap;
      track.scrollTo({ left: cardWidth * perPage * page, behavior: "smooth" });
    },
    [perPage]
  );

  return (
    <section className="bg-white pb-8 pt-8 sm:pb-10 sm:pt-10 lg:pb-12 lg:pt-12">
      <div className="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-8">
        <div className="mb-10 text-center sm:mb-14">
          <span className="inline-flex items-center gap-2 rounded-full border border-[#ffd0e2] bg-[#ffe4ef] px-4 py-1.5 text-[10px] font-black uppercase tracking-[0.2em] text-[#ff3f7f]">
            Shop by category
          </span>
          <h2 className="mt-5 text-[38px] font-extrabold leading-[1.1] tracking-tight text-[#1b1b3a]">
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
            className="absolute left-0 top-1/2 z-20 hidden h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-toy-orange text-white shadow-lg transition hover:bg-amber-600 disabled:cursor-not-allowed disabled:opacity-40 sm:grid sm:h-12 sm:w-12"
          >
            <IconArrow direction="left" className="h-5 w-5" />
          </button>

          <div
            ref={trackRef}
            className="overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            style={{ scrollBehavior: "smooth" }}
          >
            <div className="flex gap-4 sm:gap-5 lg:gap-6">
              {CATEGORIES.map((category) => (
                <Link
                  key={category.label}
                  href={`/shop?q=${encodeURIComponent(category.query)}`}
                  className="category-card group flex shrink-0 flex-col"
                >
                  <div
                    className="flex aspect-square w-full items-center justify-center overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition duration-200 group-hover:-translate-y-1 group-hover:border-purple-200 group-hover:shadow-md"
                    style={{ backgroundColor: category.tint || "#F8FAFC" }}
                  >
                    {category.image ? (
                      <div className="relative h-full w-full p-4">
                        <Image
                          src={category.image}
                          alt={category.label}
                          fill
                          sizes="(max-width: 640px) 150px, (max-width: 1024px) 168px, 180px"
                          className="object-contain p-4"
                        />
                      </div>
                    ) : (
                      <span
                        className="text-[52px] leading-none sm:text-[58px]"
                        aria-hidden="true"
                      >
                        {category.emoji}
                      </span>
                    )}
                  </div>
                  <p className="mt-3 px-1 text-center text-[14px] font-bold leading-snug text-slate-800 transition-colors group-hover:text-toy-purple sm:text-[15px]">
                    {category.label}
                  </p>
                </Link>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={() => scrollByPage("right")}
            disabled={atEnd}
            aria-label="Next categories"
            className="absolute right-0 top-1/2 z-20 hidden h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-toy-orange text-white shadow-lg transition hover:bg-amber-600 disabled:cursor-not-allowed disabled:opacity-40 sm:grid sm:h-12 sm:w-12"
          >
            <IconArrow direction="right" className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-8 flex items-center justify-center gap-3 sm:hidden">
          <button
            type="button"
            onClick={() => scrollByPage("left")}
            disabled={atStart}
            aria-label="Previous categories"
            className="grid h-10 w-10 place-items-center rounded-full bg-toy-orange text-white shadow transition hover:bg-amber-600 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <IconArrow direction="left" className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => scrollByPage("right")}
            disabled={atEnd}
            aria-label="Next categories"
            className="grid h-10 w-10 place-items-center rounded-full bg-toy-orange text-white shadow transition hover:bg-amber-600 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <IconArrow direction="right" className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-6 flex items-center justify-center gap-2">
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
      </div>
    </section>
  );
}
