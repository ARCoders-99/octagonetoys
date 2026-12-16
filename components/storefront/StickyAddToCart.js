"use client";

import { useEffect, useRef, useState } from "react";
import { useCart } from "@/components/providers/CartProvider";
import { effectivePrice, unitPriceForQuantity } from "@/lib/format";
import { CartIcon } from "./AddToCartButton";

function Spinner() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 animate-spin" aria-hidden="true">
      <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeOpacity="0.3" strokeWidth="3" />
      <path d="M21 12a9 9 0 0 0-9-9" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

/**
 * Phone-only sticky purchase bar for the product page. It replaces the global
 * bottom navigation on this page so the main action (Add to cart) is always
 * within reach. Hidden from 640px up, where the inline buttons are visible.
 */
export default function StickyAddToCart({ product, canAddToCart = true, selectionMessage = "" }) {
  const { addItem, openCart } = useCart();
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);
  const [loading, setLoading] = useState(false);
  const timers = useRef([]);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const stock = Number(product?.stock) || 0;
  const outOfStock = stock <= 0 || !canAddToCart;
  const max = Math.max(1, Math.min(stock || 1, 99));

  useEffect(() => {
    const handleDeal = (event) => {
      const next = Math.round(Number(event?.detail?.quantity)) || 1;
      setQuantity(Math.max(1, Math.min(max, next)));
    };
    window.addEventListener("octagonetoys:deal-quantity", handleDeal);
    return () => window.removeEventListener("octagonetoys:deal-quantity", handleDeal);
  }, [max]);

  const handleAdd = () => {
    if (outOfStock || loading) return;

    timers.current.forEach(clearTimeout);
    timers.current = [];

    setAdded(false);
    setLoading(true);
    addItem({ ...product, price: unitPriceForQuantity(effectivePrice(product), quantity) }, quantity);

    timers.current.push(
      setTimeout(() => {
        setLoading(false);
        setAdded(true);
        openCart();
      }, 450)
    );
    timers.current.push(setTimeout(() => setAdded(false), 2200));
  };

  return (
    <div
      className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 shadow-[0_-6px_20px_-12px_rgba(15,23,42,0.28)] backdrop-blur sm:hidden"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      <div className="flex items-center gap-2 px-3 py-2">
        <div className="flex shrink-0 items-center rounded-full border border-slate-200 bg-white">
          <button
            type="button"
            onClick={() => setQuantity((value) => Math.max(1, value - 1))}
            disabled={outOfStock}
            aria-label="Decrease quantity"
            className="grid h-10 w-9 place-items-center text-lg font-bold text-slate-500 transition hover:text-toy-purple disabled:opacity-40"
          >
            −
          </button>
          <span className="min-w-7 text-center text-sm font-bold text-slate-900">{quantity}</span>
          <button
            type="button"
            onClick={() => setQuantity((value) => Math.min(max, value + 1))}
            disabled={outOfStock}
            aria-label="Increase quantity"
            className="grid h-10 w-9 place-items-center text-lg font-bold text-slate-500 transition hover:text-toy-purple disabled:opacity-40"
          >
            +
          </button>
        </div>

        <button
          type="button"
          onClick={handleAdd}
          disabled={outOfStock || loading}
          aria-busy={loading}
          className={`flex h-11 flex-1 items-center justify-center gap-2 rounded-full px-4 text-xs font-black uppercase tracking-wide text-white transition active:scale-[0.99] ${
            outOfStock
              ? "cursor-not-allowed bg-slate-200 text-slate-500"
              : added
                ? "bg-emerald-600"
                : "bg-toy-purple shadow-[0_8px_20px_-10px_rgba(114,50,220,0.8)] active:bg-[#5f24bd] disabled:cursor-wait"
          }`}
        >
          {loading ? (
            <>
              <Spinner />
              Adding...
            </>
          ) : (
            <>
              <CartIcon className="h-4 w-4" />
              {outOfStock ? (selectionMessage || "Sold out") : added ? "Added ✓" : "Add to cart"}
            </>
          )}
        </button>
      </div>
    </div>
  );
}
