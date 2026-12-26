"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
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
      <path d="M4 7h16M9 7V5h6v2M6 7l1 13h10l1-13Z" strokeLinejoin="round" />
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

function EmptyCartIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className="h-8 w-8" aria-hidden="true">
      <path d="M2.75 3.25h2.4l2.45 11.35a1.8 1.8 0 0 0 1.76 1.44h8.74a1.8 1.8 0 0 0 1.76-1.44L21.25 6.5H5.6" />
      <circle cx="9.6" cy="20" r="1.45" />
      <circle cx="17.9" cy="20" r="1.45" />
    </svg>
  );
}

function TrustCheckIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-3.5 w-3.5 shrink-0" aria-hidden="true">
      <path
        d="M3.85 8.62a4 4 0 0 1 4.78-4.77 4.78 4.78 0 0 1 6.74 0 4.78 4.78 0 0 1 4.78 4.78 4.78 4.78 0 0 1 0 6.74 4.78 4.78 0 0 1-4.77 4.77 4.78 4.78 0 0 1-6.75 0 4.78 4.78 0 0 1-4.78-4.77 4.78 4.78 0 0 1 0-6.76Z"
        strokeLinejoin="round"
      />
      <path d="m9 12 2 2 4-4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/**
 * Shared cart UI used by both the slide-out cart drawer and the /cart page so
 * they stay visually identical.
 */
export default function CartPanel({
  onNavigate,
  onClose,
  showViewCart = false,
  headingId = "cart-drawer-title",
  Heading = "h2",
}) {
  const { items, ready, subtotal, drawerOpen, lastAddedAt, updateQuantity, removeItem } = useCart();
  const settings = useSettings();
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
    if (drawerOpen && onClose) closeButtonRef.current?.focus();
  }, [drawerOpen, onClose]);

  const shippingFee = Math.max(0, Math.round(Number(settings.shippingFee) || 0));
  const shipping = shippingFee;
  const total = subtotal + shipping;

  return (
    <>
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
          <Heading id={headingId} className="text-xl font-black text-slate-900">
            Shopping cart
          </Heading>
        </div>
        {onClose && (
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label="Close cart"
            className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
          >
            <CloseIcon />
          </button>
        )}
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
              <EmptyCartIcon />
            </div>
            <h3 className="mt-4 text-lg font-black text-slate-900">Your cart is empty</h3>
            <p className="mt-1 text-sm text-slate-500">Find a toy your kid will love.</p>
            <Link
              href="/shop"
              onClick={onNavigate}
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
                  onClick={onNavigate}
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
                      onClick={onNavigate}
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
              onClick={onNavigate}
              className="flex w-full items-center justify-center rounded-full bg-toy-purple px-5 py-3 text-xs font-black uppercase tracking-wide text-white transition hover:bg-toy-purple/90 active:scale-[0.99] max-sm:bg-toy-purple max-sm:font-bold max-sm:hover:bg-toy-purple/90"
            >
              Checkout
            </Link>
            {showViewCart && (
              <Link
                href="/cart"
                onClick={onNavigate}
                className="flex w-full items-center justify-center rounded-full border-2 border-slate-200 px-5 py-2.5 text-xs font-black uppercase tracking-wide text-slate-700 transition hover:border-toy-purple hover:text-toy-purple max-sm:border max-sm:border-slate-900 max-sm:text-slate-900 max-sm:hover:border-slate-900 max-sm:hover:text-slate-900"
              >
                View cart
              </Link>
            )}
            <Link
              href="/shop"
              onClick={onNavigate}
              className="py-1.5 text-center text-xs font-bold text-slate-500 transition hover:text-toy-purple max-sm:underline max-sm:underline-offset-4"
            >
              Continue shopping
            </Link>
          </div>
        </footer>
      )}
    </>
  );
}
