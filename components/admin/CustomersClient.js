"use client";

import { useCallback, useEffect, useState } from "react";
import AdminIcon from "@/components/admin/AdminIcon";
import { adminFetch } from "@/components/admin/adminFetch";
import { useAdminToast } from "@/components/admin/ToastProvider";
import {
  Badge,
  EmptyState,
  ErrorBanner,
  PageHeader,
  Spinner,
  buttonPrimary,
  buttonSecondary,
  inputClass,
} from "@/components/admin/ui";
import { formatDate, formatPrice, initials } from "@/lib/format";

export default function CustomersClient({ initialSearch = "" }) {
  const toast = useAdminToast();
  const [customers, setCustomers] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState("");
  const [search, setSearch] = useState(initialSearch);
  const [page, setPage] = useState(1);

  const load = useCallback(async (term = "", nextPage = 1) => {
    setLoading(true);
    setError("");
    try {
      const query = new URLSearchParams({ page: String(nextPage), limit: "20" });
      if (term.trim()) query.set("search", term.trim());
      const data = await adminFetch(`/api/admin/customers?${query.toString()}`);
      setCustomers(data.customers || []);
      setPagination(data.pagination || { page: 1, totalPages: 1, total: 0 });
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load(initialSearch, 1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [load]);

  const toggleActive = async (customer) => {
    setBusyId(customer._id);
    setError("");
    try {
      const data = await adminFetch(`/api/admin/customers/${customer._id}`, {
        method: "PATCH",
        body: JSON.stringify({ isActive: !customer.isActive }),
      });
      setCustomers((current) =>
        current.map((item) => (item._id === customer._id ? { ...item, ...data.customer } : item))
      );
      toast.success(customer.isActive ? "Customer disabled." : "Customer enabled.");
    } catch (requestError) {
      const message = requestError.message || "Could not update customer.";
      setError(message);
      toast.error(message);
    } finally {
      setBusyId("");
    }
  };

  const removeCustomer = async (customer) => {
    if (
      !window.confirm(
        `Delete “${customer.email}”? This is a soft delete; their past orders are kept for records.`
      )
    ) {
      return;
    }

    setBusyId(customer._id);
    setError("");
    try {
      await adminFetch(`/api/admin/customers/${customer._id}`, { method: "DELETE" });
      setCustomers((current) => current.filter((item) => item._id !== customer._id));
      setPagination((current) => ({ ...current, total: Math.max(0, current.total - 1) }));
      toast.success("Customer deleted.");
    } catch (requestError) {
      const message = requestError.message || "Could not delete customer.";
      setError(message);
      toast.error(message);
    } finally {
      setBusyId("");
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Customers"
        description="Registered customers with lifetime order counts and spend. Guest orders appear under Orders only."
      />

      <ErrorBanner message={error} onRetry={() => load(search, page)} />

      <div className="rounded-lg border border-slate-200 bg-white p-4">
        <form
          onSubmit={(event) => {
            event.preventDefault();
            setPage(1);
            load(search, 1);
          }}
          className="flex flex-wrap gap-2"
        >
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search name, email, phone…"
            className={`${inputClass} max-w-sm`}
          />
          <button type="submit" className={buttonPrimary}>
            <AdminIcon name="search" className="h-4 w-4" />
            Search
          </button>
        </form>
        <p className="mt-3 text-xs text-slate-400">
          {pagination.total} customer{pagination.total === 1 ? "" : "s"} found
        </p>
      </div>

      {loading ? (
        <Spinner label="Loading customers…" />
      ) : customers.length === 0 ? (
        <EmptyState
          icon="customers"
          title="No customers found"
          description="Customers appear here after they create an account or place a signed-in order."
        />
      ) : (
        <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-400">
                <tr>
                  <th className="px-4 py-3 font-medium">Customer</th>
                  <th className="px-4 py-3 font-medium">Joined</th>
                  <th className="px-4 py-3 font-medium">Orders</th>
                  <th className="px-4 py-3 font-medium">Total spent</th>
                  <th className="px-4 py-3 font-medium">Last order</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {customers.map((customer) => (
                  <tr key={customer._id} className="border-t border-slate-100">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-md bg-slate-100 text-xs font-semibold text-slate-800">
                          {initials(customer.name || customer.email)}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate font-medium text-slate-900">
                            {customer.name ||
                              `${customer.firstName || ""} ${customer.lastName || ""}`.trim() ||
                              "Customer"}
                          </p>
                          <p className="truncate text-xs text-slate-400">{customer.email}</p>
                          {customer.phone && <p className="text-xs text-slate-400">{customer.phone}</p>}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-slate-500">{formatDate(customer.createdAt)}</td>
                    <td className="px-4 py-3 font-semibold text-slate-700">{customer.orderCount || 0}</td>
                    <td className="px-4 py-3 font-medium text-slate-900">{formatPrice(customer.totalSpent || 0)}</td>
                    <td className="px-4 py-3 text-slate-500">
                      {customer.lastOrderAt ? formatDate(customer.lastOrderAt) : "—"}
                    </td>
                    <td className="px-4 py-3">
                      <Badge tone={customer.isActive ? "success" : "slate"}>
                        {customer.isActive ? "Active" : "Disabled"}
                      </Badge>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => toggleActive(customer)}
                          disabled={busyId === customer._id}
                          className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:border-slate-400 disabled:opacity-50"
                        >
                          <AdminIcon
                            name={customer.isActive ? "eyeOff" : "eye"}
                            className="h-3.5 w-3.5"
                          />
                          {customer.isActive ? "Disable" : "Enable"}
                        </button>
                        <button
                          type="button"
                          onClick={() => removeCustomer(customer)}
                          disabled={busyId === customer._id}
                          className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:border-slate-900 hover:text-slate-900 disabled:opacity-50"
                        >
                          <AdminIcon name="trash" className="h-3.5 w-3.5" />
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 px-4 py-3 text-sm">
            <p className="text-xs text-slate-400">
              Page {pagination.page} of {pagination.totalPages}
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  const next = Math.max(1, page - 1);
                  setPage(next);
                  load(search, next);
                }}
                disabled={pagination.page <= 1}
                className={buttonSecondary}
              >
                Previous
              </button>
              <button
                type="button"
                onClick={() => {
                  const next = Math.min(pagination.totalPages, page + 1);
                  setPage(next);
                  load(search, next);
                }}
                disabled={pagination.page >= pagination.totalPages}
                className={buttonSecondary}
              >
                Next
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
