"use client";

import { useEffect, useState } from "react";

const MIN = 80;
const MAX = 2000;

// Stable per-product starting point so the number does not jump around between
// server render, hydration and reloads. Seeded from the slug.
function startCount(seed) {
  const text = String(seed || "octagonetoys");
  let hash = 0;
  for (let i = 0; i < text.length; i += 1) {
    hash = (hash * 31 + text.charCodeAt(i)) % 400;
  }
  return MIN + hash;
}

function TrendingUpIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-4 w-4 shrink-0 text-emerald-600"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M3 17l5.5-5.5 4 4L21 7" />
      <path d="M15 7h6v6" />
    </svg>
  );
}

/**
 * Social-proof line under the buy box: "N+ People viewed this in the last 7
 * days". The count starts from a per-product value (80+) and ticks up every
 * four seconds until it reaches 2,000+.
 */
export default function ProductViewers({ seed }) {
  const [count, setCount] = useState(() => startCount(seed));

  useEffect(() => {
    const timer = setInterval(() => {
      setCount((value) => Math.min(MAX, value + 1 + Math.floor(Math.random() * 8)));
    }, 6000);
    return () => clearInterval(timer);
  }, []);

  return (
    <p className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[13px] leading-snug text-slate-600 sm:text-sm">
      <span className="inline-flex items-center gap-1.5">
        <TrendingUpIcon />
        <span className="font-bold text-red-600">{count.toLocaleString("en-US")}+</span>
      </span>
      <span>{" "}People viewed this in the last 7 days</span>
    </p>
  );
}
