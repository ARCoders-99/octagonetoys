"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

/**
 * Case-insensitive live search for phone screens. Typing updates the URL (and
 * therefore the server-rendered product grid) while keeping other active form
 * selections intact. Desktop still relies on the explicit Apply button.
 */
export default function LiveSearchInput({
  initialValue = "",
  basePath = "/shop",
  id = "filter-q",
  placeholder = "Blocks, RC car…",
}) {
  const router = useRouter();
  const [value, setValue] = useState(initialValue);
  const timerRef = useRef(null);

  useEffect(() => {
    setValue(initialValue);
  }, [initialValue]);

  useEffect(() => () => clearTimeout(timerRef.current), []);

  const handleChange = (event) => {
    const next = event.target.value;
    setValue(next);
    clearTimeout(timerRef.current);

    if (typeof window === "undefined" || !window.matchMedia("(max-width: 1023px)").matches) return;

    const form = event.currentTarget.form;
    timerRef.current = setTimeout(() => {
      const params = new URLSearchParams();
      if (form) {
        const data = new FormData(form);
        data.forEach((entry, key) => {
          if (String(entry)) params.set(key, String(entry));
        });
      }
      if (next.trim()) params.set("q", next.trim());
      else params.delete("q");
      const query = params.toString();
      router.replace(query ? `${basePath}?${query}` : basePath, { scroll: false });
    }, 250);
  };

  return (
    <input
      id={id}
      name="q"
      value={value}
      onChange={handleChange}
      placeholder={placeholder}
      className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-brand-500"
    />
  );
}
