import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Loader2,
  Eye,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  Search,
} from "lucide-react";
import { applicationsApi, jobsApi, extractList, apiError } from "../../api";
import { Avatar } from "../common/SafeImage";
import { statusBadgeClass } from "../../theme/colors";

const STATUS_FILTERS = [
  { key: "all", label: "All" },
  { key: "pending", label: "Pending" },
  { key: "reviewed", label: "Reviewed" },
  { key: "shortlisted", label: "Shortlisted" },
  { key: "accepted", label: "Accepted" },
  { key: "rejected", label: "Rejected" },
];

const LIMIT = 20;

export default function Applications() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const queryClient = useQueryClient();

  const [statusFilter, setStatusFilter] = useState(
    searchParams.get("status") || "all"
  );
  const [jobId, setJobId] = useState(searchParams.get("jobId") || "");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [selectedIds, setSelectedIds] = useState([]);
  const [notice, setNotice] = useState({ type: "", text: "" });

  const { data: jobsData } = useQuery({
    queryKey: ["jobs-filter-list"],
    queryFn: () => jobsApi.list({ limit: 100 }),
  });
  const jobsList = extractList(jobsData).items;

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ["applications", statusFilter, jobId, page],
    queryFn: () =>
      applicationsApi.list({
        page,
        limit: LIMIT,
        ...(statusFilter !== "all" ? { status: statusFilter } : {}),
        ...(jobId ? { jobId } : {}),
      }),
  });

  const bulkShortlistMutation = useMutation({
    mutationFn: (ids) => applicationsApi.bulkShortlist(ids),
    onSuccess: (res) => {
      const count = res?.data?.updatedCount ?? res?.updatedCount ?? selectedIds.length;
      setNotice({
        type: "success",
        text: `Shortlisted ${count} application(s) successfully.`,
      });
      setSelectedIds([]);
      queryClient.invalidateQueries({ queryKey: ["applications"] });
    },
    onError: (err) => setNotice({ type: "error", text: apiError(err) }),
  });

  const { items: rawItems, total } = extractList(data);
  const totalPages = Math.max(1, Math.ceil((total || rawItems.length) / LIMIT));

  const items = search.trim()
    ? rawItems.filter((app) => {
        const q = search.trim().toLowerCase();
        const applicant = app.applicant || app.user || {};
        const job = app.job || {};
        return (
          (applicant.fullName || "").toLowerCase().includes(q) ||
          (applicant.email || "").toLowerCase().includes(q) ||
          (job.title || "").toLowerCase().includes(q)
        );
      })
    : rawItems;

  const toggleOne = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const toggleAll = () => {
    if (items.length === 0) return;
    const allVisibleIds = items.map((i) => i.id);
    const allSelected = allVisibleIds.every((id) => selectedIds.includes(id));
    if (allSelected) {
      setSelectedIds((prev) => prev.filter((id) => !allVisibleIds.includes(id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...allVisibleIds])));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Job Applications</h1>
          <p className="text-sm text-slate-500">
            Review candidate applications, filter by job or status, and bulk shortlist.
          </p>
        </div>

        {selectedIds.length > 0 && (
          <button
            onClick={() => bulkShortlistMutation.mutate(selectedIds)}
            disabled={bulkShortlistMutation.isPending}
            className="inline-flex items-center gap-2 rounded-lg bg-[#ff7a00] px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-[#e06a00] disabled:opacity-50"
          >
            {bulkShortlistMutation.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <CheckSquare className="h-4 w-4" />
            )}
            Bulk Shortlist ({selectedIds.length})
          </button>
        )}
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
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4">
        <div className="flex flex-wrap gap-1.5">
          {STATUS_FILTERS.map((f) => (
            <button
              key={f.key}
              onClick={() => {
                setStatusFilter(f.key);
                setPage(1);
              }}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                statusFilter === f.key
                  ? "bg-[#ff7a00] text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={jobId}
            onChange={(e) => {
              setJobId(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-700 focus:border-[#ff7a00] focus:outline-none"
          >
            <option value="">All Jobs</option>
            {jobsList.map((j) => (
              <option key={j.id} value={j.id}>
                {j.title}
              </option>
            ))}
          </select>

          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search applicant or job..."
              className="rounded-lg border border-slate-200 py-1.5 pl-9 pr-3 text-sm focus:border-[#ff7a00] focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        {isLoading ? (
          <div className="flex items-center justify-center py-16 text-slate-500">
            <Loader2 className="mr-2 h-5 w-5 animate-spin text-[#ff7a00]" />
            Loading applications...
          </div>
        ) : isError ? (
          <div className="p-8 text-center text-sm text-rose-600">
            Failed to load applications: {apiError(error)}
          </div>
        ) : items.length === 0 ? (
          <div className="p-12 text-center text-sm text-slate-400">
            No applications match the selected filters.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/80">
                  <th className="w-10 px-4 py-3.5">
                    <input
                      type="checkbox"
                      checked={
                        items.length > 0 &&
                        items.every((i) => selectedIds.includes(i.id))
                      }
                      onChange={toggleAll}
                      className="h-4 w-4 rounded border-slate-300 text-[#ff7a00] focus:ring-[#ff7a00]"
                    />
                  </th>
                  <th className="px-4 py-3.5 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    Applicant
                  </th>
                  <th className="px-4 py-3.5 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    Job Posting
                  </th>
                  <th className="px-4 py-3.5 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    Applied On
                  </th>
                  <th className="px-4 py-3.5 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    Status
                  </th>
                  <th className="px-4 py-3.5 text-center text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    Action
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((app) => {
                  const applicant = app.applicant || app.user || {};
                  const job = app.job || {};
                  const isChecked = selectedIds.includes(app.id);
                  return (
                    <tr
                      key={app.id}
                      className={`transition hover:bg-slate-50/70 ${
                        isChecked ? "bg-orange-50/40" : ""
                      }`}
                    >
                      <td className="px-4 py-3.5">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => toggleOne(app.id)}
                          className="h-4 w-4 rounded border-slate-300 text-[#ff7a00] focus:ring-[#ff7a00]"
                        />
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-3">
                          <Avatar
                            src={applicant.avatarUrl}
                            name={applicant.fullName || "Applicant"}
                            size="sm"
                          />
                          <div>
                            <div className="text-sm font-semibold text-slate-900">
                              {applicant.fullName || "Unnamed Applicant"}
                            </div>
                            <div className="text-xs text-slate-500">
                              {applicant.email || applicant.phone || "—"}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="text-sm font-medium text-slate-800">
                          {job.title || app.jobId || "—"}
                        </div>
                        <div className="text-xs text-slate-400">
                          {job.city || job.location || ""}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-500">
                        {app.createdAt
                          ? new Date(app.createdAt).toLocaleDateString()
                          : "—"}
                      </td>
                      <td className="px-4 py-3.5">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${statusBadgeClass(
                            app.status
                          )}`}
                        >
                          {(app.status || "pending").replace(/_/g, " ")}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-center">
                        <button
                          onClick={() => navigate(`/applications/${app.id}`)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-[#ff7a00] hover:text-[#ff7a00]"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          Review
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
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
    </div>
  );
}
