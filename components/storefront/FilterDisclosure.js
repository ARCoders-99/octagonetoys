"use client";

import { useState } from "react";

function ChevronIcon({ open }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      className={`h-4 w-4 shrink-0 transition-transform duration-200 ${open ? "rotate-180" : ""}`}
      aria-hidden="true"
    >
      <path d="m6 9 6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/**
 * On phones the whole filter box collapses behind a "Filters" button.
 * From lg upwards the panel is always expanded (desktop stays unchanged).
 */
export default function FilterDisclosure({ children, activeCount = 0 }) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        aria-expanded={open}
        className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left text-sm font-black uppercase tracking-wide text-ink-900 lg:hidden"
      >
        <span className="inline-flex items-center gap-2">
          Filters
          {activeCount > 0 && (
            <span className="grid h-5 min-w-5 place-items-center rounded-full bg-toy-purple px-1 text-[10px] font-black text-white">
              {activeCount}
            </span>
          )}
        </span>
        <ChevronIcon open={open} />
      </button>
      <div
        className={`${
          open ? "block" : "hidden"
        } border-t border-slate-100 px-5 pb-5 pt-1 lg:block lg:border-t-0 lg:px-0 lg:pb-0 lg:pt-0`}
      >
        {children}
      </div>
    </>
  );
}
