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
  FileSpreadsheet,
} from "lucide-react";
import { tendersApi, extractList, apiError } from "../../api";
import { statusBadgeClass } from "../../theme/colors";

const LIMIT = 15;

export default function Tenders() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [city, setCity] = useState("");
  const [trade, setTrade] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [showCreate, setShowCreate] = useState(false);
  const [notice, setNotice] = useState({ type: "", text: "" });

  const [form, setForm] = useState({
    title: "",
    description: "",
    siteName: "",
    city: "",
    address: "",
    state: "",
    trade: "masonry",
    workersRequired: 5,
    wagePerDay: 800,
    budgetMin: "",
    budgetMax: "",
    startDate: new Date().toISOString().slice(0, 10),
    endDate: "",
    status: "open",
  });

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ["tenders", city, trade, search, page],
    queryFn: () =>
      tendersApi.list({
        page,
        limit: LIMIT,
        ...(city.trim() ? { city: city.trim() } : {}),
        ...(trade.trim() ? { trade: trade.trim() } : {}),
        ...(search.trim() ? { search: search.trim() } : {}),
      }),
  });

  const createMutation = useMutation({
    mutationFn: (payload) => tendersApi.create(payload),
    onSuccess: () => {
      setNotice({ type: "success", text: "Tender published successfully." });
      setShowCreate(false);
      queryClient.invalidateQueries({ queryKey: ["tenders"] });
    },
    onError: (err) => setNotice({ type: "error", text: apiError(err) }),
  });

  const handleCreate = (e) => {
    e.preventDefault();
    createMutation.mutate({
      title: form.title.trim(),
      ...(form.description.trim()
        ? { description: form.description.trim() }
        : {}),
      site: {
        ...(form.siteName.trim() ? { name: form.siteName.trim() } : {}),
        ...(form.address.trim() ? { address: form.address.trim() } : {}),
        city: form.city.trim(),
        ...(form.state.trim() ? { state: form.state.trim() } : {}),
      },
      roles: [
        {
          trade: form.trade.trim(),
          workersRequired: Number(form.workersRequired) || 1,
          ...(form.wagePerDay ? { wagePerDay: Number(form.wagePerDay) } : {}),
        },
      ],
      ...(form.budgetMin ? { budgetMin: Number(form.budgetMin) } : {}),
      ...(form.budgetMax ? { budgetMax: Number(form.budgetMax) } : {}),
      startDate: form.startDate,
      ...(form.endDate ? { endDate: form.endDate } : {}),
      status: form.status,
    });
  };

  const { items, total } = extractList(data);
  const totalPages = Math.max(1, Math.ceil((total || items.length) / LIMIT));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Tenders & Bids</h1>
          <p className="text-sm text-slate-500">
            Browse active construction tenders, inspect contractor bids, award contracts, and track execution.
          </p>
        </div>
        <button
          onClick={() => setShowCreate(true)}
          className="inline-flex items-center gap-2 rounded-lg bg-[#ff7a00] px-4 py-2 text-sm font-semibold text-white hover:bg-[#e06a00]"
        >
          <Plus className="h-4 w-4" /> Create Tender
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
      <div className="grid gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search tender title..."
            className="w-full rounded-lg border border-slate-200 py-1.5 pl-9 pr-3 text-sm"
          />
        </div>
        <input
          type="text"
          value={city}
          onChange={(e) => {
            setCity(e.target.value);
            setPage(1);
          }}
          placeholder="Filter by city..."
          className="rounded-lg border border-slate-200 px-3 py-1.5 text-sm"
        />
        <input
          type="text"
          value={trade}
          onChange={(e) => {
            setTrade(e.target.value);
            setPage(1);
          }}
          placeholder="Filter by trade (e.g., masonry)..."
          className="rounded-lg border border-slate-200 px-3 py-1.5 text-sm"
        />
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        {isLoading ? (
          <div className="flex items-center justify-center py-16 text-slate-500">
            <Loader2 className="mr-2 h-5 w-5 animate-spin text-[#ff7a00]" />
            Loading tenders...
          </div>
        ) : isError ? (
          <div className="p-8 text-center text-sm text-rose-600">
            {apiError(error)}
          </div>
        ) : items.length === 0 ? (
          <div className="p-12 text-center text-sm text-slate-400">
            No tenders found.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/80">
                  <th className="px-5 py-3.5 text-[11px] font-bold uppercase text-slate-500">
                    Tender
                  </th>
                  <th className="px-5 py-3.5 text-[11px] font-bold uppercase text-slate-500">
                    Site City
                  </th>
                  <th className="px-5 py-3.5 text-[11px] font-bold uppercase text-slate-500">
                    Budget Range
                  </th>
                  <th className="px-5 py-3.5 text-[11px] font-bold uppercase text-slate-500">
                    Start Date
                  </th>
                  <th className="px-5 py-3.5 text-[11px] font-bold uppercase text-slate-500">
                    Status
                  </th>
                  <th className="px-5 py-3.5 text-center text-[11px] font-bold uppercase text-slate-500">
                    Action
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((t) => (
                  <tr key={t.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-orange-50 text-[#ff7a00]">
                          <FileSpreadsheet className="h-4 w-4" />
                        </div>
                        <div>
                          <div className="text-sm font-semibold text-slate-900">
                            {t.title}
                          </div>
                          <div className="text-xs text-slate-400">
                            {t.company?.name || "Tender"}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-600">
                      {t.site?.city || t.city || "—"}
                    </td>
                    <td className="px-5 py-3.5 text-xs font-medium text-slate-700">
                      {t.budgetMin || t.budgetMax
                        ? `₹${Number(t.budgetMin || 0).toLocaleString("en-IN")} – ₹${Number(
                            t.budgetMax || 0
                          ).toLocaleString("en-IN")}`
                        : "—"}
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-500">
                      {t.startDate
                        ? new Date(t.startDate).toLocaleDateString()
                        : "—"}
                    </td>
                    <td className="px-5 py-3.5">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${statusBadgeClass(
                          t.status
                        )}`}
                      >
                        {(t.status || "open").replace(/_/g, " ")}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-center">
                      <button
                        onClick={() => navigate(`/tenders/${t.id}`)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-[#ff7a00] hover:text-[#ff7a00]"
                      >
                        <Eye className="h-3.5 w-3.5" /> Inspect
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

      {/* Create Tender Modal */}
      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900">Create Tender</h3>
              <button
                onClick={() => setShowCreate(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              Note: Publishing a tender requires the logged-in account to have an associated verified Company profile.
            </p>
            <form onSubmit={handleCreate} className="mt-4 grid gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Title *
                </label>
                <input
                  required
                  type="text"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Description
                </label>
                <textarea
                  rows={2}
                  value={form.description}
                  onChange={(e) =>
                    setForm({ ...form, description: e.target.value })
                  }
                  className="w-full rounded-lg border border-slate-200 p-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Site Name
                </label>
                <input
                  type="text"
                  value={form.siteName}
                  onChange={(e) =>
                    setForm({ ...form, siteName: e.target.value })
                  }
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  City *
                </label>
                <input
                  required
                  type="text"
                  value={form.city}
                  onChange={(e) => setForm({ ...form, city: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Primary Trade *
                </label>
                <input
                  required
                  type="text"
                  value={form.trade}
                  onChange={(e) => setForm({ ...form, trade: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Workers Required *
                </label>
                <input
                  required
                  min={1}
                  type="number"
                  value={form.workersRequired}
                  onChange={(e) =>
                    setForm({ ...form, workersRequired: e.target.value })
                  }
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Budget Min (₹)
                </label>
                <input
                  type="number"
                  value={form.budgetMin}
                  onChange={(e) =>
                    setForm({ ...form, budgetMin: e.target.value })
                  }
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Budget Max (₹)
                </label>
                <input
                  type="number"
                  value={form.budgetMax}
                  onChange={(e) =>
                    setForm({ ...form, budgetMax: e.target.value })
                  }
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Start Date *
                </label>
                <input
                  required
                  type="date"
                  value={form.startDate}
                  onChange={(e) =>
                    setForm({ ...form, startDate: e.target.value })
                  }
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Status
                </label>
                <select
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                >
                  <option value="open">Open</option>
                  <option value="draft">Draft</option>
                </select>
              </div>
              <div className="flex justify-end gap-2 pt-2 sm:col-span-2">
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
                  className="inline-flex items-center gap-2 rounded-lg bg-[#ff7a00] px-4 py-2 text-sm font-semibold text-white hover:bg-[#e06a00]"
                >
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
