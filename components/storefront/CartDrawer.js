"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCart } from "@/components/providers/CartProvider";
import { useSettings } from "@/components/providers/SettingsProvider";
import { formatPrice } from "@/lib/format";

function CloseIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-5 w-5" aria-hidden="true">
      <path d="M6 6l12 12M18 6 6 18" strokeLinecap="round" />
    </svg>
  );
}

function TrashIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-4 w-4" aria-hidden="true">
      <path d="M4 7h16M9 7V5h6v2M6 7l1 13h10l1-13" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function TruckIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-4 w-4 shrink-0" aria-hidden="true">
      <path d="M3 7h11v8H3z" strokeLinejoin="round" />
      <path d="M14 10h4l3 3v2h-7v-5Z" strokeLinejoin="round" />
      <circle cx="7.5" cy="18" r="1.5" />
      <circle cx="18" cy="18" r="1.5" />
    </svg>
  );
}

function EmptyBagIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" className="h-8 w-8" aria-hidden="true">
      <path d="M6 8V6a6 6 0 1 1 12 0v2" strokeLinecap="round" />
      <path d="M3.5 8h17l-1 13H4.5l-1-13Z" strokeLinejoin="round" />
    </svg>
  );
}

function TrustCheckIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-3.5 w-3.5 shrink-0" aria-hidden="true">
      <path
        d="M3.85 8.62a4 4 0 0 1 4.78-4.77 4 4 0 0 1 6.74 0 4 4 0 0 1 4.78 4.78 4 4 0 0 1 0 6.74 4 4 0 0 1-4.77 4.78 4 4 0 0 1-6.75 0 4 4 0 0 1-4.78-4.77 4 4 0 0 1 0-6.76Z"
        strokeLinejoin="round"
      />
      <path d="m9 12 2 2 4-4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export default function CartDrawer() {
  const { items, ready, subtotal, drawerOpen, lastAddedAt, closeCart, updateQuantity, removeItem } = useCart();
  const settings = useSettings();
  const pathname = usePathname();
  const closeButtonRef = useRef(null);
  const [justAdded, setJustAdded] = useState(false);

  // Show a short "Added to Bag" confirmation in the header right after an add.
  useEffect(() => {
    if (!drawerOpen || !lastAddedAt) return undefined;
    if (Date.now() - lastAddedAt > 4000) return undefined;

    setJustAdded(true);
    const timer = setTimeout(() => setJustAdded(false), 2500);
    return () => clearTimeout(timer);
  }, [drawerOpen, lastAddedAt]);

  useEffect(() => {
    if (!drawerOpen) setJustAdded(false);
  }, [drawerOpen]);

  useEffect(() => {
    if (drawerOpen) closeButtonRef.current?.focus();
  }, [drawerOpen]);

  useEffect(() => {
    if (!drawerOpen) return undefined;

    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKeyDown = (event) => {
      if (event.key === "Escape") closeCart();
    };
    window.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [drawerOpen, closeCart]);

  useEffect(() => {
    closeCart();
  }, [pathname, closeCart]);

  const shippingFee = Math.max(0, Math.round(Number(settings.shippingFee) || 0));
  const shipping = shippingFee;
  const total = subtotal + shipping;

  return (
    <div
      className={`fixed inset-0 z-[80] ${drawerOpen ? "" : "pointer-events-none"}`}
      aria-hidden={!drawerOpen}
    >
      <button
        type="button"
        onClick={closeCart}
        aria-label="Close cart"
        tabIndex={drawerOpen ? 0 : -1}
        className={`absolute inset-0 z-0 bg-slate-950/45 backdrop-blur-[2px] transition-opacity duration-300 ${
          drawerOpen ? "opacity-100" : "opacity-0"
        }`}
      />

      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby="cart-drawer-title"
        className={`cart-font absolute bottom-2 right-2 top-2 z-10 flex w-[86vw] max-w-[430px] flex-col overflow-hidden rounded-3xl bg-white shadow-2xl transition-transform duration-300 ease-out sm:bottom-3 sm:right-3 sm:top-3 ${
          drawerOpen ? "translate-x-0" : "translate-x-[110%]"
        }`}
      >
        <header className="flex items-center justify-between gap-3 border-b border-slate-200 px-5 py-4">
          <div>
            <p className="text-[10px] font-black uppercase tracking-[0.18em]">
              {justAdded && (
                <span className="inline-flex items-center gap-1 text-emerald-600 sm:hidden">
                  <TrustCheckIcon />
                  Added to Bag
                </span>
              )}
              <span className={justAdded ? "max-sm:hidden" : undefined}>
                <span className="text-toy-purple">Your bag</span>
              </span>
            </p>
            <h2 id="cart-drawer-title" className="text-xl font-black text-slate-900">
              Shopping cart
            </h2>
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={closeCart}
            aria-label="Close cart"
            className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
          >
            <CloseIcon />
          </button>
        </header>

        <div className="border-b border-slate-100 px-5 py-3">
          <div className="flex items-center gap-2 rounded-2xl bg-[#f4edff] px-3 py-2.5 text-xs font-bold text-toy-purple ring-1 ring-[#e6d9fb] max-sm:justify-center max-sm:rounded-full max-sm:px-4 max-sm:py-2">
            <TruckIcon />
            <span className="min-w-0 whitespace-nowrap">Free delivery on Advance Payment</span>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4">
          {!ready ? (
            <p className="py-16 text-center text-sm text-slate-500">Loading your cart…</p>
          ) : items.length === 0 ? (
            <div className="py-16 text-center">
              <div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-[#f4edff] text-toy-purple">
                <EmptyBagIcon />
              </div>
              <h3 className="mt-4 text-lg font-black text-slate-900">Your cart is empty</h3>
              <p className="mt-1 text-sm text-slate-500">Find a toy your kid will love.</p>
              <Link
                href="/shop"
                onClick={closeCart}
                className="mt-5 inline-flex rounded-full bg-toy-purple px-5 py-2.5 text-xs font-bold uppercase tracking-wide text-white transition hover:bg-toy-purple/90"
              >
                Start shopping
              </Link>
            </div>
          ) : (
            <ul className="space-y-4">
              {items.map((item) => (
                <li
                  key={item.lineId || item.productId}
                  className="flex gap-3 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm"
                >
                  <Link
                    href={`/product/${item.slug}`}
                    onClick={closeCart}
                    className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl border border-slate-100 bg-amber-50"
                  >
                    {item.image ? (
                      <Image src={item.image} alt={item.name} fill sizes="80px" className="object-cover" />
                    ) : (
                      <span className="grid h-full place-items-center text-3xl">🧸</span>
                    )}
                  </Link>

                  <div className="flex min-w-0 flex-1 flex-col">
                    <div className="flex items-start justify-between gap-2">
                      <Link
                        href={`/product/${item.slug}`}
                        onClick={closeCart}
                        className="line-clamp-2 text-sm font-normal leading-snug text-slate-900 transition hover:text-toy-purple"
                      >
                        {item.name}
                      </Link>
                      <button
                        type="button"
                        onClick={() => removeItem(item.lineId || item.productId)}
                        aria-label={`Remove ${item.name}`}
                        className="shrink-0 rounded-full p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                      >
                        <TrashIcon />
                      </button>
                    </div>

                    {item.variantLabel && (
                      <p className="mt-0.5 text-[11px] font-medium text-slate-500">{item.variantLabel}</p>
                    )}
                    <p className="mt-0.5 text-xs font-bold text-red-600 max-sm:text-slate-900">
                      {formatPrice(item.price)}
                      <span className="max-sm:hidden"> each</span>
                    </p>

                    <div className="mt-auto flex items-center justify-between gap-2 pt-2">
                      <div className="flex items-center rounded-full border border-slate-200">
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.lineId || item.productId, item.quantity - 1)}
                          aria-label={`Decrease ${item.name} quantity`}
                          className="px-2.5 py-1 text-sm font-bold text-slate-500 transition hover:text-toy-purple"
                        >
                          −
                        </button>
                        <span className="min-w-7 text-center text-xs font-black text-slate-900">{item.quantity}</span>
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.lineId || item.productId, item.quantity + 1)}
                          aria-label={`Increase ${item.name} quantity`}
                          className="px-2.5 py-1 text-sm font-bold text-slate-500 transition hover:text-toy-purple"
                        >
                          +
                        </button>
                      </div>
                      <p className="text-sm font-black text-slate-900 max-sm:hidden">{formatPrice(item.price * item.quantity)}</p>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {ready && items.length > 0 && (
          <footer className="border-t border-slate-200 bg-white px-5 py-4">
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between text-slate-600">
                <dt>Subtotal</dt>
                <dd className="font-bold text-slate-900">{formatPrice(subtotal)}</dd>
              </div>
              <div className="flex justify-between text-slate-600">
                <dt>Shipping (COD)</dt>
                <dd className={shipping === 0 ? "font-bold text-emerald-600" : "font-bold text-slate-900"}>
                  {shipping === 0 ? "Free" : formatPrice(shipping)}
                </dd>
              </div>
              <div className="flex justify-between border-t border-slate-200 pt-2 text-base font-black text-slate-900">
                <dt>Total</dt>
                <dd>{formatPrice(total)}</dd>
              </div>
            </dl>

            <div className="mt-4 grid gap-2">
              <Link
                href="/checkout"
                onClick={closeCart}
                className="flex w-full items-center justify-center rounded-full bg-toy-purple px-5 py-3 text-xs font-black uppercase tracking-wide text-white transition hover:bg-toy-purple/90 active:scale-[0.99] max-sm:bg-toy-purple max-sm:font-bold max-sm:hover:bg-toy-purple/90"
              >
                Checkout
              </Link>
              <Link
                href="/cart"
                onClick={closeCart}
                className="flex w-full items-center justify-center rounded-full border-2 border-slate-200 px-5 py-2.5 text-xs font-black uppercase tracking-wide text-slate-700 transition hover:border-toy-purple hover:text-toy-purple max-sm:border max-sm:border-slate-900 max-sm:text-slate-900 max-sm:hover:border-slate-900 max-sm:hover:text-slate-900"
              >
                View cart
              </Link>
              <button
                type="button"
                onClick={closeCart}
                className="py-1.5 text-xs font-bold text-slate-500 transition hover:text-toy-purple max-sm:underline max-sm:underline-offset-4"
              >
                Continue shopping
              </button>
            </div>
          </footer>
        )}
      </aside>
    </div>
  );
}
