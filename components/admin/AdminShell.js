"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useState } from "react";
import LogoutButton from "@/components/storefront/LogoutButton";
import AdminIcon from "@/components/admin/AdminIcon";
import { ToastProvider } from "@/components/admin/ToastProvider";
import {
  buttonPrimary,
  buttonSecondary,
} from "@/components/admin/ui";

const NAV_ITEMS = [
  { href: "/admin", label: "Dashboard", icon: "dashboard", exact: true },
  { href: "/admin/products", label: "Products", icon: "products" },
  { href: "/admin/collections", label: "Collections", icon: "collections" },
  { href: "/admin/categories", label: "Categories", icon: "categories" },
  { href: "/admin/inventory", label: "Inventory", icon: "inventory" },
  { href: "/admin/orders", label: "Orders", icon: "orders" },
  { href: "/admin/customers", label: "Customers", icon: "customers" },
  { href: "/admin/messages", label: "Messages", icon: "messages" },
  { href: "/admin/reviews", label: "Reviews", icon: "reviews" },
  { href: "/admin/discounts", label: "Discounts", icon: "discounts" },
  { href: "/admin/settings", label: "Settings", icon: "settings" },
];

function isActive(pathname, item) {
  if (item.exact) return pathname === item.href;
  return pathname === item.href || pathname.startsWith(`${item.href}/`);
}

export default function AdminShell({ session, children }) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  const sidebar = (
    <div className="flex h-full flex-col bg-white">
      <div className="flex items-center gap-3 border-b border-slate-200 px-5 py-4">
        <Image
          src="/brand/logo.png"
          alt="Octagonetoys"
          width={640}
          height={643}
          sizes="100px"
          className="h-10 w-auto object-contain"
        />
        <p className="text-[10px] font-medium uppercase tracking-widest text-slate-500">
          Admin
        </p>
      </div>

      <nav className="mt-3 flex-1 space-y-0.5 overflow-y-auto px-3" aria-label="Admin navigation">
        {NAV_ITEMS.map((item) => {
          const active = isActive(pathname, item);
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className={`flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition ${
                active
                  ? "bg-slate-900 text-white"
                  : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              }`}
              aria-current={active ? "page" : undefined}
            >
              <AdminIcon name={item.icon} className="h-[18px] w-[18px] shrink-0" />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-slate-200 p-3">
        <div className="rounded-md bg-slate-50 px-3 py-2.5">
          <p className="truncate text-sm font-medium text-slate-900">{session?.name || "Admin"}</p>
          <p className="truncate text-xs text-slate-500">{session?.email}</p>
        </div>
        <div className="mt-3 grid gap-2">
          <Link href="/" className={buttonSecondary}>
            View storefront
          </Link>
          <LogoutButton
            redirectTo="/admin/login"
            className={`${buttonSecondary} w-full`}
          />
        </div>
      </div>
    </div>
  );

  return (
    <ToastProvider>
      <div className="min-h-screen bg-slate-50">
        <aside className="fixed inset-y-0 left-0 z-40 hidden w-60 border-r border-slate-200 lg:block">
          {sidebar}
        </aside>

        {mobileOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <button
              type="button"
              aria-label="Close menu"
              onClick={() => setMobileOpen(false)}
              className="absolute inset-0 bg-slate-900/40"
            />
            <aside className="relative h-full w-60 border-r border-slate-200 bg-white">{sidebar}</aside>
          </div>
        )}

        <div className="lg:pl-60">
          <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-slate-200 bg-white px-4 py-3 sm:px-6">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-md p-1.5 text-slate-700 hover:bg-slate-100 lg:hidden"
              aria-label="Open admin menu"
            >
              <AdminIcon name="menu" className="h-5 w-5" />
            </button>

            <div className="flex min-w-0 flex-1 items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-medium text-slate-700">
                <span className="h-1.5 w-1.5 rounded-full bg-slate-900" />
                Store online
              </span>
              <span className="hidden truncate text-xs text-slate-500 sm:block">
                Products, orders and customers
              </span>
            </div>

            <Link href="/admin/products/new" className={buttonPrimary}>
              <AdminIcon name="plus" className="h-4 w-4" />
              New product
            </Link>
          </header>

          <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">{children}</main>
        </div>
      </div>
    </ToastProvider>
  );
}
