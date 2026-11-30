import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  Loader2,
  CheckCircle,
  XCircle,
  Ban,
  ShieldCheck,
  Power,
  Save,
  FileText,
  History,
} from "lucide-react";
import {
  subcontractorsApi,
  documentsApi,
  extractData,
  extractList,
  apiError,
} from "../../api";
import { statusBadgeClass } from "../../theme/colors";

export default function SubcontractorDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [reason, setReason] = useState("");
  const [verifyStatus, setVerifyStatus] = useState("verified");
  const [lifecycleStatus, setLifecycleStatus] = useState("approved");
  const [notice, setNotice] = useState({ type: "", text: "" });
  const [editing, setEditing] = useState(false);
  const [editForm, setEditForm] = useState({});

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ["subcontractor", id],
    queryFn: () => subcontractorsApi.get(id),
  });

  const { data: historyData } = useQuery({
    queryKey: ["subcontractor-history", id],
    queryFn: () => subcontractorsApi.statusHistory(id),
  });

  const { data: docsData } = useQuery({
    queryKey: ["subcontractor-docs", id],
    queryFn: () =>
      documentsApi.list({ entityType: "subcontractor", entityId: id }),
  });

  const sub = extractData(data);

  useEffect(() => {
    if (sub) {
      setEditForm({
        name: sub.name || "",
        contactEmail: sub.contactEmail || "",
        contactPhone: sub.contactPhone || "",
        city: sub.city || "",
        state: sub.state || "",
        address: sub.address || "",
        gstNumber: sub.gstNumber || "",
        panNumber: sub.panNumber || "",
        teamSizeRange: sub.teamSizeRange || "",
      });
      setVerifyStatus(sub.verificationStatus || "verified");
      setLifecycleStatus(sub.status || "approved");
    }
  }, [sub]);

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: ["subcontractor", id] });
    queryClient.invalidateQueries({ queryKey: ["subcontractor-history", id] });
    queryClient.invalidateQueries({ queryKey: ["subcontractors"] });
  };

  const actionMutation = useMutation({
    mutationFn: ({ fn }) => fn(),
    onSuccess: (_, vars) => {
      setNotice({ type: "success", text: vars.label || "Action completed." });
      setReason("");
      invalidateAll();
    },
    onError: (err) => setNotice({ type: "error", text: apiError(err) }),
  });

  const updateMutation = useMutation({
    mutationFn: (payload) => subcontractorsApi.update(id, payload),
    onSuccess: () => {
      setNotice({ type: "success", text: "Subcontractor profile updated." });
      setEditing(false);
      invalidateAll();
    },
    onError: (err) => setNotice({ type: "error", text: apiError(err) }),
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20 text-slate-500">
        <Loader2 className="mr-2 h-5 w-5 animate-spin text-[#ff7a00]" />
        Loading subcontractor...
      </div>
    );
  }

  if (isError || !sub) {
    return (
      <div className="space-y-4">
        <button
          onClick={() => navigate("/subcontractors")}
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-600"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Subcontractors
        </button>
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-700">
          {error ? apiError(error) : "Subcontractor not found"}
        </div>
      </div>
    );
  }

  const history = extractList(historyData).items;
  const docs = extractList(docsData).items;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <button
          onClick={() => navigate("/subcontractors")}
          className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Subcontractors
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`rounded-full px-3 py-1 text-xs font-bold uppercase ${statusBadgeClass(
              sub.isBanned ? "banned" : sub.status
            )}`}
          >
            {sub.isBanned ? "banned" : sub.status}
          </span>
          <span
            className={`rounded-full px-3 py-1 text-xs font-bold uppercase ${statusBadgeClass(
              sub.verificationStatus
            )}`}
          >
            KYC: {sub.verificationStatus}
          </span>
          <span
            className={`rounded-full px-3 py-1 text-xs font-bold uppercase ${statusBadgeClass(
              sub.isActive ? "active" : "inactive"
            )}`}
          >
            {sub.isActive ? "active" : "inactive"}
          </span>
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

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Left column: profile + documents + status history */}
        <div className="space-y-6 lg:col-span-2">
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <h1 className="text-xl font-bold text-slate-900">{sub.name}</h1>
              <button
                onClick={() => setEditing((v) => !v)}
                className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-[#ff7a00] hover:text-[#ff7a00]"
              >
                {editing ? "Cancel Edit" : "Edit Profile"}
              </button>
            </div>

            {editing ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  updateMutation.mutate(editForm);
                }}
                className="mt-4 grid gap-3 sm:grid-cols-2"
              >
                {[
                  ["name", "Business Name"],
                  ["contactEmail", "Contact Email"],
                  ["contactPhone", "Contact Phone"],
                  ["city", "City"],
                  ["state", "State"],
                  ["address", "Address"],
                  ["gstNumber", "GST Number"],
                  ["panNumber", "PAN Number"],
                  ["teamSizeRange", "Team Size Range"],
                ].map(([field, label]) => (
                  <div key={field}>
                    <label className="mb-1 block text-xs font-semibold text-slate-600">
                      {label}
                    </label>
                    <input
                      type="text"
                      value={editForm[field] || ""}
                      onChange={(e) =>
                        setEditForm({ ...editForm, [field]: e.target.value })
                      }
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                    />
                  </div>
                ))}
                <div className="flex justify-end sm:col-span-2">
                  <button
                    type="submit"
                    disabled={updateMutation.isPending}
                    className="inline-flex items-center gap-2 rounded-lg bg-[#ff7a00] px-4 py-2 text-sm font-semibold text-white hover:bg-[#e06a00]"
                  >
                    <Save className="h-4 w-4" /> Save Changes
                  </button>
                </div>
              </form>
            ) : (
              <dl className="mt-4 grid gap-4 text-sm sm:grid-cols-2">
                <div>
                  <dt className="text-xs text-slate-400">Contact Email</dt>
                  <dd className="font-medium text-slate-800">
                    {sub.contactEmail || "—"}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-400">Contact Phone</dt>
                  <dd className="font-medium text-slate-800">
                    {sub.contactPhone || "—"}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-400">Location</dt>
                  <dd className="font-medium text-slate-800">
                    {[sub.address, sub.city, sub.state].filter(Boolean).join(", ") ||
                      "—"}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-400">Tax / Registration</dt>
                  <dd className="font-medium text-slate-800">
                    GST: {sub.gstNumber || "—"} · PAN: {sub.panNumber || "—"}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-400">Trades</dt>
                  <dd className="font-medium text-slate-800">
                    {Array.isArray(sub.trades) && sub.trades.length > 0
                      ? sub.trades.join(", ")
                      : "—"}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-400">Rejection / Ban Reason</dt>
                  <dd className="font-medium text-rose-700">
                    {sub.rejectionReason || sub.banReason || "None"}
                  </dd>
                </div>
              </dl>
            )}
          </div>

          {/* Documents */}
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
              <FileText className="h-4 w-4 text-[#ff7a00]" /> Submitted Documents (
              {docs.length})
            </h2>
            {docs.length === 0 ? (
              <p className="mt-3 text-sm text-slate-400">
                No documents linked to this subcontractor ID.
              </p>
            ) : (
              <ul className="mt-3 divide-y divide-slate-100">
                {docs.map((d) => (
                  <li
                    key={d.id}
                    className="flex items-center justify-between py-2.5 text-sm"
                  >
                    <span className="font-medium text-slate-700">
                      {d.originalName || d.filename || d.id}
                    </span>
                    <span className="text-xs text-slate-400">
                      {d.mimeType || "file"}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Status History */}
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
              <History className="h-4 w-4 text-[#ff7a00]" /> Status History
            </h2>
            {history.length === 0 ? (
              <p className="mt-3 text-sm text-slate-400">
                No status transitions recorded yet.
              </p>
            ) : (
              <div className="mt-4 space-y-3">
                {history.map((h, idx) => (
                  <div
                    key={h.id || idx}
                    className="rounded-lg border border-slate-100 bg-slate-50 p-3 text-xs"
                  >
                    <div className="flex items-center justify-between font-semibold text-slate-800">
                      <span>
                        {h.previousStatus || "—"} → {h.newStatus || h.status}
                      </span>
                      <span className="text-slate-400">
                        {h.createdAt
                          ? new Date(h.createdAt).toLocaleString()
                          : ""}
                      </span>
                    </div>
                    {h.reason && (
                      <p className="mt-1 text-slate-600">Reason: {h.reason}</p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right column: Admin governance actions */}
        <div className="space-y-4">
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
            <h2 className="text-base font-bold text-slate-900">
              Admin Controls
            </h2>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Action Reason / Remarks
              </label>
              <textarea
                rows={3}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Required for rejection (min 3 chars), optional for other actions..."
                className="w-full rounded-lg border border-slate-200 p-2.5 text-sm"
              />
            </div>

            <div className="grid gap-2">
              <button
                disabled={actionMutation.isPending}
                onClick={() =>
                  actionMutation.mutate({
                    label: "Subcontractor approved.",
                    fn: () => subcontractorsApi.approve(id, reason.trim()),
                  })
                }
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
              >
                <CheckCircle className="h-4 w-4" /> Approve Registration
              </button>

              <button
                disabled={actionMutation.isPending}
                onClick={() => {
                  if (reason.trim().length < 3) {
                    setNotice({
                      type: "error",
                      text: "Please enter a rejection reason (at least 3 characters).",
                    });
                    return;
                  }
                  actionMutation.mutate({
                    label: "Subcontractor rejected.",
                    fn: () => subcontractorsApi.reject(id, reason.trim()),
                  });
                }}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700"
              >
                <XCircle className="h-4 w-4" /> Reject Registration
              </button>

              {sub.isBanned ? (
                <button
                  disabled={actionMutation.isPending}
                  onClick={() =>
                    actionMutation.mutate({
                      label: "Subcontractor unbanned.",
                      fn: () => subcontractorsApi.unban(id, reason.trim()),
                    })
                  }
                  className="inline-flex items-center justify-center gap-2 rounded-lg border border-emerald-300 bg-emerald-50 px-4 py-2 text-sm font-semibold text-emerald-700 hover:bg-emerald-100"
                >
                  <Ban className="h-4 w-4" /> Unban Account
                </button>
              ) : (
                <button
                  disabled={actionMutation.isPending}
                  onClick={() =>
                    actionMutation.mutate({
                      label: "Subcontractor banned.",
                      fn: () => subcontractorsApi.ban(id, reason.trim()),
                    })
                  }
                  className="inline-flex items-center justify-center gap-2 rounded-lg border border-rose-300 bg-rose-50 px-4 py-2 text-sm font-semibold text-rose-700 hover:bg-rose-100"
                >
                  <Ban className="h-4 w-4" /> Ban Account
                </button>
              )}

              {sub.isActive ? (
                <button
                  disabled={actionMutation.isPending}
                  onClick={() =>
                    actionMutation.mutate({
                      label: "Subcontractor deactivated.",
                      fn: () => subcontractorsApi.deactivate(id, reason.trim()),
                    })
                  }
                  className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <Power className="h-4 w-4" /> Deactivate Account
                </button>
              ) : (
                <button
                  disabled={actionMutation.isPending}
                  onClick={() =>
                    actionMutation.mutate({
                      label: "Subcontractor activated.",
                      fn: () => subcontractorsApi.activate(id, reason.trim()),
                    })
                  }
                  className="inline-flex items-center justify-center gap-2 rounded-lg border border-emerald-200 px-4 py-2 text-sm font-semibold text-emerald-700 hover:bg-emerald-50"
                >
                  <Power className="h-4 w-4" /> Activate Account
                </button>
              )}
            </div>

            <div className="border-t border-slate-100 pt-4 space-y-2">
              <label className="block text-xs font-semibold text-slate-600">
                Verification Decision
              </label>
              <div className="flex gap-2">
                <select
                  value={verifyStatus}
                  onChange={(e) => setVerifyStatus(e.target.value)}
                  className="flex-1 rounded-lg border border-slate-200 px-3 py-1.5 text-sm"
                >
                  <option value="pending">Pending</option>
                  <option value="verified">Verified</option>
                  <option value="rejected">Rejected</option>
                </select>
                <button
                  disabled={actionMutation.isPending}
                  onClick={() =>
                    actionMutation.mutate({
                      label: "Verification updated.",
                      fn: () =>
                        subcontractorsApi.verify(id, {
                          verificationStatus: verifyStatus,
                          ...(reason.trim()
                            ? { verificationRemarks: reason.trim() }
                            : {}),
                        }),
                    })
                  }
                  className="inline-flex items-center gap-1 rounded-lg bg-[#ff7a00] px-3 py-1.5 text-xs font-semibold text-white"
                >
                  <ShieldCheck className="h-3.5 w-3.5" /> Apply
                </button>
              </div>
            </div>

            <div className="border-t border-slate-100 pt-4 space-y-2">
              <label className="block text-xs font-semibold text-slate-600">
                Force Lifecycle Status
              </label>
              <div className="flex gap-2">
                <select
                  value={lifecycleStatus}
                  onChange={(e) => setLifecycleStatus(e.target.value)}
                  className="flex-1 rounded-lg border border-slate-200 px-3 py-1.5 text-sm"
                >
                  <option value="pending">Pending</option>
                  <option value="approved">Approved</option>
                  <option value="rejected">Rejected</option>
                  <option value="banned">Banned</option>
                  <option value="inactive">Inactive</option>
                </select>
                <button
                  disabled={actionMutation.isPending}
                  onClick={() =>
                    actionMutation.mutate({
                      label: `Status set to ${lifecycleStatus}.`,
                      fn: () =>
                        subcontractorsApi.updateStatus(id, {
                          status: lifecycleStatus,
                          ...(reason.trim() ? { reason: reason.trim() } : {}),
                        }),
                    })
                  }
                  className="rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-semibold text-white"
                >
                  Set
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
