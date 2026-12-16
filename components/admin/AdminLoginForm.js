"use client";

import Link from "next/link";
import Image from "next/image";
import { useState } from "react";
import { useRouter } from "next/navigation";
import AdminIcon from "@/components/admin/AdminIcon";

const FEATURES = [
  "Sales dashboard and order trends",
  "Products, images and collections",
  "Order status and tracking",
  "Review moderation",
];

export default function AdminLoginForm() {
  const router = useRouter();
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const update = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  };

  const submit = async (event) => {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, mode: "admin" }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not sign you in");

      router.push("/admin");
      router.refresh();
    } catch (requestError) {
      setError(requestError.message);
      setLoading(false);
    }
  };

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="hidden bg-slate-900 p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="flex items-center gap-2">
          <Image
            src="/brand/logo.png"
            alt="Octagonetoys"
            width={640}
            height={643}
            sizes="140px"
            className="h-12 w-auto object-contain"
          />
        </div>

        <div className="max-w-md">
          <p className="text-xs font-medium uppercase tracking-[0.18em] text-slate-400">
            Store management
          </p>
          <h1 className="mt-3 text-4xl font-semibold leading-tight tracking-tight">
            Everything your store needs, in one place.
          </h1>
          <p className="mt-4 text-sm leading-7 text-slate-300">
            Manage products, orders, inventory and reviews from a single admin panel.
          </p>
          <ul className="mt-8 space-y-3 text-sm text-slate-300">
            {FEATURES.map((item) => (
              <li key={item} className="flex items-center gap-2">
                <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full border border-slate-600 text-slate-300">
                  <AdminIcon name="check" className="h-3 w-3" />
                </span>
                {item}
              </li>
            ))}
          </ul>
        </div>

        <p className="text-xs text-slate-500">© {new Date().getFullYear()} Octagonetoys</p>
      </div>

      <div className="flex items-center justify-center bg-slate-50 px-4 py-14">
        <div className="w-full max-w-md rounded-lg border border-slate-200 bg-white p-7">
          <div className="flex items-center gap-2 lg:hidden">
            <Image
              src="/brand/logo.png"
              alt="Octagonetoys"
              width={640}
              height={643}
              sizes="120px"
              className="h-12 w-auto object-contain"
            />
          </div>

          <p className="mt-4 text-xs font-medium uppercase tracking-[0.18em] text-slate-500 lg:mt-0">
            Admin access
          </p>
          <h2 className="mt-1 text-3xl font-semibold tracking-tight text-slate-900">Sign in</h2>
          <p className="mt-2 text-sm text-slate-500">Use your store admin account to continue.</p>

          {error && (
            <div className="mt-4 flex items-start gap-2 rounded-md border border-slate-300 px-3 py-2.5 text-sm text-slate-700">
              <AdminIcon name="alert" className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" />
              {error}
            </div>
          )}

          <form onSubmit={submit} className="mt-5 space-y-4">
            <label className="block text-sm">
              <span className="mb-1 block font-medium text-slate-700">Email</span>
              <input
                name="email"
                type="email"
                value={form.email}
                onChange={update}
                required
                autoComplete="email"
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none placeholder:text-slate-400 focus:border-slate-900 focus:ring-1 focus:ring-slate-900"
                placeholder="admin@store.com"
              />
            </label>
            <label className="block text-sm">
              <span className="mb-1 block font-medium text-slate-700">Password</span>
              <span className="relative block">
                <input
                  name="password"
                  type={showPassword ? "text" : "password"}
                  value={form.password}
                  onChange={update}
                  required
                  autoComplete="current-password"
                  className="w-full rounded-md border border-slate-300 py-2 pl-3 pr-11 text-sm outline-none placeholder:text-slate-400 focus:border-slate-900 focus:ring-1 focus:ring-slate-900"
                  placeholder="••••••••"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((value) => !value)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  aria-pressed={showPassword}
                  className="absolute right-1.5 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-md text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
                >
                  <AdminIcon
                    name={showPassword ? "eyeOff" : "eye"}
                    className="h-[18px] w-[18px]"
                  />
                </button>
              </span>
            </label>

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-md bg-slate-900 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-slate-800 disabled:opacity-50"
            >
              {loading ? "Signing in…" : "Enter admin panel"}
            </button>
          </form>

          <p className="mt-5 text-center text-xs text-slate-500">
            Not staff?{" "}
            <Link href="/" className="font-medium text-slate-900 underline underline-offset-2">
              Back to the store
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
