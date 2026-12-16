"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useCart } from "@/components/providers/CartProvider";
import { useSettings } from "@/components/providers/SettingsProvider";
import { formatPrice } from "@/lib/format";


const PAYMENT_OPTIONS = [
  { value: "cod", label: "Cash on delivery", hint: "Pay when your toys arrive" },
  { value: "bank_transfer", label: "Bank transfer", hint: "Pay in advance" },
  { value: "jazzcash", label: "JazzCash", hint: "Pay in advance" },
];

const PAYMENT_DETAILS = {
  bank_transfer: {
    title: "Get Free Delivery On Advance Payment",
    lines: [
      "Bank: Meezan Bank",
      "Account Title: TALHA TARIQ",
      "Account Number: 2105 0112412215",
      "IBAN: PK06 MEZN 0021 0501 1241 2215",
    ],
  },
  jazzcash: {
    title: "Get Free Delivery On Advance Payment",
    lines: [
      "Jazz Cash",
      "Account Title: Talha Tariq",
      "Account Number: 0302 9609797",
    ],
  },
};

function LockIcon({ className = "h-3 w-3" }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={`${className} shrink-0`} aria-hidden="true">
      <rect x="4.5" y="10.5" width="15" height="10" rx="2.2" strokeLinejoin="round" />
      <path d="M8 10.5V7.8a4 4 0 1 1 8 0v2.7" strokeLinecap="round" />
    </svg>
  );
}

const EMPTY_ADDRESS = {
  fullName: "",
  email: "",
  phone: "",
  addressLine1: "",
  addressLine2: "",
  city: "",
  state: "",
  postalCode: "",
  country: "Pakistan",
};

export default function CheckoutForm({ defaultName = "", defaultEmail = "", defaultAddress = null }) {
  const { items, ready, subtotal, clearCart } = useCart();
  const settings = useSettings();
  const router = useRouter();

  const [address, setAddress] = useState({
    ...EMPTY_ADDRESS,
    fullName: defaultAddress?.fullName || defaultName || "",
    email: defaultEmail || "",
    phone: defaultAddress?.phone || "",
    addressLine1: defaultAddress?.line1 || "",
    addressLine2: defaultAddress?.line2 || "",
    city: defaultAddress?.city || "",
    state: defaultAddress?.state || "",
    postalCode: defaultAddress?.zip || "",
    country: defaultAddress?.country || "Pakistan",
  });
  const [paymentMethod, setPaymentMethod] = useState("cod");
  const [discountCode, setDiscountCode] = useState("");
  const [discount, setDiscount] = useState(null);
  const [discountMessage, setDiscountMessage] = useState({ type: "", text: "" });
  const [checkingDiscount, setCheckingDiscount] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const shipping = Math.max(0, Math.round(Number(settings.shippingFee) || 0));
  const discountAmount = discount?.discountAmount || 0;
  const total = Math.max(0, subtotal + shipping - discountAmount);

  const updateAddress = (event) => {
    const { name, value } = event.target;
    setAddress((current) => ({ ...current, [name]: value }));
  };

  const applyDiscount = async (event) => {
    event.preventDefault();
    if (!discountCode.trim()) return;

    setCheckingDiscount(true);
    setDiscountMessage({ type: "", text: "" });

    try {
      const response = await fetch("/api/discounts/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: discountCode, subtotal }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Invalid discount code");

      setDiscount(data);
      setDiscountMessage({
        type: "success",
        text: `${data.code} applied — you saved ${formatPrice(data.discountAmount)}.`,
      });
    } catch (requestError) {
      setDiscount(null);
      setDiscountMessage({ type: "error", text: requestError.message });
    } finally {
      setCheckingDiscount(false);
    }
  };

  const removeDiscount = () => {
    setDiscount(null);
    setDiscountCode("");
    setDiscountMessage({ type: "", text: "" });
  };

  const submitOrder = async (event) => {
    event.preventDefault();
    setError("");

    if (!items.length) {
      setError("Your cart is empty.");
      return;
    }

    setSubmitting(true);

    try {
      const response = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: items.map((item) => ({ productId: item.productId, quantity: item.quantity, variantKey: item.variantKey || "" })),
          shippingAddress: address,
          paymentMethod,
          customerNotes: "",
          discountCode: discount?.code || "",
        }),
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not place your order");

      clearCart();
      router.push(`/order/${data.orderNumber}?token=${data.accessToken}`);
    } catch (requestError) {
      setError(requestError.message);
      setSubmitting(false);
    }
  };

  if (!ready) {
    return (
      <div className="checkout-page cart-font mx-auto max-w-4xl px-4 py-20 text-center text-sm text-slate-500">
        Preparing checkout…
      </div>
    );
  }

  if (!items.length) {
    return (
      <div className="checkout-page cart-font mx-auto max-w-2xl px-4 py-20 text-center">
        <div className="mx-auto grid h-20 w-20 place-items-center rounded-full bg-[#f4edff] text-4xl max-sm:bg-amber-100">🛒</div>
        <h1 className="mt-5 text-3xl font-black text-slate-900">Your cart is empty</h1>
        <p className="mt-2 text-slate-500">Add a toy before heading to checkout.</p>
        <Link
          href="/shop"
          className="mt-6 inline-flex rounded-full bg-toy-purple px-6 py-3 text-xs font-black uppercase tracking-wide text-white shadow-sm transition hover:bg-toy-purple/90 max-sm:bg-toy-orange max-sm:hover:bg-toy-orange-deep sm:text-sm"
        >
          Browse toys
        </Link>
      </div>
    );
  }

  return (
    <div className="checkout-page cart-font mx-auto max-w-7xl px-4 py-10 max-lg:pb-[calc(88px_+_env(safe-area-inset-bottom))] max-sm:pt-4 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-3 max-sm:gap-2">
        <div>
          <p className="inline-flex items-center gap-2 rounded-full border border-[#e6d9fb] bg-[#f4edff] px-3.5 py-1.5 text-[11px] font-bold uppercase leading-none tracking-[0.16em] text-toy-purple max-sm:gap-1.5 max-sm:px-2.5 max-sm:py-1 max-sm:text-[10px] max-sm:font-black max-sm:tracking-[0.14em] sm:px-4 sm:py-2 sm:text-xs lg:tracking-[0.18em]">
            <span className="inline-flex"><LockIcon className="h-3 w-3 sm:h-3.5 sm:w-3.5" /></span>
            Secure checkout
          </p>
          <h1 className="mt-1 text-3xl font-black tracking-tight text-slate-900 max-sm:mt-2 max-sm:text-2xl sm:mt-3 sm:text-3xl lg:mt-3 lg:text-4xl">
            Complete your order
          </h1>
        </div>
        <Link href="/cart" className="inline-flex items-center gap-1 rounded-full border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold leading-none text-slate-700 shadow-sm transition hover:border-slate-400 hover:text-slate-900 max-sm:px-2.5 max-sm:py-1 max-sm:text-[11px] sm:px-4 sm:py-2.5 sm:text-sm">
          ← Back to cart
        </Link>
      </div>

      <form onSubmit={submitOrder} className="mt-8 grid gap-8 max-sm:mt-5 max-sm:grid-cols-1 max-sm:gap-5 lg:grid-cols-[1fr_380px]">
        <div className="space-y-6 max-sm:min-w-0 max-sm:space-y-4">
          <section className="rounded-3xl border border-slate-200 bg-white p-5 max-sm:rounded-2xl max-sm:p-4 sm:p-6 lg:p-7">
            <div className="flex items-center gap-3">
              <span className="grid h-8 w-8 place-items-center rounded-full bg-toy-purple text-sm font-black text-white max-sm:h-7 max-sm:w-7 max-sm:text-xs sm:h-9 sm:w-9">1</span>
              <h2 className="text-lg font-black text-slate-900 max-sm:text-base sm:text-lg lg:text-xl">Contact details</h2>
            </div>

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <label className="block text-sm">
                <span className="mb-1 block font-semibold text-slate-700">Full name *</span>
                <input
                  name="fullName"
                  value={address.fullName}
                  onChange={updateAddress}
                  required
                  autoComplete="name"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 outline-none focus:border-toy-purple sm:px-3.5 sm:py-3"
                  placeholder="Ayesha Khan"
                />
              </label>
              <label className="block text-sm">
                <span className="mb-1 block font-semibold text-slate-700">Phone *</span>
                <input
                  name="phone"
                  value={address.phone}
                  onChange={updateAddress}
                  required
                  autoComplete="tel"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 outline-none focus:border-toy-purple sm:px-3.5 sm:py-3"
                  placeholder="03xx xxxxxxx"
                />
              </label>
              <label className="block text-sm sm:col-span-2">
                <span className="mb-1 block font-semibold text-slate-700">Email *</span>
                <input
                  name="email"
                  type="email"
                  value={address.email}
                  onChange={updateAddress}
                  required
                  autoComplete="email"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 outline-none focus:border-toy-purple sm:px-3.5 sm:py-3"
                  placeholder="you@example.com"
                />
                <span className="mt-1 block text-xs text-slate-400 max-sm:hidden">
                  Your receipt and delivery updates go to this address.
                </span>
              </label>
            </div>
          </section>

          <section className="rounded-3xl border border-slate-200 bg-white p-5 max-sm:rounded-2xl max-sm:p-4 sm:p-6 lg:p-7">
            <div className="flex items-center gap-3">
              <span className="grid h-8 w-8 place-items-center rounded-full bg-toy-purple text-sm font-black text-white max-sm:h-7 max-sm:w-7 max-sm:text-xs sm:h-9 sm:w-9">2</span>
              <h2 className="text-lg font-black text-slate-900 max-sm:text-base sm:text-lg lg:text-xl">Shipping address</h2>
            </div>

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <label className="block text-sm sm:col-span-2">
                <span className="mb-1 block font-semibold text-slate-700">Street address *</span>
                <input
                  name="addressLine1"
                  value={address.addressLine1}
                  onChange={updateAddress}
                  required
                  autoComplete="address-line1"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 outline-none focus:border-toy-purple sm:px-3.5 sm:py-3"
                  placeholder="House / flat, street"
                />
              </label>
              <label className="block text-sm sm:col-span-2">
                <span className="mb-1 block font-semibold text-slate-700">Area / landmark</span>
                <input
                  name="addressLine2"
                  value={address.addressLine2}
                  onChange={updateAddress}
                  autoComplete="address-line2"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 outline-none focus:border-toy-purple sm:px-3.5 sm:py-3"
                  placeholder="Optional"
                />
              </label>
              <label className="block text-sm">
                <span className="mb-1 block font-semibold text-slate-700">City *</span>
                <input
                  name="city"
                  value={address.city}
                  onChange={updateAddress}
                  required
                  autoComplete="address-level2"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 outline-none focus:border-toy-purple sm:px-3.5 sm:py-3"
                  placeholder="Lahore"
                />
              </label>
              <label className="block text-sm">
                <span className="mb-1 block font-semibold text-slate-700">Province / state</span>
                <input
                  name="state"
                  value={address.state}
                  onChange={updateAddress}
                  autoComplete="address-level1"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 outline-none focus:border-toy-purple sm:px-3.5 sm:py-3"
                  placeholder="Punjab"
                />
              </label>
              <label className="block text-sm">
                <span className="mb-1 block font-semibold text-slate-700">Postal code (optional)</span>
                <input
                  name="postalCode"
                  value={address.postalCode}
                  onChange={updateAddress}
                  autoComplete="postal-code"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 outline-none focus:border-toy-purple sm:px-3.5 sm:py-3"
                  placeholder="54000"
                />
              </label>
              <label className="block text-sm">
                <span className="mb-1 block font-semibold text-slate-700">Country</span>
                <input
                  name="country"
                  value={address.country}
                  onChange={updateAddress}
                  autoComplete="country-name"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 outline-none focus:border-toy-purple sm:px-3.5 sm:py-3"
                />
              </label>
            </div>
          </section>

          <section className="rounded-3xl border border-slate-200 bg-white p-5 max-sm:rounded-2xl max-sm:p-4 sm:p-6 lg:p-7">
            <div className="flex items-center gap-3">
              <span className="grid h-8 w-8 place-items-center rounded-full bg-toy-purple text-sm font-black text-white max-sm:h-7 max-sm:w-7 max-sm:text-xs sm:h-9 sm:w-9">3</span>
              <h2 className="text-lg font-black text-slate-900 max-sm:text-base sm:text-lg lg:text-xl">Payment method</h2>
            </div>

            {/* On xl the payment details overlay floats over the empty cell below so the
                neighbouring card never shifts; the padding reserves room for the panel. */}
            <div className={`mt-4 grid items-start gap-3 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2 ${
              paymentMethod === "bank_transfer"
                ? "xl:pb-[152px] sm:max-lg:pb-[168px]"
                : paymentMethod === "jazzcash"
                  ? "xl:pb-[226px] sm:max-lg:pb-[244px]"
                  : ""
            }`}>
              {PAYMENT_OPTIONS.map((option) => {
                const active = paymentMethod === option.value;
                const details = PAYMENT_DETAILS[option.value];

                return (
                  <div
                    key={option.value}
                    className={`relative rounded-2xl border transition ${
                      active
                        ? `border-toy-purple bg-[#f4edff] ${details ? "xl:rounded-b-none xl:border-b-0 sm:max-lg:rounded-b-none sm:max-lg:border-b-0" : ""}`
                        : "border-slate-200 hover:border-[#d8c6f5]"
                    }`}
                  >
                    <label className="flex cursor-pointer items-start gap-3 p-4 max-sm:p-3 lg:p-5">
                      <input
                        type="radio"
                        name="paymentMethod"
                        value={option.value}
                        checked={active}
                        onChange={() => setPaymentMethod(option.value)}
                        className="mt-0.5 h-4 w-4 text-toy-purple focus:ring-toy-purple sm:h-[18px] sm:w-[18px]"
                      />
                      <span>
                        <span className="block text-sm font-bold text-slate-900 sm:text-[15px]">{option.label}</span>
                        <span className="block text-xs text-slate-500 sm:text-[13px]">{option.hint}</span>
                      </span>
                    </label>

                    {active && details && (
                      <div className="px-4 pb-4 max-sm:px-3 max-sm:pb-3 lg:px-5 lg:pb-5 sm:max-lg:absolute sm:max-lg:-left-px sm:max-lg:-right-px sm:max-lg:top-full sm:max-lg:z-30 sm:max-lg:rounded-b-2xl sm:max-lg:border-x sm:max-lg:border-b sm:max-lg:border-t-0 sm:max-lg:border-toy-purple sm:max-lg:bg-[#f4edff] sm:max-lg:px-5 sm:max-lg:pb-5 sm:max-lg:pt-4 sm:max-lg:shadow-lg sm:max-lg:shadow-slate-900/5 xl:absolute xl:-left-px xl:-right-px xl:top-full xl:z-30 xl:rounded-b-2xl xl:border-x xl:border-b xl:border-t-0 xl:border-toy-purple xl:bg-[#f4edff] xl:px-5 xl:pb-5 xl:pt-4 xl:shadow-lg xl:shadow-slate-900/5">
                        <div className="rounded-xl border border-[#e6d9fb] bg-white p-3 sm:p-4">
                          <p className="text-xs font-semibold leading-snug text-toy-purple sm:text-[13px]">{details.title}</p>
                          <div className="mt-1.5 space-y-0.5 text-xs font-semibold text-slate-700 sm:text-[13px]">
                            {details.lines.map((line) => (
                              <p key={line}>{line}</p>
                            ))}
                          </div>
                          <p className="mt-2 text-xs font-semibold leading-relaxed text-slate-600 sm:text-[13px]">
                            Please share the receipt of payment on WhatsApp
                          </p>
                          <a
                            href="https://wa.me/923207302842"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="mt-0.5 block whitespace-nowrap text-xs font-bold leading-relaxed text-toy-purple underline underline-offset-2 sm:text-[13px]"
                          >
                            0320-7302842
                          </a>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        </div>

        <aside className="h-fit rounded-3xl border border-[#e6d9fb] bg-[#f4edff] p-5 max-sm:min-w-0 max-sm:rounded-2xl max-sm:p-4 sm:p-6 lg:sticky lg:top-28 lg:p-7">
          <h2 className="text-lg font-black text-toy-purple max-sm:text-base sm:text-lg lg:text-xl">Your order</h2>

          <ul className="mt-4 max-h-72 space-y-3 overflow-auto pr-1">
            {items.map((item) => (
              <li key={item.productId} className="flex items-center gap-3">
                <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-slate-100 sm:h-16 sm:w-16">
                  {item.image ? (
                    <Image src={item.image} alt={item.name} fill sizes="56px" className="object-cover" />
                  ) : (
                    <div className="grid h-full place-items-center text-xl">🧸</div>
                  )}
                  <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-toy-purple px-1 text-[10px] font-bold text-white">
                    {item.quantity}
                  </span>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-slate-900 sm:text-[15px]">{item.name}</p>
                  <p className="text-xs text-slate-400 sm:text-[13px]">{formatPrice(item.price)} each</p>
                </div>
                <p className="text-sm font-bold text-slate-900 sm:text-[15px]">
                  {formatPrice(item.price * item.quantity)}
                </p>
              </li>
            ))}
          </ul>

          <div className="mt-4 border-t border-[#e6d9fb] pt-4">
            {discount ? (
              <div className="flex items-center justify-between gap-2 rounded-xl bg-emerald-50 px-3 py-2.5 text-sm">
                <span className="font-bold text-emerald-700">
                  {discount.code} applied
                </span>
                <button
                  type="button"
                  onClick={removeDiscount}
                  className="text-xs font-semibold text-emerald-700 underline"
                >
                  Remove
                </button>
              </div>
            ) : (
              <div className="flex gap-2">
                <input
                  value={discountCode}
                  onChange={(event) => setDiscountCode(event.target.value.toUpperCase())}
                  placeholder="Discount code"
                  className="min-w-0 flex-1 rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-toy-purple sm:px-3.5 sm:py-3"
                />
                <button
                  type="button"
                  onClick={applyDiscount}
                  disabled={checkingDiscount}
                  className="rounded-full bg-toy-purple px-4 py-2.5 text-xs font-bold uppercase tracking-wide text-white transition hover:bg-toy-purple/90 disabled:opacity-60 sm:px-5 sm:py-3"
                >
                  {checkingDiscount ? "…" : "Apply"}
                </button>
              </div>
            )}

            {discountMessage.text && (
              <p
                className={`mt-2 text-xs font-medium ${
                  discountMessage.type === "success" ? "text-emerald-700" : "text-rose-600"
                }`}
              >
                {discountMessage.text}
              </p>
            )}
          </div>

          <dl className="mt-4 space-y-2.5 border-t border-[#e6d9fb] pt-4 text-sm max-sm:mt-3 max-sm:space-y-2 max-sm:pt-3 max-sm:text-[13px] sm:text-sm lg:text-[15px]">
            <div className="flex justify-between text-slate-600">
              <dt>Subtotal</dt>
              <dd className="font-semibold text-slate-900">{formatPrice(subtotal)}</dd>
            </div>
            <div className="flex justify-between text-slate-600">
              <dt>Shipping</dt>
              <dd className="font-semibold text-slate-900">
                {shipping === 0 ? "Free" : formatPrice(shipping)}
              </dd>
            </div>
            {discountAmount > 0 && (
              <div className="flex justify-between text-emerald-700">
                <dt>Discount</dt>
                <dd className="font-semibold">−{formatPrice(discountAmount)}</dd>
              </div>
            )}
            <p className="rounded-2xl bg-white px-3 py-2 text-xs font-semibold text-toy-purple ring-1 ring-[#e6d9fb] max-sm:text-[11px] sm:px-3.5 sm:py-2.5 sm:text-[13px]">
              {shipping > 0
                ? `Delivery charges of ${formatPrice(shipping)} are included in the total.`
                : "Free delivery on this order."}
            </p>
            <div className="flex justify-between border-t border-[#e6d9fb] pt-3 text-base font-black text-slate-900 max-sm:pt-2 max-sm:text-sm sm:text-lg">
              <dt>Total</dt>
              <dd>{formatPrice(total)}</dd>
            </div>
          </dl>

          {error && (
            <div className="mt-3 rounded-xl bg-rose-50 px-3 py-2.5 text-sm font-medium text-rose-700">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="mt-4 w-full rounded-full bg-toy-purple px-5 py-3.5 text-xs font-bold uppercase tracking-wide text-white shadow-sm transition hover:bg-toy-purple/90 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60 sm:text-[13px] lg:py-4 lg:text-sm"
          >
            {submitting ? "Placing order…" : `Place order · ${formatPrice(total)}`}
          </button>
        </aside>
      </form>
    </div>
  );
}
