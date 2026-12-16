"use client";

import { useEffect, useState } from "react";
import { formatPrice, quantityDiscountPercent, unitPriceForQuantity } from "@/lib/format";
import ProductActions from "./ProductActions";
import ProductViewers from "./ProductViewers";

const DEALS = [
  { quantity: 1, label: "Standard price" },
  { quantity: 2, label: "Save 5%" },
  { quantity: 3, label: "Save 10%" },
];

export default function ProductBuyBox({ product, basePrice, stockStatus, soldCount = 0, priceSlot = null, canAddToCart = true, selectionMessage = "" }) {
  const [selectedQuantity, setSelectedQuantity] = useState(1);

  const stock = Number(product?.stock) || 0;
  const outOfStock = stock <= 0;
  const max = Math.max(1, Math.min(stock || 1, 99));

  useEffect(() => {
    setSelectedQuantity((value) => Math.min(max, Math.max(1, value)));
  }, [max]);

  useEffect(() => {
    // The phone sticky bar mirrors the chosen bundle so both add-to-cart
    // entry points always use the same quantity.
    window.dispatchEvent(
      new CustomEvent("octagonetoys:deal-quantity", { detail: { quantity: selectedQuantity } })
    );
  }, [selectedQuantity]);

  const unitPrice = unitPriceForQuantity(basePrice, selectedQuantity);

  const dealsCard = (
    <div className="rounded-2xl border border-[#e6d9fb] bg-white p-3 sm:p-2.5 lg:p-4">
      <p className="text-center text-sm font-extrabold text-ink-900 sm:text-[15px]">Buy more and save</p>

      <div role="radiogroup" aria-label="Quantity deals" className="mt-4 space-y-3.5">
        {DEALS.map((deal) => {
          const available = !outOfStock && stock >= deal.quantity;
          const selected = selectedQuantity === deal.quantity;
          const discount = quantityDiscountPercent(deal.quantity);
          const tierUnitPrice = unitPriceForQuantity(basePrice, deal.quantity);
          const total = tierUnitPrice * deal.quantity;
          const originalTotal = basePrice * deal.quantity;

          return (
            <button
              key={deal.quantity}
              type="button"
              role="radio"
              aria-checked={selected}
              disabled={!available}
              onClick={() => setSelectedQuantity(deal.quantity)}
              className={`relative flex w-full items-center justify-between gap-3 rounded-xl border-2 px-3 py-2.5 text-left transition sm:gap-2 sm:px-2.5 lg:gap-3 lg:px-4 lg:py-3 ${
                selected
                  ? "border-toy-purple bg-white shadow-[0_10px_24px_-18px_rgba(114,50,220,0.9)]"
                  : "border-[#e6d9fb] bg-[#f4edff] hover:border-toy-purple/50"
              } ${available ? "" : "cursor-not-allowed opacity-50"}`}
            >
              {deal.quantity === 2 && (
                <span className="absolute -top-2.5 left-1/2 inline-flex -translate-x-1/2 items-center gap-1 rounded-full bg-toy-purple px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-white shadow-sm">
                  <span aria-hidden="true">★</span> Popular
                </span>
              )}

              <span className="flex min-w-0 items-center gap-2.5">
                <span
                  className={`grid h-5 w-5 shrink-0 place-items-center rounded-full border-2 ${
                    selected ? "border-toy-purple bg-white" : "border-slate-300 bg-white"
                  }`}
                >
                  {selected && <span className="h-2.5 w-2.5 rounded-full bg-toy-purple" />}
                </span>
                <span className="min-w-0">
                  <span className="block text-[14px] font-extrabold leading-tight text-ink-900 lg:text-[15px]">
                    Buy {deal.quantity}
                  </span>
                  <span
                    className={`mt-0.5 block text-[12px] font-semibold leading-tight sm:text-[11px] lg:text-[12px] ${
                      discount > 0 ? "text-toy-purple" : "text-slate-500"
                    }`}
                  >
                    {deal.label}
                  </span>
                </span>
              </span>

              <span className="shrink-0 text-right">
                <span className="block text-[14px] font-extrabold leading-tight text-ink-900 lg:text-[15px]">
                  {formatPrice(total)}
                </span>
                {discount > 0 && (
                  <span className="mt-0.5 block text-[11px] font-normal leading-tight text-slate-400 line-through sm:text-[10px] lg:text-[11px]">
                    {formatPrice(originalTotal)}
                  </span>
                )}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );

  return (
    <>
      {/* Mobile: the quantity deals sit outside the buy box so they use the full width */}
      <div className="mb-4 sm:hidden">{dealsCard}</div>

      <div className="rounded-3xl border border-slate-200 bg-amber-50/50 p-5">
        {priceSlot}

        <div className="hidden sm:block sm:mt-4">{dealsCard}</div>

        <div className="flex items-center gap-2 text-sm sm:mt-4">
          <span
            className={`h-2.5 w-2.5 rounded-full ${
              outOfStock
                ? "bg-rose-500"
                : stockStatus?.tone === "warning"
                  ? "bg-amber-500"
                  : "bg-emerald-500"
            }`}
          />
          <span
            className={`font-bold ${
              outOfStock
                ? "text-rose-600"
                : stockStatus?.tone === "warning"
                  ? "text-amber-700"
                  : "text-emerald-700"
            }`}
          >
            {stockStatus?.label || "In stock"}
          </span>
          {soldCount > 0 && <span className="text-slate-400">· {soldCount} sold</span>}
        </div>

        <div className="mt-5">
          <ProductActions
            product={product}
            quantity={selectedQuantity}
            onQuantityChange={setSelectedQuantity}
            unitPrice={unitPrice}
            canAddToCart={canAddToCart}
            selectionMessage={selectionMessage}
          />
        </div>
      </div>

      {/* Mobile: social proof sits after Buy it now, outside the buy box */}
      <div className="mt-4 sm:hidden">
        <ProductViewers seed={product?.slug} />
      </div>
    </>
  );
}
