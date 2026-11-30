import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Loader2,
  Plus,
  Search,
  Eye,
  Trash2,
  UserPlus,
  X,
  HardHat,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { workersApi, extractList, apiError } from "../../api";
import { statusBadgeClass } from "../../theme/colors";

const LIMIT = 15;

export default function Workers() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [tab, setTab] = useState("directory");
  const [search, setSearch] = useState("");
  const [availability, setAvailability] = useState("");
  const [page, setPage] = useState(1);
  const [notice, setNotice] = useState({ type: "", text: "" });

  const [showCreate, setShowCreate] = useState(false);
  const [createForm, setCreateForm] = useState({
    name: "",
    phone: "",
    email: "",
    city: "",
    skillsText: "",
    availability: "available",
  });

  const [showHire, setShowHire] = useState(false);
  const [hireForm, setHireForm] = useState({
    workerId: "",
    siteId: "",
    tenderId: "",
    role: "",
    dailyWage: "",
    notes: "",
  });

  const { data: listRes, isLoading: listLoading } = useQuery({
    queryKey: ["workers-list", search, availability, page],
    queryFn: () =>
      workersApi.list({
        page,
        limit: LIMIT,
        ...(search.trim() ? { search: search.trim() } : {}),
        ...(availability ? { availability } : {}),
      }),
    enabled: tab === "directory",
  });

  const { data: availRes, isLoading: availLoading } = useQuery({
    queryKey: ["workers-available", search, page],
    queryFn: () =>
      workersApi.available({
        page,
        limit: LIMIT,
        ...(search.trim() ? { search: search.trim() } : {}),
      }),
    enabled: tab === "available",
  });

  const { data: hiredRes, isLoading: hiredLoading } = useQuery({
    queryKey: ["workers-hired", page],
    queryFn: () => workersApi.hired({ page, limit: LIMIT }),
    enabled: tab === "hired",
  });

  const { data: historyRes, isLoading: historyLoading } = useQuery({
    queryKey: ["workers-history", page],
    queryFn: () => workersApi.history({ page, limit: LIMIT }),
    enabled: tab === "history",
  });

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: ["workers-list"] });
    queryClient.invalidateQueries({ queryKey: ["workers-available"] });
    queryClient.invalidateQueries({ queryKey: ["workers-hired"] });
    queryClient.invalidateQueries({ queryKey: ["workers-history"] });
  };

  const createMutation = useMutation({
    mutationFn: (payload) => workersApi.create(payload),
    onSuccess: () => {
      setNotice({ type: "success", text: "Worker added to directory." });
      setShowCreate(false);
      setCreateForm({
        name: "",
        phone: "",
        email: "",
        city: "",
        skillsText: "",
        availability: "available",
      });
      invalidateAll();
    },
    onError: (err) => setNotice({ type: "error", text: apiError(err) }),
  });

  const hireMutation = useMutation({
    mutationFn: (payload) => workersApi.hire(payload),
    onSuccess: () => {
      setNotice({ type: "success", text: "Worker hired successfully." });
      setShowHire(false);
      invalidateAll();
    },
    onError: (err) => setNotice({ type: "error", text: apiError(err) }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => workersApi.remove(id),
    onSuccess: () => {
      setNotice({ type: "success", text: "Worker removed." });
      invalidateAll();
    },
    onError: (err) => setNotice({ type: "error", text: apiError(err) }),
  });

  const terminateMutation = useMutation({
    mutationFn: ({ assignmentId, reason }) =>
      workersApi.terminateAssignment(assignmentId, { reason }),
    onSuccess: () => {
      setNotice({ type: "success", text: "Assignment terminated." });
      invalidateAll();
    },
    onError: (err) => setNotice({ type: "error", text: apiError(err) }),
  });

  const activeData =
    tab === "directory"
      ? listRes
      : tab === "available"
      ? availRes
      : tab === "hired"
      ? hiredRes
      : historyRes;
  const activeLoading =
    tab === "directory"
      ? listLoading
      : tab === "available"
      ? availLoading
      : tab === "hired"
      ? hiredLoading
      : historyLoading;

  const { items, total } = extractList(activeData);
  const totalPages = Math.max(1, Math.ceil((total || items.length) / LIMIT));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Workers & Workforce
          </h1>
          <p className="text-sm text-slate-500">
            Manage skilled worker directory, availability, active hires, and termination history.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setShowHire(true)}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:border-[#ff7a00] hover:text-[#ff7a00]"
          >
            <UserPlus className="h-4 w-4" /> Hire Worker
          </button>
          <button
            onClick={() => setShowCreate(true)}
            className="inline-flex items-center gap-2 rounded-lg bg-[#ff7a00] px-4 py-2 text-sm font-semibold text-white hover:bg-[#e06a00]"
          >
            <Plus className="h-4 w-4" /> Add Worker
          </button>
        </div>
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

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200">
        {[
          { key: "directory", label: "All Workers" },
          { key: "available", label: "Available Pool" },
          { key: "hired", label: "Hired Assignments" },
          { key: "history", label: "Hiring & Firing History" },
        ].map((t) => (
          <button
            key={t.key}
            onClick={() => {
              setTab(t.key);
              setPage(1);
            }}
            className={`border-b-2 px-4 py-2.5 text-sm font-semibold transition ${
              tab === t.key
                ? "border-[#ff7a00] text-[#ff7a00]"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Filters for Directory / Available */}
      {(tab === "directory" || tab === "available") && (
        <div className="flex flex-wrap gap-3 rounded-xl border border-slate-200 bg-white p-4">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search name, phone, city, trade..."
              className="w-full rounded-lg border border-slate-200 py-1.5 pl-9 pr-3 text-sm"
            />
          </div>
          {tab === "directory" && (
            <select
              value={availability}
              onChange={(e) => {
                setAvailability(e.target.value);
                setPage(1);
              }}
              className="rounded-lg border border-slate-200 px-3 py-1.5 text-sm"
            >
              <option value="">All Availability</option>
              <option value="available">Available</option>
              <option value="busy">Busy</option>
              <option value="on_leave">On Leave</option>
            </select>
          )}
        </div>
      )}

      {/* List */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        {activeLoading ? (
          <div className="flex items-center justify-center py-16 text-slate-500">
            <Loader2 className="mr-2 h-5 w-5 animate-spin text-[#ff7a00]" />
            Loading workforce data...
          </div>
        ) : items.length === 0 ? (
          <div className="p-12 text-center text-sm text-slate-400">
            No records found.
          </div>
        ) : tab === "directory" || tab === "available" ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/80">
                  <th className="px-5 py-3.5 text-[11px] font-bold uppercase text-slate-500">
                    Worker
                  </th>
                  <th className="px-5 py-3.5 text-[11px] font-bold uppercase text-slate-500">
                    Contact / City
                  </th>
                  <th className="px-5 py-3.5 text-[11px] font-bold uppercase text-slate-500">
                    Skills
                  </th>
                  <th className="px-5 py-3.5 text-[11px] font-bold uppercase text-slate-500">
                    Availability
                  </th>
                  <th className="px-5 py-3.5 text-center text-[11px] font-bold uppercase text-slate-500">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((w) => (
                  <tr key={w.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-50 text-amber-700">
                          <HardHat className="h-4 w-4" />
                        </div>
                        <div>
                          <div className="text-sm font-semibold text-slate-900">
                            {w.name || w.fullName || "Worker"}
                          </div>
                          <div className="text-xs text-slate-400">
                            Rating: {w.rating ?? "—"}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-600">
                      <div>{w.phone || "—"}</div>
                      <div className="text-slate-400">{w.city || "—"}</div>
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-600">
                      {Array.isArray(w.skills) && w.skills.length > 0
                        ? w.skills.join(", ")
                        : "—"}
                    </td>
                    <td className="px-5 py-3.5">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${statusBadgeClass(
                          w.availability || "available"
                        )}`}
                      >
                        {(w.availability || "available").replace(/_/g, " ")}
                      </span>
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center justify-center gap-2">
                        <button
                          onClick={() => navigate(`/workers/${w.id}`)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:border-[#ff7a00] hover:text-[#ff7a00]"
                        >
                          <Eye className="h-3.5 w-3.5" /> Profile
                        </button>
                        <button
                          onClick={() => {
                            if (window.confirm("Delete this worker profile?")) {
                              deleteMutation.mutate(w.id);
                            }
                          }}
                          className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-2.5 py-1 text-xs font-semibold text-rose-600 hover:bg-rose-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/80">
                  <th className="px-5 py-3.5 text-[11px] font-bold uppercase text-slate-500">
                    Worker / Role
                  </th>
                  <th className="px-5 py-3.5 text-[11px] font-bold uppercase text-slate-500">
                    Daily Wage
                  </th>
                  <th className="px-5 py-3.5 text-[11px] font-bold uppercase text-slate-500">
                    Status
                  </th>
                  <th className="px-5 py-3.5 text-[11px] font-bold uppercase text-slate-500">
                    Dates / Reason
                  </th>
                  <th className="px-5 py-3.5 text-center text-[11px] font-bold uppercase text-slate-500">
                    Action
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((a) => (
                  <tr key={a.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5 text-sm">
                      <div className="font-semibold text-slate-900">
                        {a.worker?.name ||
                          a.workerUser?.fullName ||
                          a.workerId ||
                          a.id}
                      </div>
                      <div className="text-xs text-slate-400">
                        Role: {a.role || "General"}
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-xs font-medium text-slate-700">
                      {a.dailyWage != null
                        ? `₹${Number(a.dailyWage).toLocaleString("en-IN")}/day`
                        : "—"}
                    </td>
                    <td className="px-5 py-3.5">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${statusBadgeClass(
                          a.status
                        )}`}
                      >
                        {(a.status || "hired").replace(/_/g, " ")}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-500">
                      <div>
                        Start:{" "}
                        {a.startDate ||
                          (a.createdAt
                            ? new Date(a.createdAt).toLocaleDateString()
                            : "—")}
                      </div>
                      {a.terminationReason && (
                        <div className="text-rose-600">
                          Reason: {a.terminationReason}
                        </div>
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-center">
                      {tab === "hired" && a.status !== "terminated" && (
                        <button
                          onClick={() => {
                            const reason = window.prompt(
                              "Enter termination reason (min 2 chars):"
                            );
                            if (reason && reason.trim().length >= 2) {
                              terminateMutation.mutate({
                                assignmentId: a.id,
                                reason: reason.trim(),
                              });
                            }
                          }}
                          className="rounded-lg border border-rose-200 px-3 py-1 text-xs font-semibold text-rose-600 hover:bg-rose-50"
                        >
                          Terminate
                        </button>
                      )}
                      {a.workerId && (
                        <button
                          onClick={() => navigate(`/workers/${a.workerId}`)}
                          className="ml-2 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700"
                        >
                          Worker
                        </button>
                      )}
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

      {/* Add Worker Modal */}
      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900">Add Worker</h3>
              <button
                onClick={() => setShowCreate(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const skills = createForm.skillsText
                  .split(",")
                  .map((s) => s.trim())
                  .filter(Boolean);
                createMutation.mutate({
                  name: createForm.name.trim(),
                  phone: createForm.phone.trim(),
                  ...(createForm.email.trim()
                    ? { email: createForm.email.trim() }
                    : {}),
                  ...(createForm.city.trim()
                    ? { city: createForm.city.trim() }
                    : {}),
                  ...(skills.length > 0 ? { skills } : {}),
                  availability: createForm.availability,
                });
              }}
              className="mt-4 space-y-3"
            >
              <input
                required
                placeholder="Full Name *"
                value={createForm.name}
                onChange={(e) =>
                  setCreateForm({ ...createForm, name: e.target.value })
                }
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
              <input
                required
                placeholder="Phone *"
                value={createForm.phone}
                onChange={(e) =>
                  setCreateForm({ ...createForm, phone: e.target.value })
                }
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
              <input
                placeholder="Email (optional)"
                type="email"
                value={createForm.email}
                onChange={(e) =>
                  setCreateForm({ ...createForm, email: e.target.value })
                }
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
              <input
                placeholder="City"
                value={createForm.city}
                onChange={(e) =>
                  setCreateForm({ ...createForm, city: e.target.value })
                }
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
              <input
                placeholder="Skills (comma-separated: mason, carpenter)"
                value={createForm.skillsText}
                onChange={(e) =>
                  setCreateForm({ ...createForm, skillsText: e.target.value })
                }
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
              <select
                value={createForm.availability}
                onChange={(e) =>
                  setCreateForm({
                    ...createForm,
                    availability: e.target.value,
                  })
                }
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              >
                <option value="available">Available</option>
                <option value="busy">Busy</option>
                <option value="on_leave">On Leave</option>
              </select>
              <div className="flex justify-end gap-2 pt-2">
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
                  className="rounded-lg bg-[#ff7a00] px-4 py-2 text-sm font-semibold text-white"
                >
                  Save Worker
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Hire Worker Modal */}
      {showHire && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900">Hire Worker</h3>
              <button
                onClick={() => setShowHire(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                hireMutation.mutate({
                  workerId: hireForm.workerId.trim(),
                  ...(hireForm.siteId.trim()
                    ? { siteId: hireForm.siteId.trim() }
                    : {}),
                  ...(hireForm.tenderId.trim()
                    ? { tenderId: hireForm.tenderId.trim() }
                    : {}),
                  ...(hireForm.role.trim()
                    ? { role: hireForm.role.trim() }
                    : {}),
                  ...(hireForm.dailyWage
                    ? { dailyWage: Number(hireForm.dailyWage) }
                    : {}),
                  ...(hireForm.notes.trim()
                    ? { notes: hireForm.notes.trim() }
                    : {}),
                });
              }}
              className="mt-4 space-y-3"
            >
              <input
                required
                placeholder="Worker UUID *"
                value={hireForm.workerId}
                onChange={(e) =>
                  setHireForm({ ...hireForm, workerId: e.target.value })
                }
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
              <input
                placeholder="Site UUID (optional)"
                value={hireForm.siteId}
                onChange={(e) =>
                  setHireForm({ ...hireForm, siteId: e.target.value })
                }
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
              <input
                placeholder="Tender UUID (optional)"
                value={hireForm.tenderId}
                onChange={(e) =>
                  setHireForm({ ...hireForm, tenderId: e.target.value })
                }
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
              <input
                placeholder="Role / Trade"
                value={hireForm.role}
                onChange={(e) =>
                  setHireForm({ ...hireForm, role: e.target.value })
                }
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
              <input
                type="number"
                placeholder="Daily Wage (₹)"
                value={hireForm.dailyWage}
                onChange={(e) =>
                  setHireForm({ ...hireForm, dailyWage: e.target.value })
                }
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
              <textarea
                rows={2}
                placeholder="Notes"
                value={hireForm.notes}
                onChange={(e) =>
                  setHireForm({ ...hireForm, notes: e.target.value })
                }
                className="w-full rounded-lg border border-slate-200 p-2 text-sm"
              />
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowHire(false)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={hireMutation.isPending}
                  className="rounded-lg bg-[#ff7a00] px-4 py-2 text-sm font-semibold text-white"
                >
                  Confirm Hire
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
