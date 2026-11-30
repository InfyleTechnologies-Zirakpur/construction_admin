import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  MapPin,
  IndianRupee,
  Layers,
  ChevronRight,
  Plus,
  X,
  Loader2,
} from "lucide-react";
import {
  projectsApi,
  contractorsApi,
  extractList,
  apiError,
} from "../../api";
import { statusBadgeClass } from "../../theme/colors";

const LIMIT = 12;
const STATUS_FILTERS = ["all", "draft", "active", "completed", "archived"];

export default function Projects() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState("all");
  const [showCreate, setShowCreate] = useState(false);
  const [notice, setNotice] = useState({ type: "", text: "" });
  const [form, setForm] = useState({
    name: "",
    location: "",
    description: "",
    contractorId: "",
    budget: "",
    contractValue: "",
    durationDays: "",
    startDate: "",
    endDate: "",
  });

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ["projects", page, statusFilter],
    queryFn: () =>
      projectsApi.list({
        page,
        limit: LIMIT,
        ...(statusFilter !== "all" ? { status: statusFilter } : {}),
      }),
  });

  const contractorsQuery = useQuery({
    queryKey: ["contractors-select"],
    queryFn: () => contractorsApi.list({ page: 1, limit: 100 }),
    enabled: showCreate,
  });

  const contractors = extractList(contractorsQuery.data).items;

  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey: ["projects"] });

  const createMutation = useMutation({
    mutationFn: (payload) => projectsApi.create(payload),
    onSuccess: () => {
      setNotice({ type: "success", text: "Project created successfully" });
      setShowCreate(false);
      setForm({
        name: "",
        location: "",
        description: "",
        contractorId: "",
        budget: "",
        contractValue: "",
        durationDays: "",
        startDate: "",
        endDate: "",
      });
      invalidate();
    },
    onError: (err) => setNotice({ type: "error", text: apiError(err) }),
  });

  const { items: projects, total } = extractList(data);
  const totalPages = Math.max(1, Math.ceil(total / LIMIT));

  const formatBudget = (budget) => {
    if (budget == null || budget === "") return "—";
    const num = Number(budget);
    if (Number.isNaN(num)) return budget;
    if (num >= 10000000) return `₹${(num / 10000000).toFixed(2)} Cr`;
    if (num >= 100000) return `₹${(num / 100000).toFixed(2)} Lakh`;
    return `₹${num.toLocaleString("en-IN")}`;
  };

  const handleCreate = (e) => {
    e.preventDefault();
    setNotice({ type: "", text: "" });
    createMutation.mutate({
      name: form.name.trim(),
      location: form.location.trim(),
      ...(form.description.trim()
        ? { description: form.description.trim() }
        : {}),
      ...(form.contractorId ? { contractorId: form.contractorId } : {}),
      ...(form.budget !== "" ? { budget: Number(form.budget) } : {}),
      ...(form.contractValue !== ""
        ? { contractValue: Number(form.contractValue) }
        : {}),
      ...(form.durationDays !== ""
        ? { durationDays: Number(form.durationDays) }
        : {}),
      ...(form.startDate ? { startDate: form.startDate } : {}),
      ...(form.endDate ? { endDate: form.endDate } : {}),
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-primary">
            Operations
          </span>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Construction Projects
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-slate-500">
            {isLoading
              ? "Loading projects..."
              : `Manage, monitor, and track ${total} construction projects`}
          </p>
        </div>

        <button
          onClick={() => setShowCreate(true)}
          className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-xs font-semibold text-white shadow-xs hover:bg-orange-600"
        >
          <Plus size={15} /> Create Project
        </button>
      </div>

      {/* Status Filter Pills */}
      <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-slate-200 bg-white p-1 shadow-xs w-fit">
        {STATUS_FILTERS.map((s) => (
          <button
            key={s}
            onClick={() => {
              setStatusFilter(s);
              setPage(1);
            }}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold capitalize transition-all ${
              statusFilter === s
                ? "bg-primary text-white shadow-xs"
                : "text-slate-600 hover:bg-slate-50"
            }`}
          >
            {s === "all" ? "All Statuses" : s}
          </button>
        ))}
      </div>

      {notice.text && (
        <div
          className={`rounded-xl border px-4 py-3 text-xs font-medium ${
            notice.type === "error"
              ? "border-red-200 bg-red-50 text-red-700"
              : "border-emerald-200 bg-emerald-50 text-emerald-700"
          }`}
        >
          {notice.text}
        </div>
      )}

      {/* Create Project Modal */}
      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 overflow-y-auto">
          <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-base font-bold text-slate-900">
                Create Construction Project
              </h2>
              <button
                onClick={() => setShowCreate(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleCreate} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Contractor *
                </label>
                <select
                  required
                  value={form.contractorId}
                  onChange={(e) =>
                    setForm({ ...form, contractorId: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-primary focus:outline-none"
                >
                  <option value="">Select contractor...</option>
                  {contractors.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.companyName} ({c.city || c.contactEmail})
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Project Name *
                  </label>
                  <input
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-primary focus:outline-none"
                    placeholder="Metro Corridor Phase 2"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Location *
                  </label>
                  <input
                    required
                    value={form.location}
                    onChange={(e) =>
                      setForm({ ...form, location: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-primary focus:outline-none"
                    placeholder="Pune, Maharashtra"
                  />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Budget (INR)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={form.budget}
                    onChange={(e) =>
                      setForm({ ...form, budget: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-primary focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Contract Value
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={form.contractValue}
                    onChange={(e) =>
                      setForm({ ...form, contractValue: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-primary focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Duration (Days)
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={form.durationDays}
                    onChange={(e) =>
                      setForm({ ...form, durationDays: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-primary focus:outline-none"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Start Date
                  </label>
                  <input
                    type="date"
                    value={form.startDate}
                    onChange={(e) =>
                      setForm({ ...form, startDate: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-primary focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    End Date
                  </label>
                  <input
                    type="date"
                    value={form.endDate}
                    onChange={(e) =>
                      setForm({ ...form, endDate: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-primary focus:outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Description
                </label>
                <textarea
                  rows={2}
                  value={form.description}
                  onChange={(e) =>
                    setForm({ ...form, description: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-primary focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreate(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createMutation.isPending}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-white hover:bg-orange-600 disabled:opacity-50"
                >
                  {createMutation.isPending && (
                    <Loader2 size={14} className="animate-spin" />
                  )}
                  Create Project
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {isError ? (
        <div className="rounded-2xl border border-red-200 bg-white p-12 text-center">
          <p className="text-sm font-semibold text-red-600">{apiError(error)}</p>
          <button
            onClick={invalidate}
            className="mt-3 rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-white hover:bg-orange-600"
          >
            Retry
          </button>
        </div>
      ) : isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {Array.from({ length: 6 }).map((_, index) => (
            <div
              key={index}
              className="h-44 animate-pulse rounded-2xl border border-slate-200 bg-white"
            />
          ))}
        </div>
      ) : projects.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-16 text-center text-xs text-slate-400">
          No projects found.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {projects.map((project) => (
            <div
              key={project.id}
              onClick={() => navigate(`/projects/${project.id}`)}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition-all hover:border-primary/40 hover:shadow-sm cursor-pointer flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between gap-3 mb-3">
                  <div className="min-w-0 flex-1">
                    <h3 className="text-base font-bold text-slate-900 truncate hover:text-primary transition-colors">
                      {project.name}
                    </h3>
                    <p className="flex items-center gap-1.5 text-xs text-slate-400 mt-1 truncate">
                      <MapPin size={13} /> {project.location || "Location not set"}
                    </p>
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold shrink-0 ${statusBadgeClass(
                      project.status
                    )}`}
                  >
                    {project.status || "active"}
                  </span>
                </div>

                <div className="rounded-xl bg-slate-50 p-3 flex items-center justify-between text-xs border border-slate-100 mt-4">
                  <span className="text-slate-500 font-medium flex items-center gap-1">
                    <IndianRupee size={13} className="text-slate-400" /> Estimated
                    Budget
                  </span>
                  <span className="font-bold text-slate-900">
                    {formatBudget(project.budget)}
                  </span>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-semibold text-primary">
                <span className="flex items-center gap-1.5">
                  <Layers size={14} /> View Details & Sites
                </span>
                <ChevronRight size={15} />
              </div>
            </div>
          ))}
        </div>
      )}

      {totalPages > 1 && (
        <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white px-5 py-3 text-xs text-slate-600 shadow-xs">
          <span>
            Showing {(page - 1) * LIMIT + 1}–{Math.min(page * LIMIT, total)} of{" "}
            {total}
          </span>
          <div className="flex gap-2">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page === 1}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold hover:bg-slate-50 disabled:opacity-40"
            >
              Previous
            </button>
            <button
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page >= totalPages}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold hover:bg-slate-50 disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
