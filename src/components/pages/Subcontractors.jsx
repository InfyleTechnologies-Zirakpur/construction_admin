import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Loader2,
  Eye,
  Plus,
  Search,
  ChevronLeft,
  ChevronRight,
  X,
  Building,
} from "lucide-react";
import { subcontractorsApi, extractList, apiError } from "../../api";
import { statusBadgeClass } from "../../theme/colors";

const LIMIT = 15;

export default function Subcontractors() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [status, setStatus] = useState("");
  const [verificationStatus, setVerificationStatus] = useState("");
  const [isBanned, setIsBanned] = useState("");
  const [isActive, setIsActive] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [showCreate, setShowCreate] = useState(false);
  const [notice, setNotice] = useState({ type: "", text: "" });

  const [form, setForm] = useState({
    name: "",
    contactEmail: "",
    contactPhone: "",
    city: "",
    state: "",
    gstNumber: "",
    tradesText: "",
  });

  const { data, isLoading, isError, error } = useQuery({
    queryKey: [
      "subcontractors",
      status,
      verificationStatus,
      isBanned,
      isActive,
      search,
      page,
    ],
    queryFn: () =>
      subcontractorsApi.list({
        page,
        limit: LIMIT,
        ...(status ? { status } : {}),
        ...(verificationStatus ? { verificationStatus } : {}),
        ...(isBanned ? { isBanned } : {}),
        ...(isActive ? { isActive } : {}),
        ...(search.trim() ? { search: search.trim() } : {}),
      }),
  });

  const createMutation = useMutation({
    mutationFn: (payload) => subcontractorsApi.create(payload),
    onSuccess: () => {
      setNotice({ type: "success", text: "Subcontractor created successfully." });
      setShowCreate(false);
      setForm({
        name: "",
        contactEmail: "",
        contactPhone: "",
        city: "",
        state: "",
        gstNumber: "",
        tradesText: "",
      });
      queryClient.invalidateQueries({ queryKey: ["subcontractors"] });
    },
    onError: (err) => setNotice({ type: "error", text: apiError(err) }),
  });

  const handleCreate = (e) => {
    e.preventDefault();
    const trades = form.tradesText
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);
    createMutation.mutate({
      name: form.name.trim(),
      contactEmail: form.contactEmail.trim(),
      contactPhone: form.contactPhone.trim(),
      ...(form.city.trim() ? { city: form.city.trim() } : {}),
      ...(form.state.trim() ? { state: form.state.trim() } : {}),
      ...(form.gstNumber.trim() ? { gstNumber: form.gstNumber.trim() } : {}),
      ...(trades.length > 0 ? { trades } : {}),
    });
  };

  const { items, total } = extractList(data);
  const totalPages = Math.max(1, Math.ceil((total || items.length) / LIMIT));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Subcontractors</h1>
          <p className="text-sm text-slate-500">
            Manage subcontractor onboarding, KYC verification, bans, and lifecycle status.
          </p>
        </div>

        <button
          onClick={() => setShowCreate(true)}
          className="inline-flex items-center gap-2 rounded-lg bg-[#ff7a00] px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-[#e06a00]"
        >
          <Plus className="h-4 w-4" />
          Add Subcontractor
        </button>
      </div>

      {notice.text && (
        <div
          className={`rounded-lg border px-4 py-3 text-sm ${
            notice.type === "error"
              ? "border-rose-200 bg-rose-50 text-rose-700"
              : "border-emerald-200 bg-emerald-50 text-emerald-700"
          }`}
        >
          {notice.text}
        </div>
      )}

      {/* Filters */}
      <div className="grid gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-2 lg:grid-cols-5">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search name, email, city..."
            className="w-full rounded-lg border border-slate-200 py-1.5 pl-9 pr-3 text-sm focus:border-[#ff7a00] focus:outline-none"
          />
        </div>

        <select
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
          className="rounded-lg border border-slate-200 px-3 py-1.5 text-sm"
        >
          <option value="">All Account Status</option>
          <option value="pending">Pending</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
          <option value="banned">Banned</option>
          <option value="inactive">Inactive</option>
        </select>

        <select
          value={verificationStatus}
          onChange={(e) => {
            setVerificationStatus(e.target.value);
            setPage(1);
          }}
          className="rounded-lg border border-slate-200 px-3 py-1.5 text-sm"
        >
          <option value="">All Verification</option>
          <option value="pending">Pending</option>
          <option value="verified">Verified</option>
          <option value="rejected">Rejected</option>
        </select>

        <select
          value={isBanned}
          onChange={(e) => {
            setIsBanned(e.target.value);
            setPage(1);
          }}
          className="rounded-lg border border-slate-200 px-3 py-1.5 text-sm"
        >
          <option value="">Ban Filter: All</option>
          <option value="false">Not Banned</option>
          <option value="true">Banned Only</option>
        </select>

        <select
          value={isActive}
          onChange={(e) => {
            setIsActive(e.target.value);
            setPage(1);
          }}
          className="rounded-lg border border-slate-200 px-3 py-1.5 text-sm"
        >
          <option value="">Active Filter: All</option>
          <option value="true">Active Only</option>
          <option value="false">Inactive Only</option>
        </select>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        {isLoading ? (
          <div className="flex items-center justify-center py-16 text-slate-500">
            <Loader2 className="mr-2 h-5 w-5 animate-spin text-[#ff7a00]" />
            Loading subcontractors...
          </div>
        ) : isError ? (
          <div className="p-8 text-center text-sm text-rose-600">
            {apiError(error)}
          </div>
        ) : items.length === 0 ? (
          <div className="p-12 text-center text-sm text-slate-400">
            No subcontractors match the current filters.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/80">
                  <th className="px-5 py-3.5 text-[11px] font-bold uppercase text-slate-500">
                    Subcontractor
                  </th>
                  <th className="px-5 py-3.5 text-[11px] font-bold uppercase text-slate-500">
                    Contact & Location
                  </th>
                  <th className="px-5 py-3.5 text-[11px] font-bold uppercase text-slate-500">
                    Trades
                  </th>
                  <th className="px-5 py-3.5 text-[11px] font-bold uppercase text-slate-500">
                    Status / Verification
                  </th>
                  <th className="px-5 py-3.5 text-center text-[11px] font-bold uppercase text-slate-500">
                    Action
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((sub) => (
                  <tr key={sub.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-purple-50 text-purple-700">
                          <Building className="h-4 w-4" />
                        </div>
                        <div>
                          <div className="text-sm font-semibold text-slate-900">
                            {sub.name}
                          </div>
                          <div className="text-xs text-slate-400">
                            {sub.gstNumber
                              ? `GST: ${sub.gstNumber}`
                              : sub.businessType || "Subcontractor"}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-600">
                      <div>{sub.contactEmail}</div>
                      <div className="text-slate-400">
                        {sub.contactPhone}
                        {sub.city ? ` · ${sub.city}` : ""}
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-600">
                      {Array.isArray(sub.trades) && sub.trades.length > 0
                        ? sub.trades.slice(0, 3).join(", ")
                        : "—"}
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex flex-wrap gap-1.5">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${statusBadgeClass(
                            sub.isBanned ? "banned" : sub.status || "pending"
                          )}`}
                        >
                          {sub.isBanned ? "banned" : sub.status || "pending"}
                        </span>
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${statusBadgeClass(
                            sub.verificationStatus || "pending"
                          )}`}
                        >
                          {sub.verificationStatus || "pending"}
                        </span>
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-center">
                      <button
                        onClick={() => navigate(`/subcontractors/${sub.id}`)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-[#ff7a00] hover:text-[#ff7a00]"
                      >
                        <Eye className="h-3.5 w-3.5" /> Manage
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50/50 px-5 py-3 text-xs text-slate-600">
          <span>
            Page <strong>{page}</strong> of <strong>{totalPages}</strong> ({total}{" "}
            total)
          </span>
          <div className="flex items-center gap-1.5">
            <button
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 font-medium disabled:opacity-40"
            >
              <ChevronLeft className="h-3.5 w-3.5" /> Prev
            </button>
            <button
              disabled={page >= totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 font-medium disabled:opacity-40"
            >
              Next <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Create Subcontractor Modal */}
      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900">
                Create Subcontractor
              </h3>
              <button
                onClick={() => setShowCreate(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleCreate} className="mt-4 grid gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Company / Business Name *
                </label>
                <input
                  required
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Contact Email *
                </label>
                <input
                  required
                  type="email"
                  value={form.contactEmail}
                  onChange={(e) =>
                    setForm({ ...form, contactEmail: e.target.value })
                  }
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Contact Phone *
                </label>
                <input
                  required
                  type="text"
                  value={form.contactPhone}
                  onChange={(e) =>
                    setForm({ ...form, contactPhone: e.target.value })
                  }
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  City
                </label>
                <input
                  type="text"
                  value={form.city}
                  onChange={(e) => setForm({ ...form, city: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  State
                </label>
                <input
                  type="text"
                  value={form.state}
                  onChange={(e) => setForm({ ...form, state: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  GST Number
                </label>
                <input
                  type="text"
                  value={form.gstNumber}
                  onChange={(e) =>
                    setForm({ ...form, gstNumber: e.target.value })
                  }
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Trades (comma-separated)
                </label>
                <input
                  type="text"
                  value={form.tradesText}
                  onChange={(e) =>
                    setForm({ ...form, tradesText: e.target.value })
                  }
                  placeholder="masonry, electrical, plumbing"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 sm:col-span-2">
                <button
                  type="button"
                  onClick={() => setShowCreate(false)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createMutation.isPending}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#ff7a00] px-4 py-2 text-sm font-semibold text-white hover:bg-[#e06a00] disabled:opacity-50"
                >
                  {createMutation.isPending && (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  )}
                  Create
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
