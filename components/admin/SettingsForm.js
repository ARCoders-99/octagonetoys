"use client";

import { useEffect, useState } from "react";
import AdminIcon from "@/components/admin/AdminIcon";
import { adminFetch } from "@/components/admin/adminFetch";
import { useAdminToast } from "@/components/admin/ToastProvider";
import { ANNOUNCEMENT_STYLE_OPTIONS } from "@/lib/constants";
import {
  Card,
  ErrorBanner,
  Field,
  PageHeader,
  Spinner,
  buttonPrimary,
  inputClass,
} from "@/components/admin/ui";

const SOCIAL_FIELDS = [
  { name: "instagram", label: "Instagram" },
  { name: "facebook", label: "Facebook" },
  { name: "youtube", label: "YouTube" },
  { name: "tiktok", label: "TikTok" },
];

const EMPTY = {
  storeName: "",
  storeEmail: "",
  storePhone: "",
  whatsappNumber: "",
  storeAddress: "",
  shippingFeeRupees: "",
  socialLinks: { instagram: "", facebook: "", youtube: "", tiktok: "" },
  announcementStyle: "capsule",
};

const rupees = (paisa) => String(Math.round(Number(paisa) || 0) / 100);
const paisa = (value) => Math.max(0, Math.round((Number(value) || 0) * 100));

export default function SettingsForm() {
  const toast = useAdminToast();
  const [form, setForm] = useState(EMPTY);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [announcementSaving, setAnnouncementSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    let active = true;

    (async () => {
      try {
        const data = await adminFetch("/api/admin/settings");
        if (!active) return;
        const settings = data.settings || {};
        setForm({
          storeName: settings.storeName || "",
          storeEmail: settings.storeEmail || "",
          storePhone: settings.storePhone || "",
          whatsappNumber: settings.whatsappNumber || "",
          storeAddress: settings.storeAddress || "",
          shippingFeeRupees: rupees(settings.shippingFee),
          socialLinks: {
            instagram: settings.socialLinks?.instagram || "",
            facebook: settings.socialLinks?.facebook || "",
            youtube: settings.socialLinks?.youtube || "",
            tiktok: settings.socialLinks?.tiktok || "",
          },
          announcementStyle: settings.announcementStyle === "marquee" ? "marquee" : "capsule",
        });
      } catch (requestError) {
        if (active) setError(requestError.message);
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, []);

  const update = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  };

  const updateSocial = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({
      ...current,
      socialLinks: { ...current.socialLinks, [name]: value },
    }));
  };

  const buildPayload = (source) => ({
    storeName: source.storeName,
    storeEmail: source.storeEmail,
    storePhone: source.storePhone,
    whatsappNumber: source.whatsappNumber,
    storeAddress: source.storeAddress,
    shippingFee: paisa(source.shippingFeeRupees),
    socialLinks: source.socialLinks,
    announcementStyle: source.announcementStyle === "marquee" ? "marquee" : "capsule",
  });

  const applySaved = (settings) => {
    setForm((current) => ({
      ...current,
      storeName: settings.storeName ?? current.storeName,
      storeEmail: settings.storeEmail ?? current.storeEmail,
      storePhone: settings.storePhone ?? current.storePhone,
      whatsappNumber: settings.whatsappNumber ?? current.whatsappNumber,
      storeAddress: settings.storeAddress ?? current.storeAddress,
      shippingFeeRupees: rupees(settings.shippingFee),
      socialLinks: {
        instagram: settings.socialLinks?.instagram || "",
        facebook: settings.socialLinks?.facebook || "",
        youtube: settings.socialLinks?.youtube || "",
        tiktok: settings.socialLinks?.tiktok || "",
      },
      announcementStyle: settings.announcementStyle === "marquee" ? "marquee" : "capsule",
    }));
  };

  const saveSettings = async (payload, successMessage) => {
    const data = await adminFetch("/api/admin/settings", {
      method: "PUT",
      body: JSON.stringify(payload),
    });
    applySaved(data.settings || {});
    setSuccess(successMessage);
    toast.success(successMessage);
    window.setTimeout(() => setSuccess(""), 4000);
    return data.settings;
  };

  const updateAnnouncement = async (event) => {
    const nextStyle = event.target.value === "marquee" ? "marquee" : "capsule";
    const previous = form.announcementStyle;
    const nextForm = { ...form, announcementStyle: nextStyle };

    setForm(nextForm);
    setAnnouncementSaving(true);
    setError("");
    setSuccess("");

    try {
      await saveSettings(
        buildPayload(nextForm),
        nextStyle === "marquee"
          ? "Announcement switched to sliding text. Refresh the storefront to see it."
          : "Announcement switched to capsule bar. Refresh the storefront to see it."
      );
    } catch (requestError) {
      setForm((current) => ({ ...current, announcementStyle: previous }));
      const message = requestError.message || "Could not update announcement style.";
      setError(message);
      toast.error(message);
    } finally {
      setAnnouncementSaving(false);
    }
  };

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    setSuccess("");

    try {
      await saveSettings(
        buildPayload(form),
        "Settings saved. Storefront pages will use the new values on the next request."
      );
    } catch (requestError) {
      const message = requestError.message || "Could not save settings.";
      setError(message);
      toast.error(message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Spinner label="Loading settings…" />;

  return (
    <form onSubmit={submit} className="space-y-6">
      <PageHeader
        title="Store settings"
        description="Brand contact details, shipping charges and social profiles. Changes apply to the storefront immediately."
      />

      <ErrorBanner message={error} />
      {success && (
        <div className="flex items-center gap-2 rounded-md border border-slate-300 bg-white px-4 py-3 text-sm text-slate-700">
          <AdminIcon name="check" className="h-4 w-4 shrink-0 text-slate-500" />
          {success}
        </div>
      )}

      <Card className="p-5">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-900">
          Brand &amp; contact
        </h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <Field label="Store name">
            <input name="storeName" value={form.storeName} onChange={update} className={inputClass} required />
          </Field>
          <Field label="Support email">
            <input
              name="storeEmail"
              type="email"
              value={form.storeEmail}
              onChange={update}
              className={inputClass}
              required
            />
          </Field>
          <Field label="Phone">
            <input name="storePhone" value={form.storePhone} onChange={update} className={inputClass} />
          </Field>
          <Field label="WhatsApp number" hint="Digits and + only. Used by the floating chat button.">
            <input
              name="whatsappNumber"
              value={form.whatsappNumber}
              onChange={update}
              className={inputClass}
              placeholder="+92 300 0000000"
            />
          </Field>
          <Field label="Address" className="sm:col-span-2">
            <input name="storeAddress" value={form.storeAddress} onChange={update} className={inputClass} />
          </Field>
        </div>
      </Card>

      <Card className="p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-900">
              Storefront announcement
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Choose the sticky bar shown at the top of every page. Only one is shown at a time.
              This saves immediately.
            </p>
          </div>
          {announcementSaving && (
            <span className="rounded-md bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">
              Saving…
            </span>
          )}
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {ANNOUNCEMENT_STYLE_OPTIONS.map((option) => {
            const active = form.announcementStyle === option.value;
            return (
              <label
                key={option.value}
                className={`flex cursor-pointer items-start gap-3 rounded-md border px-4 py-3 transition ${
                  active ? "border-slate-900 bg-slate-50" : "border-slate-200 hover:border-slate-300"
                } ${announcementSaving || saving ? "opacity-70" : ""}`}
              >
                <input
                  type="radio"
                  name="announcementStyle"
                  value={option.value}
                  checked={active}
                  onChange={updateAnnouncement}
                  disabled={announcementSaving || saving || loading}
                  className="mt-1 h-4 w-4"
                />
                <span>
                  <span className="block text-sm font-medium text-slate-900">{option.label}</span>
                  {active && !announcementSaving && (
                    <span className="mt-0.5 flex items-center gap-1 text-[11px] font-medium text-slate-700">
                      <AdminIcon name="check" className="h-3 w-3" />
                      Active on storefront
                    </span>
                  )}
                </span>
              </label>
            );
          })}
        </div>
        <p className="mt-3 text-xs text-slate-500">
          After switching, refresh the storefront page to see the change.
        </p>
      </Card>

      <Card className="p-5">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-900">Delivery fee</h2>
        <p className="mt-1 text-xs text-slate-500">
          Delivery is free when the customer pays in advance (bank transfer, JazzCash, Easypaisa or
          card). Cash on delivery pays this flat fee. Enter the amount in rupees; it is stored as
          integer paisa.
        </p>
        <div className="mt-4 max-w-xs">
          <Field label="Cash-on-delivery fee (Rs)">
            <input
              name="shippingFeeRupees"
              type="number"
              min="0"
              step="1"
              value={form.shippingFeeRupees}
              onChange={update}
              className={inputClass}
              required
            />
          </Field>
        </div>
      </Card>

      <Card className="p-5">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-900">Social profiles</h2>
        <p className="mt-1 text-xs text-slate-500">
          Leave a field empty to hide that icon in the footer.
        </p>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          {SOCIAL_FIELDS.map((network) => (
            <Field key={network.name} label={network.label}>
              <input
                name={network.name}
                value={form.socialLinks[network.name]}
                onChange={updateSocial}
                className={inputClass}
                placeholder={`https://${network.name}.com/…`}
              />
            </Field>
          ))}
        </div>
      </Card>

      <div className="flex justify-end">
        <button type="submit" disabled={saving} className={buttonPrimary}>
          <AdminIcon name="check" className="h-4 w-4" />
          {saving ? "Saving…" : "Save settings"}
        </button>
      </div>
    </form>
  );
}
