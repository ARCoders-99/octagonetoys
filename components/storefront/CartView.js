"use client";

import Image from "next/image";
import Link from "next/link";
import { useCart } from "@/components/providers/CartProvider";
import { useSettings } from "@/components/providers/SettingsProvider";
import { formatPrice } from "@/lib/format";

function ShieldIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="h-4 w-4 shrink-0" aria-hidden="true">
      <path
        d="M12 2.75 19.25 5.8v5.45c0 4.53-3.03 7.9-7.25 9.2-4.22-1.3-7.25-4.67-7.25-9.2V5.8L12 2.75Z"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path d="m9 12.1 2.05 2.1L15.2 9.9" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function CashIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="h-4 w-4 shrink-0" aria-hidden="true">
      <path d="M3 7.5A1.5 1.5 0 0 1 4.5 6h15A1.5 1.5 0 0 1 21 7.5v9a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 16.5v-9Z" stroke="currentColor" strokeWidth="1.6" />
      <circle cx="12" cy="12" r="2.25" stroke="currentColor" strokeWidth="1.6" />
      <path d="M6.2 9.2h.01M17.8 14.8h.01" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

function ReturnIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="h-4 w-4 shrink-0" aria-hidden="true">
      <path d="M7 7.5h8.5a3 3 0 0 1 0 6H8" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
      <path d="m10 10.5-3 3 3 3" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M4 5.5h5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
    </svg>
  );
}

function ClearCartIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-3.5 w-3.5 shrink-0" aria-hidden="true">
      <path d="M5 7h14" strokeLinecap="round" />
      <path d="M9 7V5h6v2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M7 7l1 12h8l1-12" strokeLinejoin="round" />
      <path d="M10 11v5M14 11v5" strokeLinecap="round" />
    </svg>
  );
}

export default function CartView() {
  const { items, ready, subtotal, updateQuantity, removeItem, clearCart } = useCart();
  const settings = useSettings();

  if (!ready) {
    return <div className="cart-page cart-font mx-auto max-w-7xl px-4 py-20 text-center text-sm text-slate-500">Loading your cart…</div>;
  }

  if (!items.length) {
    return (
      <div className="cart-page cart-font mx-auto max-w-2xl px-4 py-20 text-center">
        <div className="mx-auto grid h-20 w-20 place-items-center rounded-full bg-amber-100 text-4xl">🛒</div>
        <h1 className="mt-5 text-3xl font-black text-slate-900">Your cart is empty</h1>
        <p className="mt-2 text-slate-500">Let&apos;s find a toy that sparks something great.</p>
        <Link href="/shop" className="mt-6 inline-flex rounded-full bg-toy-orange px-6 py-3 text-xs font-black uppercase tracking-wide text-white shadow-sm transition hover:bg-toy-orange-deep">
          Start shopping
        </Link>
      </div>
    );
  }

  const shipping = Math.max(0, Math.round(Number(settings.shippingFee) || 0));
  const total = subtotal + shipping;

  return (
    <div className="cart-page cart-font mx-auto max-w-7xl px-4 py-10 max-sm:pb-[calc(88px_+_env(safe-area-inset-bottom))] max-sm:pt-4 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-amber-600 max-sm:text-toy-purple">Your bag</p>
          <h1 className="mt-1 text-3xl font-black tracking-tight text-slate-900 max-sm:mt-0.5 max-sm:text-xl sm:text-4xl">Shopping cart</h1>
        </div>
        <div className="flex items-center gap-3 max-sm:gap-2">
          <button type="button" onClick={clearCart} className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-500 underline-offset-4 transition hover:text-rose-600 hover:underline max-sm:rounded-full max-sm:border max-sm:border-slate-300 max-sm:bg-white max-sm:px-3 max-sm:py-1.5 max-sm:text-xs max-sm:text-slate-700 max-sm:no-underline max-sm:shadow-sm">
            <ClearCartIcon />
            <span>Clear cart</span>
          </button>
        </div>
      </div>

      {/* Mobile-only trust row (the same three points are in the summary on larger screens). */}
      <div className="mt-3 grid grid-cols-3 gap-1.5 sm:hidden">
        <span className="inline-flex items-center justify-center gap-1 text-[10px] font-semibold leading-tight text-slate-600">
          <span className="text-emerald-600"><ShieldIcon /></span>
          Secure checkout
        </span>
        <span className="inline-flex items-center justify-center gap-1 text-[10px] font-semibold leading-tight text-slate-600">
          <span className="text-emerald-600"><CashIcon /></span>
          Cash on delivery
        </span>
        <span className="inline-flex items-center justify-center gap-1 text-[10px] font-semibold leading-tight text-slate-600">
          <span className="text-emerald-600"><ReturnIcon /></span>
          7-day easy returns
        </span>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_360px] max-sm:mt-4 max-sm:gap-4">
        <div className="space-y-4 max-sm:space-y-3">
          {items.map((item) => (
            <div key={item.productId} className="flex gap-4 rounded-3xl border border-slate-200 bg-white p-4 transition hover:border-amber-200 hover:shadow-sm max-sm:gap-3 max-sm:rounded-2xl max-sm:p-3">
              <Link href={`/product/${item.slug}`} className="relative h-24 w-24 shrink-0 overflow-hidden rounded-2xl border border-slate-100 bg-amber-50 max-sm:h-20 max-sm:w-20 sm:h-28 sm:w-28">
                {item.image ? (
                  <Image src={item.image} alt={item.name} fill sizes="112px" className="object-cover" />
                ) : (
                  <div className="flex h-full items-center justify-center text-3xl">🧸</div>
                )}
              </Link>

              <div className="flex min-w-0 flex-1 flex-col">
                <div className="flex items-start justify-between gap-3 max-sm:gap-2">
                  <div>
                    <Link href={`/product/${item.slug}`} className="line-clamp-2 font-normal text-slate-900 hover:text-amber-600 max-sm:text-[13px] max-sm:leading-snug">
                      {item.name}
                    </Link>
                    <p className="mt-1 text-sm text-slate-500 max-sm:mt-0.5 max-sm:text-xs">{formatPrice(item.price)} each</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeItem(item.productId)}
                    className="rounded-full p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 max-sm:p-1"
                    aria-label={`Remove ${item.name}`}
                  >
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4 max-sm:h-3.5 max-sm:w-3.5">
                      <path d="M6 6l12 12M18 6 6 18" strokeLinecap="round" />
                    </svg>
                  </button>
                </div>

                <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-3 max-sm:gap-2 max-sm:pt-2">
                  <div className="flex items-center rounded-full border border-slate-200 bg-white">
                    <button
                      type="button"
                      onClick={() => updateQuantity(item.productId, item.quantity - 1)}
                      className="px-3 py-1.5 text-slate-500 transition hover:text-amber-600 max-sm:px-2.5 max-sm:py-1 max-sm:text-sm"
                      aria-label="Decrease quantity"
                    >
                      −
                    </button>
                    <span className="min-w-8 text-center text-sm font-bold max-sm:min-w-7 max-sm:text-xs">{item.quantity}</span>
                    <button
                      type="button"
                      onClick={() => updateQuantity(item.productId, item.quantity + 1)}
                      className="px-3 py-1.5 text-slate-500 transition hover:text-amber-600 max-sm:px-2.5 max-sm:py-1 max-sm:text-sm"
                      aria-label="Increase quantity"
                    >
                      +
                    </button>
                  </div>
                  <p className="text-base font-black text-slate-900 max-sm:text-sm">{formatPrice(item.price * item.quantity)}</p>
                </div>
              </div>
            </div>
          ))}
        </div>

        <aside className="h-fit rounded-3xl border border-amber-200 bg-amber-50/50 p-6 max-sm:rounded-2xl max-sm:border-[#e6d9fb] max-sm:bg-[#f4edff] max-sm:p-4 lg:sticky lg:top-28">
          <h2 className="text-lg font-black text-slate-900 max-sm:text-base max-sm:text-toy-purple">Order summary</h2>
          <dl className="mt-4 space-y-3 text-sm max-sm:mt-3 max-sm:space-y-2 max-sm:text-[13px]">
            <div className="flex justify-between text-slate-600">
              <dt>Subtotal</dt>
              <dd className="font-semibold text-slate-900">{formatPrice(subtotal)}</dd>
            </div>
            <div className="flex justify-between text-slate-600">
              <dt>Shipping</dt>
              <dd className="font-semibold text-slate-900">{shipping === 0 ? "Free" : formatPrice(shipping)}</dd>
            </div>
            <p className="rounded-2xl bg-white px-3 py-2 text-xs font-semibold text-amber-700 ring-1 ring-amber-200 max-sm:text-[11px] max-sm:text-toy-purple max-sm:ring-[#e6d9fb]">
              {shipping === 0
                ? "Free delivery on advance payment."
                : `Free delivery on advance payment. Cash on delivery adds ${formatPrice(shipping)}.`}
            </p>
            <div className="flex justify-between border-t border-amber-200/70 pt-3 text-base font-black text-slate-900 max-sm:border-[#e6d9fb] max-sm:pt-2 max-sm:text-sm">
              <dt>Total</dt>
              <dd>{formatPrice(total)}</dd>
            </div>
          </dl>

          <Link href="/checkout" className="mt-5 flex w-full items-center justify-center rounded-full bg-toy-orange px-5 py-3.5 text-xs font-black uppercase tracking-wide text-white shadow-sm transition hover:bg-toy-orange-deep active:scale-[0.99] max-sm:mt-4 max-sm:bg-toy-purple max-sm:py-3 max-sm:font-bold max-sm:hover:bg-toy-purple/90">
            Continue to checkout
          </Link>
          <Link href="/shop" className="mt-3 block text-center text-sm font-semibold text-slate-600 transition hover:text-toy-purple max-sm:mt-2.5 max-sm:flex max-sm:w-full max-sm:items-center max-sm:justify-center max-sm:rounded-full max-sm:border max-sm:border-slate-900 max-sm:bg-white max-sm:px-5 max-sm:py-3 max-sm:text-xs max-sm:font-bold max-sm:uppercase max-sm:tracking-wide max-sm:text-slate-900 max-sm:shadow-sm max-sm:hover:text-slate-900">
            Continue shopping
          </Link>

          <div className="mt-5 space-y-2 border-t border-amber-200/70 pt-4 text-xs font-semibold text-slate-500 max-sm:hidden">
            <p className="flex items-center gap-2"><span className="text-toy-green">✓</span> Secure checkout</p>
            <p className="flex items-center gap-2"><span className="text-toy-green">✓</span> Cash on delivery available</p>
            <p className="flex items-center gap-2"><span className="text-toy-green">✓</span> 7-day easy returns</p>
          </div>
        </aside>
      </div>
    </div>
  );
}
