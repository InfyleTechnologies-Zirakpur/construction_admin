import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  Loader2,
  Award,
  CheckSquare,
  Save,
  XCircle,
  Lock,
  Plus,
} from "lucide-react";
import { tendersApi, extractData, extractList, apiError } from "../../api";
import { statusBadgeClass } from "../../theme/colors";

export default function TenderDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [tab, setTab] = useState("bids");
  const [notice, setNotice] = useState({ type: "", text: "" });
  const [selectedBidIds, setSelectedBidIds] = useState([]);
  const [editing, setEditing] = useState(false);
  const [editForm, setEditForm] = useState({ title: "", description: "" });
  const [lifecycle, setLifecycle] = useState("in_progress");
  const [reportForm, setReportForm] = useState({
    date: new Date().toISOString().slice(0, 10),
    reportType: "daily",
    workersPresent: 0,
    progressPercentage: 0,
    workCompleted: "",
    remarks: "",
    status: "submitted",
  });

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ["tender", id],
    queryFn: () => tendersApi.get(id),
  });

  const { data: appsData } = useQuery({
    queryKey: ["tender-applications", id],
    queryFn: () => tendersApi.applicationsForTender(id, { limit: 100 }),
  });

  const { data: reportsData } = useQuery({
    queryKey: ["tender-reports", id],
    queryFn: () => tendersApi.reports(id, { limit: 50 }),
    enabled: tab === "reports",
  });

  const tender = extractData(data);

  useEffect(() => {
    if (tender) {
      setEditForm({
        title: tender.title || "",
        description: tender.description || "",
      });
    }
  }, [tender]);

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: ["tender", id] });
    queryClient.invalidateQueries({ queryKey: ["tender-applications", id] });
    queryClient.invalidateQueries({ queryKey: ["tender-reports", id] });
    queryClient.invalidateQueries({ queryKey: ["tenders"] });
  };

  const runAction = useMutation({
    mutationFn: ({ fn }) => fn(),
    onSuccess: (_, vars) => {
      setNotice({ type: "success", text: vars.label || "Updated." });
      invalidateAll();
    },
    onError: (err) => setNotice({ type: "error", text: apiError(err) }),
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20 text-slate-500">
        <Loader2 className="mr-2 h-5 w-5 animate-spin text-[#ff7a00]" />
        Loading tender...
      </div>
    );
  }

  if (isError || !tender) {
    return (
      <div className="space-y-4">
        <button
          onClick={() => navigate("/tenders")}
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-600"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Tenders
        </button>
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-700">
          {error ? apiError(error) : "Tender not found"}
        </div>
      </div>
    );
  }

  const bids = extractList(appsData).items;
  const tenderReports = extractList(reportsData).items;

  const toggleBid = (bidId) => {
    setSelectedBidIds((prev) =>
      prev.includes(bidId) ? prev.filter((x) => x !== bidId) : [...prev, bidId]
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <button
          onClick={() => navigate("/tenders")}
          className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Tenders
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`rounded-full px-3 py-1 text-xs font-bold uppercase ${statusBadgeClass(
              tender.status
            )}`}
          >
            {(tender.status || "open").replace(/_/g, " ")}
          </span>
          <button
            onClick={() =>
              runAction.mutate({
                label: "Tender closed.",
                fn: () => tendersApi.close(id),
              })
            }
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Lock className="h-3.5 w-3.5" /> Close
          </button>
          <button
            onClick={() => {
              if (window.confirm("Cancel this tender?")) {
                runAction.mutate({
                  label: "Tender cancelled.",
                  fn: () => tendersApi.cancel(id),
                });
              }
            }}
            className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700"
          >
            <XCircle className="h-3.5 w-3.5" /> Cancel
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

      {/* Overview Card */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex-1">
            {editing ? (
              <div className="space-y-3">
                <input
                  type="text"
                  value={editForm.title}
                  onChange={(e) =>
                    setEditForm({ ...editForm, title: e.target.value })
                  }
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-base font-bold"
                />
                <textarea
                  rows={3}
                  value={editForm.description}
                  onChange={(e) =>
                    setEditForm({ ...editForm, description: e.target.value })
                  }
                  className="w-full rounded-lg border border-slate-200 p-2.5 text-sm"
                />
                <div className="flex gap-2">
                  <button
                    onClick={() =>
                      runAction.mutate({
                        label: "Tender updated.",
                        fn: () => tendersApi.update(id, editForm),
                      })
                    }
                    className="inline-flex items-center gap-1 rounded-lg bg-[#ff7a00] px-3 py-1.5 text-xs font-semibold text-white"
                  >
                    <Save className="h-3.5 w-3.5" /> Save
                  </button>
                  <button
                    onClick={() => setEditing(false)}
                    className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <>
                <h1 className="text-xl font-bold text-slate-900">
                  {tender.title}
                </h1>
                <p className="mt-1 text-sm text-slate-600">
                  {tender.description || "No description provided."}
                </p>
                <div className="mt-3 flex flex-wrap gap-4 text-xs text-slate-500">
                  <span>
                    City: <strong>{tender.site?.city || "—"}</strong>
                  </span>
                  <span>
                    Start:{" "}
                    <strong>
                      {tender.startDate
                        ? new Date(tender.startDate).toLocaleDateString()
                        : "—"}
                    </strong>
                  </span>
                  <span>
                    Budget:{" "}
                    <strong>
                      ₹{Number(tender.budgetMin || 0).toLocaleString("en-IN")} – ₹
                      {Number(tender.budgetMax || 0).toLocaleString("en-IN")}
                    </strong>
                  </span>
                </div>
              </>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {!editing && (
              <button
                onClick={() => setEditing(true)}
                className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700"
              >
                Edit
              </button>
            )}
            <select
              value={lifecycle}
              onChange={(e) => setLifecycle(e.target.value)}
              className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs"
            >
              <option value="in_progress">in_progress</option>
              <option value="completed">completed</option>
              <option value="closed">closed</option>
              <option value="cancelled">cancelled</option>
            </select>
            <button
              onClick={() =>
                runAction.mutate({
                  label: `Lifecycle set to ${lifecycle}.`,
                  fn: () => tendersApi.updateStatus(id, lifecycle),
                })
              }
              className="rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-semibold text-white"
            >
              Set Lifecycle
            </button>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b border-slate-200">
        <button
          onClick={() => setTab("bids")}
          className={`border-b-2 px-4 py-2.5 text-sm font-semibold ${
            tab === "bids"
              ? "border-[#ff7a00] text-[#ff7a00]"
              : "border-transparent text-slate-500"
          }`}
        >
          Bids & Applications ({bids.length})
        </button>
        <button
          onClick={() => setTab("reports")}
          className={`border-b-2 px-4 py-2.5 text-sm font-semibold ${
            tab === "reports"
              ? "border-[#ff7a00] text-[#ff7a00]"
              : "border-transparent text-slate-500"
          }`}
        >
          Execution Reports
        </button>
      </div>

      {tab === "bids" && (
        <div className="space-y-4">
          {selectedBidIds.length > 0 && (
            <button
              onClick={() =>
                runAction.mutate({
                  label: "Bids bulk-shortlisted.",
                  fn: () => tendersApi.bulkShortlist(selectedBidIds),
                })
              }
              className="inline-flex items-center gap-2 rounded-lg bg-[#ff7a00] px-4 py-2 text-sm font-semibold text-white"
            >
              <CheckSquare className="h-4 w-4" /> Bulk Shortlist (
              {selectedBidIds.length})
            </button>
          )}

          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
            {bids.length === 0 ? (
              <div className="p-10 text-center text-sm text-slate-400">
                No contractor/subcontractor bids received yet.
              </div>
            ) : (
              <table className="w-full text-left">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/80">
                    <th className="w-10 px-4 py-3"></th>
                    <th className="px-4 py-3 text-[11px] font-bold uppercase text-slate-500">
                      Applicant
                    </th>
                    <th className="px-4 py-3 text-[11px] font-bold uppercase text-slate-500">
                      Proposed Cost
                    </th>
                    <th className="px-4 py-3 text-[11px] font-bold uppercase text-slate-500">
                      Status
                    </th>
                    <th className="px-4 py-3 text-center text-[11px] font-bold uppercase text-slate-500">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {bids.map((b) => (
                    <tr key={b.id}>
                      <td className="px-4 py-3">
                        <input
                          type="checkbox"
                          checked={selectedBidIds.includes(b.id)}
                          onChange={() => toggleBid(b.id)}
                        />
                      </td>
                      <td className="px-4 py-3 text-sm font-semibold text-slate-800">
                        {b.applicant?.fullName ||
                          b.contractor?.companyName ||
                          b.subcontractor?.name ||
                          b.id}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-700">
                        {b.proposedBudget != null
                          ? `₹${Number(b.proposedBudget).toLocaleString("en-IN")}`
                          : "—"}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${statusBadgeClass(
                            b.status
                          )}`}
                        >
                          {b.status}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-center gap-2">
                          <button
                            onClick={() =>
                              runAction.mutate({
                                label: "Bid shortlisted.",
                                fn: () =>
                                  tendersApi.updateApplicationStatus(b.id, {
                                    status: "shortlisted",
                                  }),
                              })
                            }
                            className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700"
                          >
                            Shortlist
                          </button>
                          <button
                            onClick={() =>
                              runAction.mutate({
                                label: "Bid rejected.",
                                fn: () =>
                                  tendersApi.updateApplicationStatus(b.id, {
                                    status: "rejected",
                                  }),
                              })
                            }
                            className="rounded-lg border border-rose-200 px-2.5 py-1 text-xs font-semibold text-rose-600"
                          >
                            Reject
                          </button>
                          <button
                            onClick={() =>
                              runAction.mutate({
                                label: "Tender awarded!",
                                fn: () =>
                                  tendersApi.award(id, { applicationId: b.id }),
                              })
                            }
                            className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white"
                          >
                            <Award className="h-3.5 w-3.5" /> Award
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {tab === "reports" && (
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-2">
            <h2 className="text-base font-bold text-slate-900">
              Tender Progress Reports ({tenderReports.length})
            </h2>
            {tenderReports.length === 0 ? (
              <p className="mt-4 text-sm text-slate-400">
                No execution reports submitted yet.
              </p>
            ) : (
              <div className="mt-4 space-y-3">
                {tenderReports.map((r) => (
                  <div
                    key={r.id}
                    className="rounded-lg border border-slate-100 bg-slate-50 p-4 text-xs"
                  >
                    <div className="flex items-center justify-between font-bold text-slate-800">
                      <span>
                        {r.date || r.reportDate} · {r.reportType || "daily"} (
                        {r.progressPercentage ?? 0}%)
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 capitalize ${statusBadgeClass(
                          r.status
                        )}`}
                      >
                        {r.status}
                      </span>
                    </div>
                    <p className="mt-1 text-slate-600">
                      {r.workCompleted || r.remarks || "—"}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              runAction.mutate({
                label: "Tender report submitted.",
                fn: () =>
                  tendersApi.createReport(id, {
                    date: reportForm.date,
                    reportType: reportForm.reportType,
                    workersPresent: Number(reportForm.workersPresent) || 0,
                    progressPercentage: Number(reportForm.progressPercentage) || 0,
                    workCompleted: reportForm.workCompleted,
                    remarks: reportForm.remarks,
                    status: reportForm.status,
                  }),
              });
            }}
            className="space-y-3 rounded-xl border border-slate-200 bg-white p-5"
          >
            <h3 className="flex items-center gap-1.5 text-sm font-bold text-slate-900">
              <Plus className="h-4 w-4 text-[#ff7a00]" /> Log Tender Report
            </h3>
            <input
              required
              type="date"
              value={reportForm.date}
              onChange={(e) =>
                setReportForm({ ...reportForm, date: e.target.value })
              }
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                min={0}
                placeholder="Workers"
                value={reportForm.workersPresent}
                onChange={(e) =>
                  setReportForm({
                    ...reportForm,
                    workersPresent: e.target.value,
                  })
                }
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
              <input
                type="number"
                min={0}
                max={100}
                placeholder="Progress %"
                value={reportForm.progressPercentage}
                onChange={(e) =>
                  setReportForm({
                    ...reportForm,
                    progressPercentage: e.target.value,
                  })
                }
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <textarea
              rows={2}
              placeholder="Work completed"
              value={reportForm.workCompleted}
              onChange={(e) =>
                setReportForm({ ...reportForm, workCompleted: e.target.value })
              }
              className="w-full rounded-lg border border-slate-200 p-2 text-sm"
            />
            <button
              type="submit"
              className="w-full rounded-lg bg-[#ff7a00] px-4 py-2 text-sm font-semibold text-white hover:bg-[#e06a00]"
            >
              Submit Report
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
