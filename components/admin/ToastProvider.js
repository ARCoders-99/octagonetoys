"use client";

import { createContext, useCallback, useContext, useMemo, useRef, useState } from "react";
import AdminIcon from "@/components/admin/AdminIcon";

const ToastContext = createContext(null);

const TOAST_STYLES = {
  success: {
    wrap: "border-emerald-200 bg-emerald-50 text-emerald-900",
    icon: "text-emerald-600",
    iconName: "check",
    role: "status",
  },
  error: {
    wrap: "border-red-200 bg-red-50 text-red-900",
    icon: "text-red-600",
    iconName: "alert",
    role: "alert",
  },
};

function ToastItem({ toast, onDismiss }) {
  const style = TOAST_STYLES[toast.type] || TOAST_STYLES.success;

  return (
    <div
      role={style.role}
      aria-live={toast.type === "error" ? "assertive" : "polite"}
      className={`pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-lg border px-4 py-3 shadow-lg ${style.wrap}`}
    >
      <AdminIcon name={style.iconName} className={`mt-0.5 h-4 w-4 shrink-0 ${style.icon}`} />
      <p className="min-w-0 flex-1 text-sm font-medium">{toast.message}</p>
      <button
        type="button"
        onClick={() => onDismiss(toast.id)}
        className="shrink-0 rounded p-0.5 opacity-70 transition hover:opacity-100"
        aria-label="Dismiss notification"
      >
        <AdminIcon name="close" className="h-4 w-4" />
      </button>
    </div>
  );
}

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const timers = useRef(new Map());
  const idRef = useRef(0);

  const dismiss = useCallback((id) => {
    const timer = timers.current.get(id);
    if (timer) {
      clearTimeout(timer);
      timers.current.delete(id);
    }
    setToasts((current) => current.filter((toast) => toast.id !== id));
  }, []);

  const push = useCallback((type, message, options = {}) => {
    const text = String(message || "").trim();
    if (!text) return "";

    const id = `toast_${Date.now()}_${(idRef.current += 1)}`;
    const duration = Number.isFinite(options.duration) ? options.duration : type === "error" ? 5000 : 3500;

    setToasts((current) => [...current, { id, type, message: text }]);

    if (duration > 0) {
      const timer = setTimeout(() => {
        timers.current.delete(id);
        setToasts((current) => current.filter((toast) => toast.id !== id));
      }, duration);
      timers.current.set(id, timer);
    }

    return id;
  }, []);

  const api = useMemo(
    () => ({
      success: (message, options) => push("success", message, options),
      error: (message, options) => push("error", message, options),
      dismiss,
    }),
    [dismiss, push]
  );

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div
        aria-label="Notifications"
        className="pointer-events-none fixed right-4 top-4 z-[100] flex w-[calc(100%-2rem)] max-w-sm flex-col gap-2"
      >
        {toasts.map((toast) => (
          <ToastItem key={toast.id} toast={toast} onDismiss={dismiss} />
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useAdminToast() {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error("useAdminToast must be used within ToastProvider");
  }
  return context;
}
