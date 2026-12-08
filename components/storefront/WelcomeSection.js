"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { STORE_ADDRESS, STORE_EMAIL, STORE_PHONE } from "@/lib/constants";

const linkClass =
  "font-semibold text-toy-purple underline decoration-[#d9c8f5] decoration-2 underline-offset-2 transition hover:text-[#5a1fb0]";

const SHOP_LINKS = [
  { href: "/collections/play-houses", label: "Tent Houses & Play Houses", desc: "kids play tents and play houses" },
  { href: "/collections/kids-camera", label: "Kids Cameras", desc: "digital cameras made for little hands" },
  { href: "/collections/rc-cars", label: "Remote Control Cars", desc: "RC cars, drift cars and stunt cars" },
  { href: "/collections/educational-toys", label: "Educational & Learning Toys", desc: "Montessori, STEM and early learning toys" },
  { href: "/collections/building-blocks", label: "Building Blocks", desc: "creative construction toys" },
  { href: "/collections/kitchens-sets", label: "Kitchen Sets", desc: "pretend-play kitchens" },
  { href: "/collections/doll-houses", label: "Doll Houses", desc: "dolls and dream houses" },
  { href: "/collections/makeup-kits", label: "Makeup Kits for Girls", desc: "safe pretend beauty sets" },
  { href: "/collections/doctor-sets", label: "Doctor Sets", desc: "role-play medical kits" },
  { href: "/collections/musical-toys", label: "Musical Toys", desc: "sound and rhythm fun" },
  { href: "/collections/arts-and-crafts", label: "Arts & Crafts Kits", desc: "drawing, colouring and craft" },
  { href: "/collections/puzzles-and-games", label: "Puzzles & Games", desc: "brain-boosting family fun" },
];

const TICK_ITEMS = [
  "Cash on Delivery all over Pakistan, plus secure online payment.",
  "Free delivery on advance payment; cash on delivery adds a flat Rs 250.",
  "Orders dispatched within 1–2 working days; delivery usually 2–4 working days in major cities and 4–7 working days elsewhere.",
  "Hundreds of toys in one place – kids toys, baby toys, learning toys and gift toys.",
  "Regular sales, bundle offers and new toys added every week.",
  "Friendly customer support by phone and WhatsApp.",
];

const FAQ_ITEMS = [
  {
    q: "Do you offer Cash on Delivery on toys in Pakistan?",
    a: "Yes. You can order any toy from OctagoneToys with Cash on Delivery anywhere in Pakistan, or pay online if you prefer.",
  },
  {
    q: "How much is delivery and how long does it take?",
    a: "Delivery is free when you pay in advance (bank transfer, JazzCash or Easypaisa). Cash on delivery adds a flat Rs 250. Orders are dispatched within 1–2 working days and usually arrive in 2–4 working days in major cities and 4–7 working days elsewhere.",
  },
  {
    q: "Which toys are best for learning?",
    a: "Educational toys like building blocks, learning boards and STEM kits help children build creativity and problem-solving skills. Explore our educational toys in Pakistan to find the right fit.",
  },
  {
    q: "Do you deliver toys across Pakistan?",
    a: "Yes. We deliver to Sahiwal, Lahore, Karachi, Islamabad, Rawalpindi, Faisalabad, Multan, Peshawar, Hyderabad, Sialkot, Gujranwala, Quetta and many more cities.",
  },
];

export default function WelcomeSection() {
  const [open, setOpen] = useState(false);

  return (
    <section className="bg-white pb-5 pt-3 sm:pb-10 sm:pt-6 lg:pb-24 lg:pt-8">
      <div className="mx-auto max-w-[1000px] px-5 text-center sm:px-6 lg:px-8">
        <Image
          src="/brand/logo.png"
          alt="OctagoneToys"
          width={640}
          height={643}
          sizes="(max-width: 640px) 200px, 280px"
          className="mx-auto h-32 w-auto object-contain sm:h-40 lg:h-48"
        />

        <h2 className="mt-4 text-[26px] font-black leading-[1.15] tracking-tight text-[#1b1b3a] sm:mt-6 sm:text-4xl lg:mt-6 lg:text-[42px]">
          Welcome to OctagoneToys –{" "}
          <span className="text-toy-purple">The Best Online Toy Store in Pakistan</span>
        </h2>

        <div className="mx-auto mt-6 h-1 w-16 rounded-full bg-toy-purple" />

        <p className="mx-auto mt-6 max-w-[860px] text-left text-sm font-medium leading-7 text-slate-600 sm:text-base sm:leading-8">
          OctagoneToys is a trusted{" "}
          <Link href="/shop" className={linkClass}>
            online toy store in Pakistan
          </Link>{" "}
          for kids toys, baby toys and educational toys. Our aim is not just to sell toys — we help
          parents find toys that keep children curious, creative, active and happily away from
          screens. Shop{" "}
          <Link href="/shop" className={linkClass}>
            toys online in Pakistan
          </Link>{" "}
          at the best prices with{" "}
          <Link href="/policies/shipping-policy" className={linkClass}>
            Cash on Delivery all over Pakistan
          </Link>
          , including Sahiwal, Lahore, Karachi, Islamabad, Rawalpindi, Faisalabad, Multan, Peshawar,
          Hyderabad, Sialkot, Gujranwala and Quetta.
        </p>

        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          aria-expanded={open}
          aria-controls="welcome-more"
          className="mt-8 inline-flex items-center gap-2 rounded-full bg-toy-orange px-8 py-3.5 text-xs font-black uppercase tracking-[0.12em] text-white shadow-sm transition hover:bg-toy-orange-deep lg:py-4"
        >
          {open ? "Read less" : "Read more"}
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.4"
            aria-hidden="true"
            className={`h-4 w-4 transition-transform duration-300 ${open ? "rotate-180" : ""}`}
          >
            <path d="m6 9 6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>

        <div
          id="welcome-more"
          className={`grid text-left transition-all duration-500 ease-out ${
            open ? "mt-8 grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
          }`}
        >
          <div className="overflow-hidden">
            <div className="space-y-8">
              <div>
                <h3 className="text-xl font-extrabold tracking-tight text-[#1b1b3a] sm:text-2xl">
                  Shop Toys by Category
                </h3>
                <ul className="mt-4 grid gap-x-8 gap-y-2.5 sm:grid-cols-2">
                  {SHOP_LINKS.map((item) => (
                    <li key={item.href} className="text-sm leading-6 text-slate-600 sm:text-[15px]">
                      <Link href={item.href} className={linkClass}>
                        {item.label}
                      </Link>{" "}
                      – {item.desc}.
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <h3 className="text-xl font-extrabold tracking-tight text-[#1b1b3a] sm:text-2xl">
                  Toys for Every Age – Babies, Toddlers &amp; Kids
                </h3>
                <p className="mt-3 text-sm leading-7 text-slate-600 sm:text-[15px]">
                  Find the right toy for your child&apos;s stage:{" "}
                  <Link href="/shop?age=0-1" className={linkClass}>
                    baby toys for 0–1 years
                  </Link>
                  ,{" "}
                  <Link href="/shop?age=1-3" className={linkClass}>
                    toys for 1 to 3 year olds
                  </Link>
                  ,{" "}
                  <Link href="/shop?age=3-6" className={linkClass}>
                    toys for 3 to 6 year olds
                  </Link>{" "}
                  and{" "}
                  <Link href="/shop?age=6-plus" className={linkClass}>
                    toys for kids 6+ years
                  </Link>
                  . Shopping for a gift? Browse{" "}
                  <Link href="/collections/toy-for-boys" className={linkClass}>
                    toys for boys
                  </Link>
                  ,{" "}
                  <Link href="/collections/toy-for-girls" className={linkClass}>
                    toys for girls
                  </Link>{" "}
                  and{" "}
                  <Link href="/collections/new-born" className={linkClass}>
                    newborn baby toys
                  </Link>
                  .
                </p>
              </div>

              <div>
                <h3 className="text-xl font-extrabold tracking-tight text-[#1b1b3a] sm:text-2xl">
                  Why Parents Choose OctagoneToys
                </h3>
                <ul className="mt-4 space-y-2.5">
                  {TICK_ITEMS.map((item) => (
                    <li
                      key={item}
                      className="flex gap-2.5 text-sm leading-6 text-slate-600 sm:text-[15px]"
                    >
                      <span aria-hidden="true" className="mt-0.5 text-[#22c55e]">
                        ✔
                      </span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <h3 className="text-xl font-extrabold tracking-tight text-[#1b1b3a] sm:text-2xl">
                  Frequently Asked Questions
                </h3>
                <div className="mt-4 space-y-4">
                  {FAQ_ITEMS.map((item) => (
                    <div key={item.q}>
                      <p className="text-sm font-bold text-[#1b1b3a] sm:text-[15px]">{item.q}</p>
                      <p className="mt-1 text-sm leading-6 text-slate-600 sm:text-[15px]">{item.a}</p>
                    </div>
                  ))}
                </div>
              </div>

              <p className="border-t border-slate-200 pt-6 text-sm leading-6 text-slate-500">
                OctagoneToys – Online Toy Store, {STORE_ADDRESS}. Call{" "}
                <a href={`tel:${STORE_PHONE.replace(/\s+/g, "")}`} className={linkClass}>
                  {STORE_PHONE}
                </a>{" "}
                or email{" "}
                <a href={`mailto:${STORE_EMAIL}`} className={linkClass}>
                  {STORE_EMAIL}
                </a>
                .
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
