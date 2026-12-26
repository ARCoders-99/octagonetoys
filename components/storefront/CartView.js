"use client";

import CartPanel from "./CartPanel";

export default function CartView() {
  return (
    <div className="cart-page cart-font mx-auto max-w-[430px] px-2 py-4 max-lg:pb-[calc(88px_+_env(safe-area-inset-bottom))] sm:px-4 sm:py-8">
      <div className="flex min-h-[70vh] flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm sm:border-slate-100 sm:shadow-xl">
        <CartPanel headingId="cart-page-title" Heading="h1" />
      </div>
    </div>
  );
}
