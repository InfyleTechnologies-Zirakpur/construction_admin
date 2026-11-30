import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  BarChart3,
  Building2,
  MapPin,
  Download,
  Loader2,
  FileSpreadsheet,
  CheckCircle2,
  RefreshCw,
} from "lucide-react";
import {
  projectsApi,
  reportsApi,
  extractList,
  extractData,
  apiError,
} from "../../api";
import { statusBadgeClass } from "../../theme/colors";

const EXPORT_TYPES = [
  { key: "project-summary", label: "Project Summary", scope: "project" },
  { key: "project-cost", label: "Project Cost Breakdown", scope: "project" },
  { key: "labour-cost", label: "Project Labour Cost", scope: "project" },
  { key: "material-cost", label: "Project Material Cost", scope: "project" },
  { key: "expenses", label: "Project Expenses", scope: "project" },
  { key: "profitability", label: "Project Profitability", scope: "project" },
  { key: "daily-reports", label: "Project Daily Reports", scope: "project" },
  { key: "site-labour", label: "Site Labour", scope: "site" },
  { key: "site-materials", label: "Site Materials", scope: "site" },
  { key: "site-expenses", label: "Site Expenses", scope: "site" },
  { key: "site-progress", label: "Site Progress", scope: "site" },
  { key: "attendance", label: "Platform Attendance", scope: "global" },
  { key: "financial-costs", label: "Financial Costs", scope: "global" },
  {
    key: "financial-profitability",
    label: "Financial Profitability",
    scope: "global",
  },
];

const formatCurrency = (val) => {
  const num = Number(val ?? 0);
  return Number.isNaN(num) ? "₹0" : `₹${num.toLocaleString("en-IN")}`;
};

const saveBlob = (axiosRes, fallbackName) => {
  const disposition = axiosRes.headers?.["content-disposition"] || "";
  const match = disposition.match(/filename="?([^"]+)"?/i);
  const fileName = match?.[1] || fallbackName;
  const blob = new Blob([axiosRes.data], {
    type: axiosRes.headers?.["content-type"] || "application/octet-stream",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  a.click();
  URL.revokeObjectURL(url);
};

export default function Reports() {
  const queryClient = useQueryClient();
  const [tab, setTab] = useState("project");
  const [projectId, setProjectId] = useState("");
  const [siteId, setSiteId] = useState("");
  const [notice, setNotice] = useState({ type: "", text: "" });

  // Daily report review state
  const [reviewReport, setReviewReport] = useState(null);
  const [reviewForm, setReviewForm] = useState({
    status: "reviewed",
    remarks: "",
  });

  // Export job form
  const [exportForm, setExportForm] = useState({
    reportType: "attendance",
    format: "csv",
    startDate: "",
    endDate: "",
  });

  const { data: projectsData } = useQuery({
    queryKey: ["reports-projects"],
    queryFn: () => projectsApi.list({ limit: 100 }),
  });
  const projects = extractList(projectsData).items;

  useEffect(() => {
    if (!projectId && projects.length > 0) {
      setProjectId(projects[0].id);
    }
  }, [projects, projectId]);

  const { data: sitesData } = useQuery({
    queryKey: ["reports-sites", projectId],
    queryFn: () => projectsApi.sites(projectId),
    enabled: Boolean(projectId),
  });
  const sites = extractList(sitesData).items;

  useEffect(() => {
    if (sites.length > 0 && !sites.some((s) => s.id === siteId)) {
      setSiteId(sites[0].id);
    } else if (sites.length === 0) {
      setSiteId("");
    }
  }, [sites, siteId]);

  // Project Analytics Queries
  const { data: projSummaryRes, isLoading: projLoading } = useQuery({
    queryKey: ["report-proj-summary", projectId],
    queryFn: () => reportsApi.projectSummary(projectId),
    enabled: tab === "project" && Boolean(projectId),
  });
  const { data: projCostRes } = useQuery({
    queryKey: ["report-proj-cost", projectId],
    queryFn: () => reportsApi.projectCost(projectId),
    enabled: tab === "project" && Boolean(projectId),
  });
  const { data: projProfitRes } = useQuery({
    queryKey: ["report-proj-profit", projectId],
    queryFn: () => reportsApi.projectProfitability(projectId),
    enabled: tab === "project" && Boolean(projectId),
  });
  const { data: projReportsRes } = useQuery({
    queryKey: ["report-proj-daily", projectId],
    queryFn: () => reportsApi.projectReports(projectId),
    enabled: tab === "project" && Boolean(projectId),
  });

  // Site Analytics Queries
  const { data: siteLabourRes, isLoading: siteLoading } = useQuery({
    queryKey: ["report-site-labour", siteId],
    queryFn: () => reportsApi.siteLabour(siteId),
    enabled: tab === "site" && Boolean(siteId),
  });
  const { data: siteMaterialsRes } = useQuery({
    queryKey: ["report-site-materials", siteId],
    queryFn: () => reportsApi.siteMaterials(siteId),
    enabled: tab === "site" && Boolean(siteId),
  });
  const { data: siteExpensesRes } = useQuery({
    queryKey: ["report-site-expenses", siteId],
    queryFn: () => reportsApi.siteExpenses(siteId),
    enabled: tab === "site" && Boolean(siteId),
  });
  const { data: siteReportsRes } = useQuery({
    queryKey: ["report-site-daily", siteId],
    queryFn: () => reportsApi.siteReports(siteId),
    enabled: tab === "site" && Boolean(siteId),
  });

  // Platform & Financial Analytics
  const { data: opsUsersRes, isLoading: opsLoading } = useQuery({
    queryKey: ["report-ops-users"],
    queryFn: () => reportsApi.opsUsers(),
    enabled: tab === "platform",
  });
  const { data: opsCompaniesRes } = useQuery({
    queryKey: ["report-ops-companies"],
    queryFn: () => reportsApi.opsCompanies(),
    enabled: tab === "platform",
  });
  const { data: opsContractorsRes } = useQuery({
    queryKey: ["report-ops-contractors"],
    queryFn: () => reportsApi.opsContractors(),
    enabled: tab === "platform",
  });
  const { data: opsAttendanceRes } = useQuery({
    queryKey: ["report-ops-attendance"],
    queryFn: () => reportsApi.opsAttendance(),
    enabled: tab === "platform",
  });
  const { data: finCostsRes } = useQuery({
    queryKey: ["report-fin-costs"],
    queryFn: () => reportsApi.financialCosts(),
    enabled: tab === "platform",
  });
  const { data: revenueRes } = useQuery({
    queryKey: ["report-revenue"],
    queryFn: () => reportsApi.revenue(),
    enabled: tab === "platform",
  });

  // Exports
  const { data: exportsRes, isLoading: exportsLoading } = useQuery({
    queryKey: ["report-exports"],
    queryFn: () => reportsApi.listExports(),
    enabled: tab === "exports",
  });

  const reviewMutation = useMutation({
    mutationFn: ({ id, payload }) => reportsApi.updateStatus(id, payload),
    onSuccess: () => {
      setNotice({ type: "success", text: "Report status updated." });
      setReviewReport(null);
      queryClient.invalidateQueries({ queryKey: ["report-proj-daily"] });
      queryClient.invalidateQueries({ queryKey: ["report-site-daily"] });
    },
    onError: (err) => setNotice({ type: "error", text: apiError(err) }),
  });

  const createExportMutation = useMutation({
    mutationFn: (payload) => reportsApi.createExport(payload),
    onSuccess: () => {
      setNotice({ type: "success", text: "Export job queued." });
      queryClient.invalidateQueries({ queryKey: ["report-exports"] });
    },
    onError: (err) => setNotice({ type: "error", text: apiError(err) }),
  });

  const buildExportFilters = () => {
    const meta = EXPORT_TYPES.find((t) => t.key === exportForm.reportType);
    const filters = {};
    if (meta?.scope === "project" && projectId) filters.projectId = projectId;
    if (meta?.scope === "site" && siteId) filters.siteId = siteId;
    if (exportForm.startDate) filters.startDate = exportForm.startDate;
    if (exportForm.endDate) filters.endDate = exportForm.endDate;
    return filters;
  };

  const handleQueueExport = (e) => {
    e.preventDefault();
    createExportMutation.mutate({
      reportType: exportForm.reportType,
      format: exportForm.format,
      filters: buildExportFilters(),
    });
  };

  const handleDirectDownload = async () => {
    try {
      const filters = buildExportFilters();
      const res = await reportsApi.directExportBlob({
        reportType: exportForm.reportType,
        format: exportForm.format,
        ...filters,
      });
      const ext = exportForm.format === "excel" ? "xls" : exportForm.format;
      saveBlob(res, `${exportForm.reportType}.${ext}`);
    } catch (err) {
      setNotice({ type: "error", text: apiError(err) });
    }
  };

  const handleJobDownload = async (exp) => {
    try {
      const res = await reportsApi.downloadExportBlob(exp.id);
      const ext = exp.format === "excel" ? "xls" : exp.format || "csv";
      saveBlob(res, exp.fileName || `${exp.reportType}.${ext}`);
    } catch (err) {
      setNotice({ type: "error", text: apiError(err) });
    }
  };

  const projSummary = extractData(projSummaryRes) || {};
  const projCost = extractData(projCostRes) || {};
  const projProfit = extractData(projProfitRes) || {};
  const projReports = extractList(projReportsRes).items;

  const siteLabour = extractData(siteLabourRes) || {};
  const siteMaterials = extractData(siteMaterialsRes) || {};
  const siteExpenses = extractData(siteExpensesRes) || {};
  const siteReports = extractList(siteReportsRes).items;

  const opsUsers = extractData(opsUsersRes) || {};
  const opsCompanies = extractData(opsCompaniesRes) || {};
  const opsContractors = extractData(opsContractorsRes) || {};
  const opsAttendance = extractData(opsAttendanceRes) || {};
  const finCosts = extractData(finCostsRes) || {};
  const revenue = extractData(revenueRes) || {};

  const exportJobs = extractList(exportsRes).items;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">
          Analytics, Reports & Exports
        </h1>
        <p className="text-sm text-slate-500">
          Live project cost & profitability, site operations, platform metrics, and data exports.
        </p>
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
          { key: "project", label: "Project Analytics", icon: Building2 },
          { key: "site", label: "Site Analytics", icon: MapPin },
          { key: "platform", label: "Platform & Financial", icon: BarChart3 },
          { key: "exports", label: "Exports & Downloads", icon: FileSpreadsheet },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={`inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-semibold transition ${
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

      {/* Shared Project / Site selectors where applicable */}
      {(tab === "project" || tab === "site" || tab === "exports") && (
        <div className="flex flex-wrap items-center gap-4 rounded-xl border border-slate-200 bg-white p-4">
          <div className="min-w-[220px] flex-1">
            <label className="mb-1 block text-xs font-semibold text-slate-500">
              Project
            </label>
            <select
              value={projectId}
              onChange={(e) => setProjectId(e.target.value)}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            >
              <option value="">Select a project...</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name || p.title || p.id}
                </option>
              ))}
            </select>
          </div>
          {(tab === "site" || tab === "exports") && (
            <div className="min-w-[220px] flex-1">
              <label className="mb-1 block text-xs font-semibold text-slate-500">
                Site
              </label>
              <select
                value={siteId}
                onChange={(e) => setSiteId(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              >
                <option value="">Select a site...</option>
                {sites.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name || s.city || s.id}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
      )}

      {/* Project Analytics Tab */}
      {tab === "project" && (
        <div className="space-y-6">
          {!projectId ? (
            <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-400">
              Select a project to view analytics.
            </div>
          ) : projLoading ? (
            <div className="flex items-center justify-center py-14 text-slate-500">
              <Loader2 className="mr-2 h-5 w-5 animate-spin text-[#ff7a00]" />
              Loading project analytics...
            </div>
          ) : (
            <>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-xl border border-slate-200 bg-white p-5">
                  <div className="text-xs font-semibold text-slate-400">
                    Total Cost
                  </div>
                  <div className="mt-1 text-2xl font-bold text-slate-900">
                    {formatCurrency(
                      projCost.totalCost ?? projSummary.totalCost ?? 0
                    )}
                  </div>
                </div>
                <div className="rounded-xl border border-slate-200 bg-white p-5">
                  <div className="text-xs font-semibold text-slate-400">
                    Labour / Material / Expenses
                  </div>
                  <div className="mt-1 text-sm font-semibold text-slate-800">
                    {formatCurrency(projCost.labourCost ?? 0)} /{" "}
                    {formatCurrency(projCost.materialCost ?? 0)} /{" "}
                    {formatCurrency(projCost.expenseCost ?? 0)}
                  </div>
                </div>
                <div className="rounded-xl border border-slate-200 bg-white p-5">
                  <div className="text-xs font-semibold text-slate-400">
                    Budget & Margin
                  </div>
                  <div className="mt-1 text-lg font-bold text-emerald-700">
                    {formatCurrency(
                      projProfit.budget ?? projSummary.budget ?? 0
                    )}{" "}
                    <span className="text-xs font-medium text-slate-500">
                      (Profit:{" "}
                      {formatCurrency(
                        projProfit.profit ?? projProfit.netProfit ?? 0
                      )}
                      )
                    </span>
                  </div>
                </div>
                <div className="rounded-xl border border-slate-200 bg-white p-5">
                  <div className="text-xs font-semibold text-slate-400">
                    Progress / Sites
                  </div>
                  <div className="mt-1 text-2xl font-bold text-[#ff7a00]">
                    {projSummary.averageProgress ??
                      projSummary.progressPercentage ??
                      0}
                    %
                  </div>
                </div>
              </div>

              {/* Project Daily Reports */}
              <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
                <div className="border-b border-slate-100 px-5 py-4">
                  <h2 className="text-base font-bold text-slate-900">
                    Daily Site Reports ({projReports.length})
                  </h2>
                </div>
                {projReports.length === 0 ? (
                  <div className="p-8 text-center text-sm text-slate-400">
                    No daily reports submitted for this project.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left">
                      <thead>
                        <tr className="border-b border-slate-100 bg-slate-50/80">
                          <th className="px-5 py-3 text-[11px] font-bold uppercase text-slate-500">
                            Date / Type
                          </th>
                          <th className="px-5 py-3 text-[11px] font-bold uppercase text-slate-500">
                            Work Done
                          </th>
                          <th className="px-5 py-3 text-[11px] font-bold uppercase text-slate-500">
                            Workers / Cost
                          </th>
                          <th className="px-5 py-3 text-[11px] font-bold uppercase text-slate-500">
                            Status
                          </th>
                          <th className="px-5 py-3 text-center text-[11px] font-bold uppercase text-slate-500">
                            Review
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {projReports.map((r) => (
                          <tr key={r.id}>
                            <td className="px-5 py-3 text-xs text-slate-700">
                              <div className="font-semibold">
                                {r.reportDate ||
                                  (r.createdAt
                                    ? new Date(r.createdAt).toLocaleDateString()
                                    : "—")}
                              </div>
                              <div className="uppercase text-slate-400">
                                {r.reportType || "daily"}
                              </div>
                            </td>
                            <td className="px-5 py-3 text-xs text-slate-600">
                              {r.summary || r.workDone || "—"}
                            </td>
                            <td className="px-5 py-3 text-xs text-slate-700">
                              {r.workersPresent ?? r.labourCount ?? 0} workers ·{" "}
                              {formatCurrency(r.totalCost ?? r.labourCost ?? 0)}
                            </td>
                            <td className="px-5 py-3">
                              <span
                                className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${statusBadgeClass(
                                  r.status || "submitted"
                                )}`}
                              >
                                {r.status || "submitted"}
                              </span>
                            </td>
                            <td className="px-5 py-3 text-center">
                              <button
                                onClick={() => {
                                  setReviewReport(r);
                                  setReviewForm({
                                    status: "reviewed",
                                    remarks: r.remarks || "",
                                  });
                                }}
                                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:border-[#ff7a00] hover:text-[#ff7a00]"
                              >
                                <CheckCircle2 className="h-3.5 w-3.5" /> Review
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      )}

      {/* Site Analytics Tab */}
      {tab === "site" && (
        <div className="space-y-6">
          {!siteId ? (
            <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-400">
              Select a project and site to view site analytics.
            </div>
          ) : siteLoading ? (
            <div className="flex items-center justify-center py-14 text-slate-500">
              <Loader2 className="mr-2 h-5 w-5 animate-spin text-[#ff7a00]" />
              Loading site analytics...
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-3">
              <div className="rounded-xl border border-slate-200 bg-white p-5">
                <h3 className="text-xs font-bold uppercase text-slate-400">
                  Site Labour Summary
                </h3>
                <pre className="mt-3 max-h-48 overflow-auto rounded-lg bg-slate-50 p-3 text-xs text-slate-700">
                  {JSON.stringify(siteLabour, null, 2)}
                </pre>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-5">
                <h3 className="text-xs font-bold uppercase text-slate-400">
                  Site Materials Usage
                </h3>
                <pre className="mt-3 max-h-48 overflow-auto rounded-lg bg-slate-50 p-3 text-xs text-slate-700">
                  {JSON.stringify(siteMaterials, null, 2)}
                </pre>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-5">
                <h3 className="text-xs font-bold uppercase text-slate-400">
                  Site Expenses ({siteReports.length} Reports)
                </h3>
                <pre className="mt-3 max-h-48 overflow-auto rounded-lg bg-slate-50 p-3 text-xs text-slate-700">
                  {JSON.stringify(siteExpenses, null, 2)}
                </pre>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Platform & Financial Tab */}
      {tab === "platform" && (
        <div className="space-y-6">
          {opsLoading ? (
            <div className="flex items-center justify-center py-14 text-slate-500">
              <Loader2 className="mr-2 h-5 w-5 animate-spin text-[#ff7a00]" />
              Loading operational analytics...
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {[
                { title: "Users Breakdown", data: opsUsers },
                { title: "Companies Breakdown", data: opsCompanies },
                { title: "Contractors Breakdown", data: opsContractors },
                { title: "Attendance Overview", data: opsAttendance },
                { title: "Financial Costs", data: finCosts },
                { title: "Platform Revenue", data: revenue },
              ].map((card) => (
                <div
                  key={card.title}
                  className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
                >
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    {card.title}
                  </h3>
                  <pre className="mt-3 max-h-56 overflow-auto rounded-lg bg-slate-50 p-3 text-xs text-slate-700">
                    {JSON.stringify(card.data, null, 2)}
                  </pre>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Exports Tab */}
      {tab === "exports" && (
        <div className="space-y-6">
          <form
            onSubmit={handleQueueExport}
            className="grid gap-4 rounded-xl border border-slate-200 bg-white p-5 md:grid-cols-5"
          >
            <div className="md:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Report Type
              </label>
              <select
                value={exportForm.reportType}
                onChange={(e) =>
                  setExportForm({ ...exportForm, reportType: e.target.value })
                }
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              >
                {EXPORT_TYPES.map((t) => (
                  <option key={t.key} value={t.key}>
                    {t.label} ({t.scope})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Format
              </label>
              <select
                value={exportForm.format}
                onChange={(e) =>
                  setExportForm({ ...exportForm, format: e.target.value })
                }
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              >
                <option value="csv">CSV (.csv)</option>
                <option value="excel">Excel (.xls)</option>
                <option value="pdf">HTML / PDF (.pdf)</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Start Date
              </label>
              <input
                type="date"
                value={exportForm.startDate}
                onChange={(e) =>
                  setExportForm({ ...exportForm, startDate: e.target.value })
                }
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                End Date
              </label>
              <input
                type="date"
                value={exportForm.endDate}
                onChange={(e) =>
                  setExportForm({ ...exportForm, endDate: e.target.value })
                }
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div className="flex flex-wrap items-center gap-3 md:col-span-5">
              <button
                type="submit"
                disabled={createExportMutation.isPending}
                className="inline-flex items-center gap-2 rounded-lg bg-[#ff7a00] px-4 py-2 text-sm font-semibold text-white hover:bg-[#e06a00] disabled:opacity-50"
              >
                {createExportMutation.isPending && (
                  <Loader2 className="h-4 w-4 animate-spin" />
                )}
                Queue Export Job
              </button>
              <button
                type="button"
                onClick={handleDirectDownload}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:border-[#ff7a00] hover:text-[#ff7a00]"
              >
                <Download className="h-4 w-4" />
                Direct Download Now
              </button>
            </div>
          </form>

          {/* Export Jobs List */}
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
              <h2 className="text-base font-bold text-slate-900">
                Export History
              </h2>
              <button
                onClick={() =>
                  queryClient.invalidateQueries({ queryKey: ["report-exports"] })
                }
                className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-[#ff7a00]"
              >
                <RefreshCw className="h-3.5 w-3.5" /> Refresh
              </button>
            </div>

            {exportsLoading ? (
              <div className="flex items-center justify-center py-12 text-slate-500">
                <Loader2 className="mr-2 h-5 w-5 animate-spin text-[#ff7a00]" />
                Loading export jobs...
              </div>
            ) : exportJobs.length === 0 ? (
              <div className="p-10 text-center text-sm text-slate-400">
                No export jobs generated yet.
              </div>
            ) : (
              <table className="w-full text-left">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/80">
                    <th className="px-5 py-3 text-[11px] font-bold uppercase text-slate-500">
                      Report
                    </th>
                    <th className="px-5 py-3 text-[11px] font-bold uppercase text-slate-500">
                      Format
                    </th>
                    <th className="px-5 py-3 text-[11px] font-bold uppercase text-slate-500">
                      Status
                    </th>
                    <th className="px-5 py-3 text-[11px] font-bold uppercase text-slate-500">
                      Created
                    </th>
                    <th className="px-5 py-3 text-center text-[11px] font-bold uppercase text-slate-500">
                      Download
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {exportJobs.map((exp) => (
                    <tr key={exp.id}>
                      <td className="px-5 py-3 text-sm font-semibold text-slate-800">
                        {exp.reportType}
                      </td>
                      <td className="px-5 py-3 text-xs uppercase text-slate-600">
                        {exp.format}
                      </td>
                      <td className="px-5 py-3">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${statusBadgeClass(
                            exp.status
                          )}`}
                        >
                          {exp.status}
                        </span>
                      </td>
                      <td className="px-5 py-3 text-xs text-slate-500">
                        {exp.createdAt
                          ? new Date(exp.createdAt).toLocaleString()
                          : "—"}
                      </td>
                      <td className="px-5 py-3 text-center">
                        <button
                          onClick={() => handleJobDownload(exp)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-700 hover:border-[#ff7a00] hover:text-[#ff7a00]"
                        >
                          <Download className="h-3.5 w-3.5" /> Download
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

      {/* Review Report Modal */}
      {reviewReport && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <h3 className="text-lg font-bold text-slate-900">
              Review Daily Report
            </h3>
            <div className="mt-4 space-y-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Status
                </label>
                <select
                  value={reviewForm.status}
                  onChange={(e) =>
                    setReviewForm({ ...reviewForm, status: e.target.value })
                  }
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                >
                  <option value="reviewed">Reviewed</option>
                  <option value="submitted">Submitted</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Remarks
                </label>
                <textarea
                  rows={3}
                  value={reviewForm.remarks}
                  onChange={(e) =>
                    setReviewForm({ ...reviewForm, remarks: e.target.value })
                  }
                  className="w-full rounded-lg border border-slate-200 p-2.5 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setReviewReport(null)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  disabled={reviewMutation.isPending}
                  onClick={() =>
                    reviewMutation.mutate({
                      id: reviewReport.id,
                      payload: reviewForm,
                    })
                  }
                  className="rounded-lg bg-[#ff7a00] px-4 py-2 text-sm font-semibold text-white hover:bg-[#e06a00]"
                >
                  Save Review
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
