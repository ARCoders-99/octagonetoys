// Small presentational building blocks for the admin panel.

import AdminIcon from "@/components/admin/AdminIcon";

export function PageHeader({ title, description, children }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900 sm:text-[26px]">{title}</h1>
        {description && <p className="mt-1 max-w-2xl text-sm text-slate-500">{description}</p>}
      </div>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </div>
  );
}

export function Card({ children, className = "", padded = true }) {
  return (
    <div className={`rounded-lg border border-slate-200 bg-white ${padded ? "p-5" : ""} ${className}`}>
      {children}
    </div>
  );
}

const TONES = {
  slate: "border border-slate-200 bg-white text-slate-600",
  brand: "border border-slate-900 bg-slate-900 text-white",
  success: "border border-slate-300 bg-slate-50 text-slate-700",
  warning: "border border-slate-300 bg-slate-50 text-slate-700",
  danger: "border border-slate-900 bg-white text-slate-900",
  info: "border border-slate-200 bg-slate-100 text-slate-700",
};

export function Badge({ tone = "slate", children }) {
  return (
    <span className={`inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-medium ${TONES[tone] || TONES.slate}`}>
      {children}
    </span>
  );
}

export function StatusDot({ active = false, deleted = false, boxed = false, className = "" }) {
  const status = deleted ? "hidden" : active ? "active" : "inactive";
  const label = status === "active" ? "Active" : status === "inactive" ? "Not active" : "Hidden";
  const dotColor =
    status === "active" ? "bg-emerald-500" : status === "inactive" ? "bg-red-500" : "bg-slate-400";

  return (
    <span
      role="img"
      aria-label={label}
      title={label}
      className={
        boxed
          ? `inline-grid h-6 w-6 place-items-center rounded-full border border-slate-200 bg-white/90 shadow-sm ${className}`
          : `inline-grid h-5 w-5 place-items-center ${className}`
      }
    >
      <span className={`h-2 w-2 rounded-full ${dotColor}`} />
    </span>
  );
}

export function StatCard({ label, value, hint, icon, tone = "slate" }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-5">
      <div className="flex items-start justify-between gap-3">
        <p className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</p>
        {icon && (
          <span className={`grid h-8 w-8 place-items-center rounded-md ${TONES[tone] || TONES.slate}`}>
            <AdminIcon name={icon} className="h-4 w-4" />
          </span>
        )}
      </div>
      <p className="mt-3 text-2xl font-semibold tracking-tight text-slate-900">{value}</p>
      {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
    </div>
  );
}

export function EmptyState({ icon = "inbox", title, description, children }) {
  return (
    <div className="rounded-lg border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
      <div className="mx-auto grid h-11 w-11 place-items-center rounded-md border border-slate-200 bg-slate-50 text-slate-500">
        <AdminIcon name={icon} className="h-5 w-5" />
      </div>
      <h3 className="mt-4 text-base font-semibold text-slate-900">{title}</h3>
      {description && <p className="mx-auto mt-1 max-w-md text-sm text-slate-500">{description}</p>}
      {children && <div className="mt-5 flex justify-center gap-2">{children}</div>}
    </div>
  );
}

export function Spinner({ label = "Loading…" }) {
  return (
    <div className="flex items-center justify-center gap-3 rounded-lg border border-slate-200 bg-white px-6 py-14 text-sm text-slate-500">
      <span className="h-4 w-4 animate-spin rounded-full border-2 border-slate-200 border-t-slate-900" />
      {label}
    </div>
  );
}

export function ErrorBanner({ message, onRetry }) {
  if (!message) return null;
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-300 bg-white px-4 py-3 text-sm text-slate-700">
      <span className="flex items-center gap-2">
        <AdminIcon name="alert" className="h-4 w-4 shrink-0 text-slate-500" />
        {message}
      </span>
      {onRetry && (
        <button type="button" onClick={onRetry} className="text-xs font-medium text-slate-900 underline underline-offset-2">
          Try again
        </button>
      )}
    </div>
  );
}

export const inputClass =
  "w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-slate-900 focus:ring-1 focus:ring-slate-900";

export const labelClass = "mb-1 block cursor-pointer text-xs font-medium text-slate-600";

export function Field({ label, hint, children, className = "" }) {
  return (
    <label className={`block ${className}`}>
      <span className={labelClass}>{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-slate-500">{hint}</span>}
    </label>
  );
}

export const buttonPrimary =
  "inline-flex items-center justify-center gap-2 rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50";

export const buttonSecondary =
  "inline-flex items-center justify-center gap-2 rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:border-slate-400 hover:bg-slate-50 disabled:opacity-50";

export const buttonDanger =
  "inline-flex items-center justify-center gap-2 rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:border-slate-900 hover:text-slate-900 disabled:opacity-50";
