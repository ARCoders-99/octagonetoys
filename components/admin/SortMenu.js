"use client";

import { useEffect, useRef, useState } from "react";
import AdminIcon from "@/components/admin/AdminIcon";

export default function SortMenu({
  options,
  value,
  onChange,
  label = "Sort",
  ariaLabel = label,
  className = "",
}) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);
  const current = options.find(([optionValue]) => optionValue === value);

  useEffect(() => {
    if (!open) return undefined;

    const handlePointerDown = (event) => {
      if (!containerRef.current?.contains(event.target)) setOpen(false);
    };
    const handleKeyDown = (event) => {
      if (event.key === "Escape") setOpen(false);
    };

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  const accessibleLabel = current ? `${ariaLabel}: ${current[1]}` : ariaLabel;

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <button
        type="button"
        onClick={() => setOpen((isOpen) => !isOpen)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={accessibleLabel}
        title={accessibleLabel}
        className="inline-flex h-[38px] items-center gap-1.5 rounded-md border border-slate-300 bg-white px-2.5 text-xs font-medium text-slate-700 transition hover:border-slate-900 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
      >
        <AdminIcon name="sort" className="h-4 w-4" />
        <span>{label}</span>
        <AdminIcon name="chevronDown" className="h-3.5 w-3.5 text-slate-400" />
      </button>

      {open && (
        <div
          role="menu"
          aria-label={ariaLabel}
          className="absolute right-0 top-full z-30 mt-1 w-44 rounded-md border border-slate-200 bg-white p-1 shadow-lg"
        >
          {options.map(([optionValue, optionLabel]) => {
            const selected = optionValue === value;
            return (
              <button
                key={optionValue}
                type="button"
                role="menuitemradio"
                aria-checked={selected}
                onClick={() => {
                  onChange(optionValue);
                  setOpen(false);
                }}
                className={`flex w-full items-center justify-between gap-2 rounded px-2 py-1.5 text-left text-xs transition hover:bg-slate-50 ${
                  selected ? "font-medium text-slate-900" : "text-slate-600"
                }`}
              >
                <span>{optionLabel}</span>
                {selected && <AdminIcon name="check" className="h-3.5 w-3.5" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
