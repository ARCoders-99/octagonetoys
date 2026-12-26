"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { useCart } from "@/components/providers/CartProvider";
import CartPanel from "./CartPanel";

export default function CartDrawer() {
  const { drawerOpen, closeCart } = useCart();
  const pathname = usePathname();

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
        <CartPanel
          onNavigate={closeCart}
          onClose={closeCart}
          showViewCart
          headingId="cart-drawer-title"
        />
      </aside>
    </div>
  );
}
