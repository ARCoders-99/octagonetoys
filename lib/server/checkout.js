// lib/server/checkout.js
// Authoritative checkout rules with no database access, so the money maths can
// be unit tested and the same logic can be shared with the discount preview.
//
// Every amount here is an integer number of paisa.

import crypto from "crypto";
import { PAYMENT_METHODS, SHIPPING_FEE } from "../constants.js";
import { effectivePrice } from "../format.js";
import { imageForSelections } from "../productMedia.js";
import { isValidObjectId } from "./validation.js";

function cleanText(value, max = 200) {
  return String(value ?? "").trim().slice(0, max);
}

function lineKey(id, variantKey) {
  return `${id}__${cleanText(variantKey, 300)}`;
}

function getVariant(product, variantKey) {
  const key = cleanText(variantKey, 300);
  if (!product?.hasVariants) return { variant: null, key: "" };
  if (!key) return { error: `Please select options for "${product.name}"` };
  const variants = Array.isArray(product.variants) ? product.variants : [];
  const variant = variants.find((v) => String(v?.key || "") === key);
  if (!variant || variant.isActive === false) {
    return { error: `The selected option for "${product.name}" is unavailable` };
  }
  return { variant, key };
}

function getLinePrice(product, variant) {
  if (variant && variant.price !== null && variant.price !== undefined && variant.price !== "") {
    const p = Number(variant.price);
    if (Number.isFinite(p) && p >= 0) return Math.round(p);
  }
  return effectivePrice(product);
}

function getLineStock(product, variant) {
  if (product?.hasVariants) return Math.max(0, Number(variant?.stock) || 0);
  return Math.max(0, Number(product?.stock) || 0);
}

function variantLabel(variant) {
  if (!variant?.selections?.length) return "";
  return variant.selections
    .map((s) => `${cleanText(s?.name, 40)}: ${cleanText(s?.value, 60)}`)
    .filter(Boolean)
    .join(" / ");
}

/** Merge duplicate ids and clamp quantities into the supported range. */
export function normalizeCartItems(rawItems) {
  if (!Array.isArray(rawItems) || rawItems.length === 0) {
    return { error: "Your cart is empty" };
  }

  const merged = new Map();
  for (const item of rawItems) {
    const id = String(item?.productId || item?._id || "");
    if (!isValidObjectId(id)) {
      return { error: "Your cart contains an invalid product" };
    }
    const variantKey = cleanText(item?.variantKey || item?.variant?.key || "", 300);
    const quantity = Math.max(1, Math.min(99, Math.round(Number(item.quantity) || 1)));
    const key = lineKey(id, variantKey);
    const existing = merged.get(key);
    if (existing) {
      existing.quantity += quantity;
    } else {
      merged.set(key, { id, quantity, variantKey });
    }
  }

  return { items: [...merged.values()] };
}

/**
 * Build trusted order lines from database products. Client prices are never
 * used: the price comes from the product/variant.
 */
export function buildOrderItems({ items = [], productMap }) {
  const orderItems = [];
  let subtotal = 0;

  for (const { id, quantity, variantKey } of items) {
    const product = productMap.get(id);
    if (!product) {
      return { error: "A product in your cart is unavailable", status: 409 };
    }

    const { variant, error } = getVariant(product, variantKey);
    if (error) return { error, status: 400 };

    const stock = getLineStock(product, variant);
    if (stock < quantity) {
      const label = variant ? `"${product.name}" (${variantLabel(variant)})` : `"${product.name}"`;
      return { error: `Only ${stock} left of ${label}`, status: 409 };
    }

    const price = getLinePrice(product, variant);
    if (!price || price <= 0) {
      return { error: `"${product.name}" does not have a valid price`, status: 409 };
    }

    subtotal += price * quantity;
    orderItems.push({
      productId: product._id,
      title: product.name,
      slug: product.slug,
      price,
      image: (variant && product.hasVariants
        ? imageForSelections(product, variant.selections)
        : "") || (variant && product.hasVariants && product.colorImages
          ? (product.colorImages || []).find((c) => c?.color === (variant.selections || []).find((s) => (product.options || []).find((o) => o.name === s.name && o.kind === "color"))?.value)?.images?.[0]?.url
          : "") || product.images?.[0]?.url || "",
      quantity,
      sku: (variant?.sku || product.sku || "").trim(),
      variantKey: variant?.key || "",
      variantLabel: variant ? variantLabel(variant) : "",
      selections: Array.isArray(variant?.selections)
        ? variant.selections.map((s) => ({ name: cleanText(s?.name, 40), value: cleanText(s?.value, 60) }))
        : [],
    });
  }

  return { items: orderItems, subtotal };
}

export function getCheckoutLineStockTarget(item) {
  // Used by checkout route to decrement stock atomically.
  if (item?.variantKey) {
    return { productId: String(item.productId || ""), variantKey: String(item.variantKey) };
  }
  return { productId: String(item.productId || item.id || ""), variantKey: "" };
}

/**
 * Check a discount against the current subtotal and return either an error
 * message or the integer paisa amount it takes off.
 */
export function evaluateDiscount({ discount, subtotal, now = new Date() } = {}) {
  if (!discount) return { error: "That discount code is not valid" };

  if (discount.startsAt && new Date(discount.startsAt) > now) {
    return { error: "This discount code is not active yet" };
  }
  if (discount.endsAt && new Date(discount.endsAt) < now) {
    return { error: "This discount code has expired" };
  }
  if (discount.usageLimit != null && discount.usedCount >= discount.usageLimit) {
    return { error: "This discount code has reached its usage limit" };
  }
  if (subtotal < Number(discount.minSubtotal || 0)) {
    return { error: "Your order does not meet the minimum spend for this code" };
  }

  const value = Number(discount.discountValue) || 0;
  const raw =
    discount.discountType === "percentage"
      ? Math.round((subtotal * Math.min(100, value)) / 100)
      : Math.min(subtotal, value);

  // A discount can never exceed the subtotal.
  return { amount: Math.max(0, Math.min(subtotal, raw)) };
}

/**
 * Delivery: free for advance payments, flat fee for cash on delivery.
 */
export function calculateShipping(settings = {}, paymentMethod = "cod") {
  if (paymentMethod && paymentMethod !== "cod") return 0;
  const fee = Number(settings.shippingFee);
  return Number.isFinite(fee) && fee >= 0 ? fee : SHIPPING_FEE;
}

export function calculateTotals({
  subtotal,
  discountAmount = 0,
  settings = {},
  paymentMethod = "cod",
}) {
  const shippingFee = calculateShipping(settings, paymentMethod);
  return {
    shippingFee,
    discountAmount,
    totalAmount: Math.max(0, subtotal + shippingFee - discountAmount),
  };
}

export function sanitizePaymentMethod(value) {
  return PAYMENT_METHODS.includes(value) ? value : "cod";
}

export function generateOrderNumber(now = new Date()) {
  const date = now.toISOString().slice(0, 10).replace(/-/g, "");
  const random = crypto.randomBytes(2).toString("hex").toUpperCase();
  return `OCT-${date}-${random}`;
}

export function validateShippingAddress(address = {}, fallbackEmail = "") {
  const fullName = String(address.fullName || "").trim();
  const phone = String(address.phone || "").trim();
  const email = String(address.email || fallbackEmail || "").trim().toLowerCase();
  const addressLine1 = String(address.addressLine1 || "").trim();
  const city = String(address.city || "").trim();

  if (!fullName) return { error: "Please enter the recipient's full name" };
  if (!phone || phone.replace(/\D/g, "").length < 7) {
    return { error: "Please enter a valid phone number" };
  }
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { error: "Please enter a valid email address for your receipt" };
  }
  if (!addressLine1) return { error: "Please enter your street address" };
  if (!city) return { error: "Please enter your city" };

  return {
    value: {
      fullName,
      phone,
      email,
      addressLine1,
      addressLine2: String(address.addressLine2 || "").trim(),
      city,
      state: String(address.state || "").trim(),
      postalCode: String(address.postalCode || "").trim(),
      country: String(address.country || "Pakistan").trim() || "Pakistan",
    },
  };
}
