"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { useCart } from "@/components/providers/CartProvider";
import { useSettings } from "@/components/providers/SettingsProvider";

const ANNOUNCEMENTS = [
  { before: "Free ", word: "Delivery", after: " on Orders Above Rs. 3,999", color: "#4ade80" },
  { before: "", word: "Trusted", after: " by Thousands of Pakistani Families", color: "#fbd04e" },
  { before: "Easy Return & ", word: "Exchange", after: "", color: "#ff3f7f" },
];

function AnnouncementGroup({ hidden = false }) {
  return (
    <div
      className="announcement-marquee__group announcement-text"
      aria-hidden={hidden || undefined}
    >
      {ANNOUNCEMENTS.map((message) => (
        <span key={message.word} className="inline-flex shrink-0 items-center gap-3">
          <span aria-hidden="true" style={{ color: message.color }}>
            •
          </span>
          <span>
            {message.before}
            <span style={{ color: message.color }}>{message.word}</span>
            {message.after}
          </span>
        </span>
      ))}
    </div>
  );
}

function IconTruck() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      className="h-3.5 w-3.5 sm:h-4 sm:w-4"
      aria-hidden="true"
    >
      <path d="M3 6h11v9H3z" strokeLinejoin="round" />
      <path d="M14 9h4l3 3v3h-7z" strokeLinejoin="round" />
      <circle cx="7" cy="17.5" r="1.6" />
      <circle cx="17.5" cy="17.5" r="1.6" />
    </svg>
  );
}

function CapsuleAnnouncement() {
  return (
    <div className="px-2 pb-2 pt-2 sm:px-4 sm:pb-2.5 sm:pt-2.5">
      <div className="mx-auto flex max-w-[1400px] flex-wrap items-center justify-center gap-x-2 gap-y-1.5 rounded-full bg-[#7232dc] px-3 py-2 text-white sm:flex-nowrap sm:gap-x-3 sm:px-8 sm:py-2.5">
        <p className="text-center text-[11px] font-bold leading-tight sm:text-[14px]">
          Pay via <span style={{ color: "#ff3f7f" }}>JazzCash</span>,{" "}
          <span style={{ color: "#4ade80" }}>Easypaisa</span> or{" "}
          <span className="font-bold text-white">Bank Transfer</span> and get
        </p>
        <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#fbd04e] px-3 py-1 text-[10px] font-black uppercase leading-none tracking-[0.08em] text-[#1b1b3a] sm:px-4 sm:py-1.5 sm:text-[11px]">
          <IconTruck />
          Free Delivery
        </span>
      </div>
    </div>
  );
}

function BrandMark({ className = "", priority = false }) {
  return (
    <Image
      src="/brand/logo.png"
      alt="Octagonetoys"
      width={640}
      height={643}
      priority={priority}
      sizes="96px"
      className={`w-auto object-contain ${className}`}
    />
  );
}

function IconSearch({ className = "h-7 w-7" }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={className}>
      <circle cx="11" cy="11" r="7" />
      <path d="m16.5 16.5 4.5 4.5" strokeLinecap="round" />
    </svg>
  );
}

function IconUser() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-7 w-7">
      <circle cx="12" cy="7.5" r="3.8" />
      <path
        d="M4.5 20v-2.2a4.8 4.8 0 0 1 4.8-4.8h5.4a4.8 4.8 0 0 1 4.8 4.8V20H4.5Z"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function IconCart() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" className="h-7 w-7">
      <path
        d="M3.5 3.5h2l2.3 10.7a1.7 1.7 0 0 0 1.7 1.3h8a1.7 1.7 0 0 0 1.7-1.3L21 7H6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="9.5" cy="20" r="1.4" />
      <circle cx="18" cy="20" r="1.4" />
    </svg>
  );
}

function IconMenu() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" className="h-7 w-7">
      <path d="M4 7h16M4 12h16M4 17h16" strokeLinecap="round" />
    </svg>
  );
}

function IconClose() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" className="h-6 w-6">
      <path d="m6 6 12 12M18 6 6 18" strokeLinecap="round" />
    </svg>
  );
}

const MENU_LINKS = [
  { href: "/shop", label: "Shop all toys" },
  { href: "/collections", label: "Collections" },
  { href: "/shop?sort=newest", label: "New arrivals" },
  { href: "/cart", label: "Cart" },
  { href: "/account", label: "My account" },
];

const DESKTOP_LINKS = [
  { href: "/", label: "Home" },
  { href: "/shop", label: "Shop all toys" },
  { href: "/collections", label: "Collections" },
  { href: "/shop?sort=newest", label: "New arrivals" },
  { href: "/contact", label: "Contact" },
];

const AGE_LINKS = [
  { href: "/shop?age=0-1", label: "0 – 1 year", color: "#f59e0b" },
  { href: "/shop?age=1-3", label: "1 – 3 years", color: "#3b82f6" },
  { href: "/shop?age=3-6", label: "3 – 6 years", color: "#22c55e" },
  { href: "/shop?age=6-plus", label: "6+ years", color: "#a855f7" },
];

export default function Header({ collections = [] }) {
  const { count, openCart } = useCart();
  const settings = useSettings();
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const featuredCollections = collections.slice(0, 8);
  const announcementStyle = settings?.announcementStyle === "marquee" ? "marquee" : "capsule";

  // Close the drawer whenever the route changes.
  useEffect(() => {
    setMobileOpen(false);
    setSearchOpen(false);
  }, [pathname]);

  // Lock body scroll while the drawer is open.
  useEffect(() => {
    if (!mobileOpen) return;
    const original = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = original;
    };
  }, [mobileOpen]);

  return (
    <>
      <header className="sticky top-0 z-40 bg-white">
        {/* Announcement bar — admin picks one style in Settings */}
        {announcementStyle === "marquee" ? (
          <div
            className="announcement-marquee bg-toy-purple text-white"
            aria-label="Store announcements"
          >
            <AnnouncementGroup />
            <AnnouncementGroup hidden />
          </div>
        ) : (
          <div className="bg-white" aria-label="Store announcements">
            <CapsuleAnnouncement />
          </div>
        )}

        {/* Main header */}
        <div className="border-b border-slate-200">
          <div className="mx-auto flex h-[72px] max-w-[1400px] items-center gap-3 px-4 sm:h-20 sm:px-6 lg:px-8">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-slate-800 transition hover:bg-slate-100 sm:h-12 sm:w-12 lg:hidden"
              aria-label="Open menu"
              aria-expanded={mobileOpen}
            >
              <IconMenu />
            </button>

            <Link href="/" className="shrink-0" aria-label="Octagonetoys home">
              <BrandMark className="h-16 sm:h-[68px]" priority />
            </Link>

            <nav
              aria-label="Main navigation"
              className="hidden flex-1 items-center justify-center gap-1 lg:flex"
            >
              {DESKTOP_LINKS.map((link) => {
                const active =
                  link.href === "/"
                    ? pathname === "/"
                    : !link.href.includes("?") && pathname === link.href;
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    className={`rounded-full px-3.5 py-2 text-[15px] font-bold transition ${
                      active
                        ? "bg-amber-50 text-toy-orange"
                        : "text-slate-700 hover:bg-slate-50 hover:text-toy-orange"
                    }`}
                  >
                    {link.label}
                  </Link>
                );
              })}
            </nav>

            <div className="ml-auto flex items-center gap-0.5 sm:gap-1">
              <button
                type="button"
                onClick={() => setSearchOpen((open) => !open)}
                className="grid h-11 w-11 place-items-center rounded-full text-slate-800 transition hover:bg-slate-100 sm:h-12 sm:w-12"
                aria-label="Search products"
                aria-expanded={searchOpen}
              >
                <IconSearch />
              </button>

              <Link
                href="/account"
                className="grid h-11 w-11 place-items-center rounded-full text-slate-800 transition hover:bg-slate-100 sm:h-12 sm:w-12"
                aria-label="My account"
              >
                <IconUser />
              </Link>

              <button
                type="button"
                onClick={openCart}
                className="relative grid h-11 w-11 place-items-center rounded-full text-slate-800 transition hover:bg-slate-100 sm:h-12 sm:w-12"
                aria-label={`Open cart, ${count} items`}
              >
                <IconCart />
                <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-[#ff5a1f] px-1 text-[11px] font-black leading-none text-white ring-2 ring-white">
                  {count > 99 ? "99+" : count}
                </span>
              </button>
            </div>
          </div>

          {/* Expanding search panel */}
          {searchOpen && (
            <div className="border-t border-slate-100 bg-white">
              <form
                action="/shop"
                method="get"
                className="mx-auto flex max-w-[1400px] items-center gap-3 px-4 py-3 sm:px-6 lg:px-8"
              >
                <IconSearch className="h-5 w-5 text-slate-500" />
                <input
                  name="q"
                  autoFocus
                  placeholder="Search toys, blocks, RC cars…"
                  className="w-full bg-transparent text-sm outline-none placeholder:text-slate-400"
                />
                <button
                  type="submit"
                  className="rounded-full bg-toy-orange px-5 py-2 text-xs font-black uppercase tracking-wide text-white transition hover:bg-amber-600"
                >
                  Search
                </button>
              </form>
            </div>
          )}
        </div>
      </header>

      {/* Slide-out menu */}
      <div
        className={`fixed inset-0 z-50 ${mobileOpen ? "" : "pointer-events-none"}`}
        aria-hidden={!mobileOpen}
      >
        <button
          type="button"
          tabIndex={mobileOpen ? 0 : -1}
          onClick={() => setMobileOpen(false)}
          className={`absolute inset-0 bg-slate-900/50 transition-opacity duration-300 ${
            mobileOpen ? "opacity-100" : "opacity-0"
          }`}
          aria-label="Close menu"
        />
        <aside
          className={`absolute inset-y-0 left-0 flex w-[86%] max-w-sm flex-col bg-white shadow-2xl transition-transform duration-300 ${
            mobileOpen ? "translate-x-0" : "-translate-x-full"
          }`}
        >
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
            <Link href="/" onClick={() => setMobileOpen(false)} aria-label="Octagonetoys home">
              <BrandMark className="h-12" />
            </Link>
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="grid h-10 w-10 place-items-center rounded-full text-slate-700 hover:bg-slate-100"
              aria-label="Close menu"
            >
              <IconClose />
            </button>
          </div>

          <nav className="flex-1 overflow-y-auto px-5 py-5">
            <ul className="space-y-1">
              {MENU_LINKS.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    onClick={() => setMobileOpen(false)}
                    className="block rounded-xl px-3 py-2.5 text-[15px] font-bold text-slate-800 transition hover:bg-amber-50 hover:text-amber-700"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>

            <p className="mt-6 px-3 text-[11px] font-black uppercase tracking-[0.18em] text-slate-400">
              Shop by age
            </p>
            <div className="mt-2 grid grid-cols-2 gap-2">
              {AGE_LINKS.map((age) => (
                <Link
                  key={age.href}
                  href={age.href}
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50"
                >
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: age.color }}
                    aria-hidden="true"
                  />
                  {age.label}
                </Link>
              ))}
            </div>

            {featuredCollections.length > 0 && (
              <>
                <p className="mt-6 px-3 text-[11px] font-black uppercase tracking-[0.18em] text-slate-400">
                  Collections
                </p>
                <ul className="mt-2 space-y-1">
                  {featuredCollections.map((collection) => (
                    <li key={collection._id}>
                      <Link
                        href={`/collections/${collection.slug}`}
                        onClick={() => setMobileOpen(false)}
                        className="block rounded-xl px-3 py-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 hover:text-slate-900"
                      >
                        {collection.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </>
            )}

            <div className="mt-8 rounded-2xl bg-slate-50 p-4">
              <p className="text-sm font-black text-slate-900">Need a hand?</p>
              <p className="mt-1 text-xs leading-5 text-slate-500">
                We help you pick the perfect gift by age and interest.
              </p>
              <Link
                href="/shop"
                onClick={() => setMobileOpen(false)}
                className="mt-3 inline-flex rounded-full bg-toy-orange px-4 py-2 text-xs font-black uppercase tracking-wide text-white"
              >
                Start shopping
              </Link>
            </div>
          </nav>

          <div className="border-t border-slate-200 px-5 py-4">
            <Link
              href="/admin"
              onClick={() => setMobileOpen(false)}
              className="text-xs font-semibold text-slate-400 hover:text-slate-700"
            >
              Store admin
            </Link>
          </div>
        </aside>
      </div>
    </>
  );
}
