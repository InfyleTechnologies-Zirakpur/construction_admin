import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Loader2,
  Eye,
  Trash2,
  ChevronRight,
  ChevronLeft,
  Plus,
  Search,
  X,
  Ban,
} from "lucide-react";
import { jobsApi, extractList, apiError } from "../../api";
import DataTable from "../common/DataTable";
import { statusBadgeClass } from "../../theme/colors";

const COLUMNS = [
  { key: "title", label: "Job Title" },
  { key: "location", label: "Location" },
  { key: "pay", label: "Pay Rate" },
  { key: "category", label: "Category" },
  { key: "status", label: "Status" },
  { key: "actions", label: "Action", center: true },
];

const LIMIT = 20;

export default function Jobs() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [showCreate, setShowCreate] = useState(false);
  const [notice, setNotice] = useState({ type: "", text: "" });
  const [form, setForm] = useState({
    title: "",
    location: "",
    description: "",
    skills: "",
    compensation: "",
    workforceRequired: "1",
    projectType: "",
    experienceLevel: "",
    status: "published",
  });

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ["jobs", page, search],
    queryFn: () =>
      jobsApi.list({
        page,
        limit: LIMIT,
        ...(search.trim() ? { search: search.trim() } : {}),
      }),
  });

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ["jobs"] });

  const createMutation = useMutation({
    mutationFn: (payload) => jobsApi.create(payload),
    onSuccess: () => {
      setNotice({ type: "success", text: "Job created successfully" });
      setShowCreate(false);
      setForm({
        title: "",
        location: "",
        description: "",
        skills: "",
        compensation: "",
        workforceRequired: "1",
        projectType: "",
        experienceLevel: "",
        status: "published",
      });
      invalidate();
    },
    onError: (err) => setNotice({ type: "error", text: apiError(err) }),
  });

  const closeMutation = useMutation({
    mutationFn: (id) => jobsApi.update(id, { status: "closed" }),
    onSuccess: () => {
      setNotice({ type: "success", text: "Job closed successfully" });
      invalidate();
    },
    onError: (err) => setNotice({ type: "error", text: apiError(err) }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => jobsApi.remove(id),
    onSuccess: () => {
      setNotice({ type: "success", text: "Job closed/deleted successfully" });
      invalidate();
    },
    onError: (err) => setNotice({ type: "error", text: apiError(err) }),
  });

  const { items: jobs, total } = extractList(data);
  const totalPages = Math.max(1, Math.ceil(total / LIMIT));
  const categories = [
    "all",
    ...new Set(jobs.map((j) => j.projectType).filter(Boolean)),
  ];
  const filtered =
    category === "all"
      ? jobs
      : jobs.filter((j) => j.projectType === category);

  const onAction = (action, id) => {
    const job = jobs.find((j) => String(j.id) === String(id));
    if (!job) return;
    if (action === "moderate" || action === "view") {
      navigate(`/jobs/${job.id}`);
    } else if (action === "close") {
      closeMutation.mutate(job.id);
    } else if (
      action === "delete" &&
      window.confirm(`Close/delete "${job.title}"?`)
    ) {
      deleteMutation.mutate(job.id);
    }
  };

  const handleCreate = (e) => {
    e.preventDefault();
    createMutation.mutate({
      title: form.title.trim(),
      location: form.location.trim(),
      description: form.description.trim(),
      skills: form.skills
        ? form.skills
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean)
        : undefined,
      ...(form.compensation !== ""
        ? { compensation: Number(form.compensation) }
        : {}),
      ...(form.workforceRequired !== ""
        ? { workforceRequired: Number(form.workforceRequired) }
        : {}),
      ...(form.projectType.trim()
        ? { projectType: form.projectType.trim() }
        : {}),
      ...(form.experienceLevel.trim()
        ? { experienceLevel: form.experienceLevel.trim() }
        : {}),
      status: form.status,
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-primary">
            Workforce & Recruitment
          </span>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Job Opportunities
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-slate-500">
            {isLoading
              ? "Loading jobs..."
              : `Create, review, and moderate ${total} job postings`}
          </p>
        </div>

        <button
          onClick={() => setShowCreate(true)}
          className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-xs font-semibold text-white shadow-xs hover:bg-orange-600"
        >
          <Plus size={15} /> Create Job
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search
            size={15}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search job title or location..."
            className="w-full rounded-xl border border-slate-200 bg-white pl-9 pr-4 py-2 text-xs focus:border-primary focus:outline-none"
          />
        </div>
        <select
          className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 focus:border-primary focus:outline-none shadow-xs"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
        >
          {categories.map((c) => (
            <option key={c} value={c}>
              {c === "all" ? "All categories" : c}
            </option>
          ))}
        </select>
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

      {/* Create Job Modal */}
      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 overflow-y-auto">
          <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-base font-bold text-slate-900">
                Create Job Posting
              </h2>
              <button
                onClick={() => setShowCreate(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleCreate} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <input
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="Job Title *"
                  className="rounded-xl border border-slate-200 px-3 py-2 text-xs"
                />
                <input
                  required
                  value={form.location}
                  onChange={(e) => setForm({ ...form, location: e.target.value })}
                  placeholder="Location *"
                  className="rounded-xl border border-slate-200 px-3 py-2 text-xs"
                />
              </div>
              <textarea
                required
                rows={3}
                value={form.description}
                onChange={(e) =>
                  setForm({ ...form, description: e.target.value })
                }
                placeholder="Job Description *"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
              />
              <div className="grid grid-cols-3 gap-3">
                <input
                  type="number"
                  min="0"
                  value={form.compensation}
                  onChange={(e) =>
                    setForm({ ...form, compensation: e.target.value })
                  }
                  placeholder="Daily Pay (INR)"
                  className="rounded-xl border border-slate-200 px-3 py-2 text-xs"
                />
                <input
                  type="number"
                  min="1"
                  value={form.workforceRequired}
                  onChange={(e) =>
                    setForm({ ...form, workforceRequired: e.target.value })
                  }
                  placeholder="Workers Needed"
                  className="rounded-xl border border-slate-200 px-3 py-2 text-xs"
                />
                <select
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value })}
                  className="rounded-xl border border-slate-200 px-3 py-2 text-xs"
                >
                  <option value="published">Published</option>
                  <option value="draft">Draft</option>
                </select>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <input
                  value={form.projectType}
                  onChange={(e) =>
                    setForm({ ...form, projectType: e.target.value })
                  }
                  placeholder="Project Type / Trade"
                  className="rounded-xl border border-slate-200 px-3 py-2 text-xs"
                />
                <input
                  value={form.experienceLevel}
                  onChange={(e) =>
                    setForm({ ...form, experienceLevel: e.target.value })
                  }
                  placeholder="Experience Level"
                  className="rounded-xl border border-slate-200 px-3 py-2 text-xs"
                />
                <input
                  value={form.skills}
                  onChange={(e) => setForm({ ...form, skills: e.target.value })}
                  placeholder="Skills (comma sep)"
                  className="rounded-xl border border-slate-200 px-3 py-2 text-xs"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreate(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createMutation.isPending}
                  className="rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-white disabled:opacity-50"
                >
                  Create Job
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <div className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
        {isError ? (
          <div className="p-12 text-center">
            <p className="text-sm font-semibold text-red-600">{apiError(error)}</p>
            <button
              onClick={invalidate}
              className="mt-3 rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-white hover:bg-orange-600"
            >
              Retry
            </button>
          </div>
        ) : isLoading ? (
          <div className="flex h-64 items-center justify-center">
            <Loader2 className="h-7 w-7 animate-spin text-primary" />
          </div>
        ) : (
          <DataTable
            id="jobs-table"
            columns={COLUMNS}
            data={filtered}
            onAction={onAction}
            emptyText="No jobs found matching category."
            renderRow={(job) => (
              <tr
                key={job.id}
                onClick={() => navigate(`/jobs/${job.id}`)}
                className="transition-colors hover:bg-slate-50/70 cursor-pointer"
              >
                <td className="px-5 py-4">
                  <p className="font-semibold text-sm text-slate-900 hover:text-primary transition-colors">
                    {job.title}
                  </p>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {job.company?.name ||
                      job.subcontractor?.name ||
                      job.ownerRole ||
                      "Platform"}
                  </p>
                </td>
                <td className="px-5 py-4 text-xs text-slate-600">
                  {job.location || "—"}
                </td>
                <td className="px-5 py-4 text-xs font-medium text-slate-800">
                  {Number(job.dailyPay) > 0
                    ? `₹${job.dailyPay}/day`
                    : Number(job.compensation) > 0
                    ? `₹${job.compensation}`
                    : "—"}
                </td>
                <td className="px-5 py-4 text-xs text-slate-600">
                  {job.projectType || "—"}
                </td>
                <td className="px-5 py-4">
                  <span
                    className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${statusBadgeClass(
                      job.status
                    )}`}
                  >
                    {job.status}
                  </span>
                </td>
                <td className="px-5 py-4 text-center">
                  <div
                    className="inline-flex items-center gap-1.5"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      data-action="moderate"
                      data-id={job.id}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:border-primary hover:text-primary transition-colors"
                    >
                      <Eye size={14} className="pointer-events-none" />
                      <ChevronRight size={14} className="pointer-events-none" />
                    </button>
                    {job.status !== "closed" && (
                      <button
                        data-action="close"
                        data-id={job.id}
                        className="inline-flex items-center rounded-lg border border-amber-200 p-1.5 text-xs text-amber-700 hover:bg-amber-50"
                        title="Close Job"
                      >
                        <Ban size={14} className="pointer-events-none" />
                      </button>
                    )}
                    <button
                      data-action="delete"
                      data-id={job.id}
                      disabled={deleteMutation.isPending}
                      className="inline-flex items-center rounded-lg border border-red-200 p-1.5 text-xs text-red-600 hover:bg-red-50 disabled:opacity-50"
                      title="Delete / Close Job"
                    >
                      <Trash2 size={14} className="pointer-events-none" />
                    </button>
                  </div>
                </td>
              </tr>
            )}
          />
        )}
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white px-5 py-3 text-xs text-slate-600 shadow-xs">
          <span>
            Page {page} of {totalPages} ({total} jobs)
          </span>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page <= 1}
              className="rounded-lg border border-slate-200 p-1.5 hover:bg-slate-50 disabled:opacity-40"
            >
              <ChevronLeft size={16} />
            </button>
            <button
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page >= totalPages}
              className="rounded-lg border border-slate-200 p-1.5 hover:bg-slate-50 disabled:opacity-40"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
