import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  UserCog,
  CalendarCheck,
  Receipt,
  TrendingUp,
  Plus,
  Loader2,
  KeyRound,
  X,
} from "lucide-react";
import {
  siteEngineersApi,
  attendanceApi,
  expensesApi,
  projectsApi,
  reportsApi,
  extractList,
  extractData,
  apiError,
} from "../../api";
import { statusBadgeClass } from "../../theme/colors";

export default function SiteOperations() {
  const queryClient = useQueryClient();
  const [tab, setTab] = useState("engineers");
  const [notice, setNotice] = useState({ type: "", text: "" });

  const [projectId, setProjectId] = useState("");
  const [siteId, setSiteId] = useState("");

  // Engineer modals
  const [showCreateEng, setShowCreateEng] = useState(false);
  const [engForm, setEngForm] = useState({
    fullName: "",
    email: "",
    phone: "",
    password: "",
  });
  const [resetEng, setResetEng] = useState(null);
  const [newPassword, setNewPassword] = useState("");

  // Attendance & Labour forms
  const [showLabourModal, setShowLabourModal] = useState(false);
  const [labourForm, setLabourForm] = useState({
    date: new Date().toISOString().slice(0, 10),
    headcount: 1,
    category: "mason",
    dailyWage: 600,
    remarks: "",
  });

  // Expense modal
  const [showExpenseModal, setShowExpenseModal] = useState(false);
  const [expenseForm, setExpenseForm] = useState({
    date: new Date().toISOString().slice(0, 10),
    amount: "",
    category: "transport",
    description: "",
    remarks: "",
  });

  // Progress modal
  const [showProgressModal, setShowProgressModal] = useState(false);
  const [progressForm, setProgressForm] = useState({
    progressPercentage: 0,
    date: new Date().toISOString().slice(0, 10),
    milestone: "",
    remarks: "",
  });

  // Shared projects/sites for site tabs
  const { data: projectsRes } = useQuery({
    queryKey: ["ops-projects"],
    queryFn: () => projectsApi.list({ limit: 100 }),
    enabled: tab !== "engineers",
  });
  const projects = extractList(projectsRes).items;

  useEffect(() => {
    if (!projectId && projects.length > 0) setProjectId(projects[0].id);
  }, [projects, projectId]);

  const { data: sitesRes } = useQuery({
    queryKey: ["ops-sites", projectId],
    queryFn: () => projectsApi.sites(projectId),
    enabled: tab !== "engineers" && Boolean(projectId),
  });
  const sites = extractList(sitesRes).items;

  useEffect(() => {
    if (sites.length > 0 && !sites.some((s) => s.id === siteId)) {
      setSiteId(sites[0].id);
    } else if (sites.length === 0) {
      setSiteId("");
    }
  }, [sites, siteId]);

  // Engineers
  const { data: engRes, isLoading: engLoading } = useQuery({
    queryKey: ["site-engineers"],
    queryFn: () => siteEngineersApi.list(),
    enabled: tab === "engineers",
  });
  const { data: engStatsRes } = useQuery({
    queryKey: ["site-engineers-stats"],
    queryFn: () => siteEngineersApi.stats(),
    enabled: tab === "engineers",
  });

  // Attendance & Labour
  const { data: todayAttRes } = useQuery({
    queryKey: ["attendance-today"],
    queryFn: () => attendanceApi.today(),
    enabled: tab === "attendance",
  });
  const { data: siteAttRes, isLoading: attLoading } = useQuery({
    queryKey: ["site-attendance", siteId],
    queryFn: () => attendanceApi.siteAttendance(siteId),
    enabled: tab === "attendance" && Boolean(siteId),
  });
  const { data: siteLabourRes } = useQuery({
    queryKey: ["site-labour", siteId],
    queryFn: () => attendanceApi.siteLabour(siteId),
    enabled: tab === "attendance" && Boolean(siteId),
  });

  // Expenses
  const { data: expensesRes, isLoading: expLoading } = useQuery({
    queryKey: ["site-expenses", siteId],
    queryFn: () => expensesApi.listBySite(siteId),
    enabled: tab === "expenses" && Boolean(siteId),
  });

  // Progress & Daily Reports
  const { data: progressRes, isLoading: progLoading } = useQuery({
    queryKey: ["site-progress", siteId],
    queryFn: () => reportsApi.siteProgress(siteId),
    enabled: tab === "progress" && Boolean(siteId),
  });
  const { data: dailyRes } = useQuery({
    queryKey: ["site-daily-reports", siteId],
    queryFn: () => reportsApi.siteReports(siteId),
    enabled: tab === "progress" && Boolean(siteId),
  });

  // Mutations
  const createEngMutation = useMutation({
    mutationFn: (payload) => siteEngineersApi.create(payload),
    onSuccess: () => {
      setNotice({ type: "success", text: "Site engineer created." });
      setShowCreateEng(false);
      setEngForm({ fullName: "", email: "", phone: "", password: "" });
      queryClient.invalidateQueries({ queryKey: ["site-engineers"] });
      queryClient.invalidateQueries({ queryKey: ["site-engineers-stats"] });
    },
    onError: (err) => setNotice({ type: "error", text: apiError(err) }),
  });

  const resetPwdMutation = useMutation({
    mutationFn: ({ id, password }) =>
      siteEngineersApi.updatePassword(id, password),
    onSuccess: () => {
      setNotice({ type: "success", text: "Password updated." });
      setResetEng(null);
      setNewPassword("");
    },
    onError: (err) => setNotice({ type: "error", text: apiError(err) }),
  });

  const createLabourMutation = useMutation({
    mutationFn: (payload) => attendanceApi.createSiteLabour(siteId, payload),
    onSuccess: () => {
      setNotice({ type: "success", text: "Labour record logged." });
      setShowLabourModal(false);
      queryClient.invalidateQueries({ queryKey: ["site-labour", siteId] });
    },
    onError: (err) => setNotice({ type: "error", text: apiError(err) }),
  });

  const createExpenseMutation = useMutation({
    mutationFn: (payload) => expensesApi.createForSite(siteId, payload),
    onSuccess: () => {
      setNotice({ type: "success", text: "Site expense recorded." });
      setShowExpenseModal(false);
      queryClient.invalidateQueries({ queryKey: ["site-expenses", siteId] });
    },
    onError: (err) => setNotice({ type: "error", text: apiError(err) }),
  });

  const recordProgressMutation = useMutation({
    mutationFn: (payload) => reportsApi.recordProgress(siteId, payload),
    onSuccess: () => {
      setNotice({ type: "success", text: "Site progress recorded." });
      setShowProgressModal(false);
      queryClient.invalidateQueries({ queryKey: ["site-progress", siteId] });
    },
    onError: (err) => setNotice({ type: "error", text: apiError(err) }),
  });

  const engineers = extractList(engRes).items;
  const engStats = extractData(engStatsRes) || {};
  const todayAtt = extractList(todayAttRes).items;
  const siteAtt = extractList(siteAttRes).items;
  const siteLabour = extractList(siteLabourRes).items;
  const expenses = extractList(expensesRes).items;
  const progressLogs = extractList(progressRes).items;
  const dailyReports = extractList(dailyRes).items;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Site Operations</h1>
          <p className="text-sm text-slate-500">
            Manage site engineers, attendance, labour logs, site expenses, and daily construction progress.
          </p>
        </div>

        <div className="flex gap-2">
          {tab === "engineers" && (
            <button
              onClick={() => setShowCreateEng(true)}
              className="inline-flex items-center gap-2 rounded-lg bg-[#ff7a00] px-4 py-2 text-sm font-semibold text-white hover:bg-[#e06a00]"
            >
              <Plus className="h-4 w-4" /> Add Site Engineer
            </button>
          )}
          {tab === "attendance" && siteId && (
            <button
              onClick={() => setShowLabourModal(true)}
              className="inline-flex items-center gap-2 rounded-lg bg-[#ff7a00] px-4 py-2 text-sm font-semibold text-white hover:bg-[#e06a00]"
            >
              <Plus className="h-4 w-4" /> Log Labour
            </button>
          )}
          {tab === "expenses" && siteId && (
            <button
              onClick={() => setShowExpenseModal(true)}
              className="inline-flex items-center gap-2 rounded-lg bg-[#ff7a00] px-4 py-2 text-sm font-semibold text-white hover:bg-[#e06a00]"
            >
              <Plus className="h-4 w-4" /> Add Expense
            </button>
          )}
          {tab === "progress" && siteId && (
            <button
              onClick={() => setShowProgressModal(true)}
              className="inline-flex items-center gap-2 rounded-lg bg-[#ff7a00] px-4 py-2 text-sm font-semibold text-white hover:bg-[#e06a00]"
            >
              <Plus className="h-4 w-4" /> Record Progress
            </button>
          )}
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
          { key: "engineers", label: "Site Engineers", icon: UserCog },
          {
            key: "attendance",
            label: "Attendance & Labour",
            icon: CalendarCheck,
          },
          { key: "expenses", label: "Site Expenses", icon: Receipt },
          { key: "progress", label: "Progress & Daily Reports", icon: TrendingUp },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={`inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-semibold ${
                tab === t.key
                  ? "border-[#ff7a00] text-[#ff7a00]"
                  : "border-transparent text-slate-500 hover:text-slate-800"
              }`}
            >
              <Icon className="h-4 w-4" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* Site Selector for operational tabs */}
      {tab !== "engineers" && (
        <div className="grid gap-4 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-500">
              Project
            </label>
            <select
              value={projectId}
              onChange={(e) => setProjectId(e.target.value)}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            >
              <option value="">Select project...</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name || p.title}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-500">
              Site
            </label>
            <select
              value={siteId}
              onChange={(e) => setSiteId(e.target.value)}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            >
              <option value="">Select site...</option>
              {sites.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name || s.city}
                </option>
              ))}
            </select>
          </div>
        </div>
      )}

      {/* Tab 1: Engineers */}
      {tab === "engineers" && (
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <div className="text-xs font-semibold text-slate-400">
                Total Engineers
              </div>
              <div className="mt-1 text-2xl font-bold text-slate-900">
                {engStats.total ?? engineers.length}
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <div className="text-xs font-semibold text-slate-400">
                Assigned to Sites
              </div>
              <div className="mt-1 text-2xl font-bold text-emerald-600">
                {engStats.assigned ?? "—"}
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <div className="text-xs font-semibold text-slate-400">
                Active Accounts
              </div>
              <div className="mt-1 text-2xl font-bold text-[#ff7a00]">
                {engStats.active ?? engineers.filter((e) => e.isActive !== false).length}
              </div>
            </div>
          </div>

          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
            {engLoading ? (
              <div className="flex items-center justify-center py-14 text-slate-500">
                <Loader2 className="mr-2 h-5 w-5 animate-spin text-[#ff7a00]" />
                Loading site engineers...
              </div>
            ) : engineers.length === 0 ? (
              <div className="p-10 text-center text-sm text-slate-400">
                No site engineers registered.
              </div>
            ) : (
              <table className="w-full text-left">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/80">
                    <th className="px-5 py-3.5 text-[11px] font-bold uppercase text-slate-500">
                      Engineer
                    </th>
                    <th className="px-5 py-3.5 text-[11px] font-bold uppercase text-slate-500">
                      Contact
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
                  {engineers.map((eng) => (
                    <tr key={eng.id}>
                      <td className="px-5 py-3.5 text-sm font-semibold text-slate-900">
                        {eng.fullName || eng.name}
                      </td>
                      <td className="px-5 py-3.5 text-xs text-slate-600">
                        <div>{eng.email}</div>
                        <div className="text-slate-400">{eng.phone || "—"}</div>
                      </td>
                      <td className="px-5 py-3.5">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${statusBadgeClass(
                            eng.isActive === false ? "inactive" : "active"
                          )}`}
                        >
                          {eng.isActive === false ? "inactive" : "active"}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-center">
                        <button
                          onClick={() => setResetEng(eng)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-700 hover:border-[#ff7a00] hover:text-[#ff7a00]"
                        >
                          <KeyRound className="h-3.5 w-3.5" /> Reset Password
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {/* Tab 2: Attendance & Labour */}
      {tab === "attendance" && (
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <h2 className="text-base font-bold text-slate-900">
              Site Attendance ({siteId ? siteAtt.length : todayAtt.length})
            </h2>
            {attLoading ? (
              <div className="py-8 text-sm text-slate-400">Loading...</div>
            ) : (siteId ? siteAtt : todayAtt).length === 0 ? (
              <div className="py-8 text-sm text-slate-400">
                No attendance logs found.
              </div>
            ) : (
              <ul className="mt-3 divide-y divide-slate-100">
                {(siteId ? siteAtt : todayAtt).slice(0, 20).map((a) => (
                  <li
                    key={a.id}
                    className="flex items-center justify-between py-2.5 text-xs"
                  >
                    <div>
                      <div className="font-semibold text-slate-800">
                        {a.worker?.name || a.user?.fullName || a.userId || a.id}
                      </div>
                      <div className="text-slate-400">{a.date}</div>
                    </div>
                    <span
                      className={`rounded-full px-2.5 py-0.5 font-semibold capitalize ${statusBadgeClass(
                        a.status
                      )}`}
                    >
                      {(a.status || "present").replace(/_/g, " ")}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <h2 className="text-base font-bold text-slate-900">
              Site Labour Logs ({siteLabour.length})
            </h2>
            {!siteId ? (
              <div className="py-8 text-sm text-slate-400">
                Select a project & site to inspect labour logs.
              </div>
            ) : siteLabour.length === 0 ? (
              <div className="py-8 text-sm text-slate-400">
                No labour logs recorded for this site.
              </div>
            ) : (
              <ul className="mt-3 divide-y divide-slate-100">
                {siteLabour.map((l) => (
                  <li
                    key={l.id}
                    className="flex items-center justify-between py-2.5 text-xs"
                  >
                    <div>
                      <div className="font-semibold text-slate-800">
                        {l.category || "Labour"} · {l.headcount} workers
                      </div>
                      <div className="text-slate-400">{l.date}</div>
                    </div>
                    <div className="font-bold text-slate-700">
                      ₹{Number(l.dailyWage || 0).toLocaleString("en-IN")}/day
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}

      {/* Tab 3: Expenses */}
      {tab === "expenses" && (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          {!siteId ? (
            <div className="p-10 text-center text-sm text-slate-400">
              Select a project & site to view expenses.
            </div>
          ) : expLoading ? (
            <div className="flex items-center justify-center py-12 text-slate-500">
              <Loader2 className="mr-2 h-5 w-5 animate-spin text-[#ff7a00]" />
              Loading expenses...
            </div>
          ) : expenses.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-400">
              No site expenses recorded yet.
            </div>
          ) : (
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/80">
                  <th className="px-5 py-3 text-[11px] font-bold uppercase text-slate-500">
                    Date
                  </th>
                  <th className="px-5 py-3 text-[11px] font-bold uppercase text-slate-500">
                    Category
                  </th>
                  <th className="px-5 py-3 text-[11px] font-bold uppercase text-slate-500">
                    Description
                  </th>
                  <th className="px-5 py-3 text-right text-[11px] font-bold uppercase text-slate-500">
                    Amount
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {expenses.map((ex) => (
                  <tr key={ex.id}>
                    <td className="px-5 py-3 text-xs text-slate-600">
                      {ex.date}
                    </td>
                    <td className="px-5 py-3 text-xs font-semibold capitalize text-slate-800">
                      {ex.category}
                    </td>
                    <td className="px-5 py-3 text-xs text-slate-600">
                      {ex.description || ex.remarks || "—"}
                    </td>
                    <td className="px-5 py-3 text-right text-sm font-bold text-slate-900">
                      ₹{Number(ex.amount || 0).toLocaleString("en-IN")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* Tab 4: Progress & Daily Reports */}
      {tab === "progress" && (
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <h2 className="text-base font-bold text-slate-900">
              Site Progress Timeline ({progressLogs.length})
            </h2>
            {!siteId ? (
              <div className="py-8 text-sm text-slate-400">
                Select a site first.
              </div>
            ) : progLoading ? (
              <div className="py-8 text-sm text-slate-400">Loading...</div>
            ) : progressLogs.length === 0 ? (
              <div className="py-8 text-sm text-slate-400">
                No progress entries logged.
              </div>
            ) : (
              <div className="mt-3 space-y-3">
                {progressLogs.map((p, idx) => (
                  <div
                    key={p.id || idx}
                    className="rounded-lg border border-slate-100 bg-slate-50 p-3 text-xs"
                  >
                    <div className="flex justify-between font-bold text-slate-800">
                      <span>{p.milestone || p.date || "Progress Update"}</span>
                      <span className="text-[#ff7a00]">
                        {p.progressPercentage ?? 0}%
                      </span>
                    </div>
                    {p.remarks && (
                      <p className="mt-1 text-slate-600">{p.remarks}</p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <h2 className="text-base font-bold text-slate-900">
              Site Daily Reports ({dailyReports.length})
            </h2>
            {dailyReports.length === 0 ? (
              <div className="py-8 text-sm text-slate-400">
                No daily reports for this site.
              </div>
            ) : (
              <div className="mt-3 space-y-3">
                {dailyReports.map((r) => (
                  <div
                    key={r.id}
                    className="rounded-lg border border-slate-100 bg-slate-50 p-3 text-xs"
                  >
                    <div className="flex justify-between font-bold text-slate-800">
                      <span>{r.reportDate || r.date}</span>
                      <span
                        className={`rounded-full px-2 py-0.5 capitalize ${statusBadgeClass(
                          r.status
                        )}`}
                      >
                        {r.status}
                      </span>
                    </div>
                    <p className="mt-1 text-slate-600">
                      {r.summary || r.workDone || r.remarks || "—"}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Create Site Engineer Modal */}
      {showCreateEng && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900">
                Create Site Engineer
              </h3>
              <button
                onClick={() => setShowCreateEng(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                createEngMutation.mutate({
                  fullName: engForm.fullName.trim(),
                  email: engForm.email.trim(),
                  ...(engForm.phone.trim()
                    ? { phone: engForm.phone.trim() }
                    : {}),
                  password: engForm.password,
                });
              }}
              className="mt-4 space-y-3"
            >
              <input
                required
                placeholder="Full Name *"
                value={engForm.fullName}
                onChange={(e) =>
                  setEngForm({ ...engForm, fullName: e.target.value })
                }
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
              <input
                required
                type="email"
                placeholder="Email *"
                value={engForm.email}
                onChange={(e) =>
                  setEngForm({ ...engForm, email: e.target.value })
                }
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
              <input
                placeholder="Phone"
                value={engForm.phone}
                onChange={(e) =>
                  setEngForm({ ...engForm, phone: e.target.value })
                }
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
              <input
                required
                minLength={6}
                type="password"
                placeholder="Initial Password (min 6 chars) *"
                value={engForm.password}
                onChange={(e) =>
                  setEngForm({ ...engForm, password: e.target.value })
                }
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreateEng(false)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createEngMutation.isPending}
                  className="rounded-lg bg-[#ff7a00] px-4 py-2 text-sm font-semibold text-white"
                >
                  Create
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Reset Engineer Password Modal */}
      {resetEng && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl">
            <h3 className="text-lg font-bold text-slate-900">
              Reset Password — {resetEng.fullName}
            </h3>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                resetPwdMutation.mutate({
                  id: resetEng.id,
                  password: newPassword,
                });
              }}
              className="mt-4 space-y-3"
            >
              <input
                required
                minLength={6}
                type="password"
                placeholder="New Password (min 6 chars)"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setResetEng(null)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-[#ff7a00] px-4 py-2 text-sm font-semibold text-white"
                >
                  Update
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Log Labour Modal */}
      {showLabourModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <h3 className="text-lg font-bold text-slate-900">
              Log Site Labour
            </h3>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                createLabourMutation.mutate({
                  siteId,
                  date: labourForm.date,
                  headcount: Number(labourForm.headcount),
                  category: labourForm.category,
                  dailyWage: Number(labourForm.dailyWage),
                  ...(labourForm.remarks ? { remarks: labourForm.remarks } : {}),
                });
              }}
              className="mt-4 space-y-3"
            >
              <input
                required
                type="date"
                value={labourForm.date}
                onChange={(e) =>
                  setLabourForm({ ...labourForm, date: e.target.value })
                }
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
              <input
                required
                placeholder="Trade / Category (e.g., mason)"
                value={labourForm.category}
                onChange={(e) =>
                  setLabourForm({ ...labourForm, category: e.target.value })
                }
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  required
                  type="number"
                  min={1}
                  placeholder="Headcount *"
                  value={labourForm.headcount}
                  onChange={(e) =>
                    setLabourForm({ ...labourForm, headcount: e.target.value })
                  }
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                />
                <input
                  required
                  type="number"
                  min={0}
                  placeholder="Daily Wage (₹) *"
                  value={labourForm.dailyWage}
                  onChange={(e) =>
                    setLabourForm({ ...labourForm, dailyWage: e.target.value })
                  }
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowLabourModal(false)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-[#ff7a00] px-4 py-2 text-sm font-semibold text-white"
                >
                  Save
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Expense Modal */}
      {showExpenseModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <h3 className="text-lg font-bold text-slate-900">
              Record Site Expense
            </h3>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                createExpenseMutation.mutate({
                  date: expenseForm.date,
                  amount: Number(expenseForm.amount),
                  category: expenseForm.category,
                  description: expenseForm.description,
                  remarks: expenseForm.remarks,
                });
              }}
              className="mt-4 space-y-3"
            >
              <input
                required
                type="date"
                value={expenseForm.date}
                onChange={(e) =>
                  setExpenseForm({ ...expenseForm, date: e.target.value })
                }
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
              <input
                required
                placeholder="Category (e.g., transport, fuel, tools) *"
                value={expenseForm.category}
                onChange={(e) =>
                  setExpenseForm({ ...expenseForm, category: e.target.value })
                }
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
              <input
                required
                type="number"
                min={0}
                placeholder="Amount (₹) *"
                value={expenseForm.amount}
                onChange={(e) =>
                  setExpenseForm({ ...expenseForm, amount: e.target.value })
                }
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
              <textarea
                rows={2}
                placeholder="Description"
                value={expenseForm.description}
                onChange={(e) =>
                  setExpenseForm({
                    ...expenseForm,
                    description: e.target.value,
                  })
                }
                className="w-full rounded-lg border border-slate-200 p-2 text-sm"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowExpenseModal(false)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-[#ff7a00] px-4 py-2 text-sm font-semibold text-white"
                >
                  Record
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Record Progress Modal */}
      {showProgressModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <h3 className="text-lg font-bold text-slate-900">
              Record Site Progress
            </h3>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                recordProgressMutation.mutate({
                  progressPercentage: Number(progressForm.progressPercentage),
                  date: progressForm.date,
                  ...(progressForm.milestone
                    ? { milestone: progressForm.milestone }
                    : {}),
                  ...(progressForm.remarks
                    ? { remarks: progressForm.remarks }
                    : {}),
                });
              }}
              className="mt-4 space-y-3"
            >
              <input
                type="date"
                value={progressForm.date}
                onChange={(e) =>
                  setProgressForm({ ...progressForm, date: e.target.value })
                }
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
              <input
                required
                type="number"
                min={0}
                max={100}
                placeholder="Progress Percentage (0-100) *"
                value={progressForm.progressPercentage}
                onChange={(e) =>
                  setProgressForm({
                    ...progressForm,
                    progressPercentage: e.target.value,
                  })
                }
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
              <input
                placeholder="Milestone (optional)"
                value={progressForm.milestone}
                onChange={(e) =>
                  setProgressForm({
                    ...progressForm,
                    milestone: e.target.value,
                  })
                }
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
              <textarea
                rows={2}
                placeholder="Remarks"
                value={progressForm.remarks}
                onChange={(e) =>
                  setProgressForm({ ...progressForm, remarks: e.target.value })
                }
                className="w-full rounded-lg border border-slate-200 p-2 text-sm"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowProgressModal(false)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-[#ff7a00] px-4 py-2 text-sm font-semibold text-white"
                >
                  Save
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
