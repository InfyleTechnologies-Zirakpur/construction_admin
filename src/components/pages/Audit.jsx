import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  FileText,
  ShieldCheck,
  Loader2,
  Upload,
  Trash2,
  ExternalLink,
  Plus,
  Eye,
  X,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import {
  documentsApi,
  auditApi,
  extractList,
  extractData,
  apiError,
} from "../../api";
import { statusBadgeClass } from "../../theme/colors";

const LIMIT = 20;

export default function Audit() {
  const queryClient = useQueryClient();
  const [tab, setTab] = useState("documents");
  const [notice, setNotice] = useState({ type: "", text: "" });

  // Documents filters & upload modal
  const [docEntityType, setDocEntityType] = useState("");
  const [docEntityId, setDocEntityId] = useState("");
  const [showUpload, setShowUpload] = useState(false);
  const [uploadForm, setUploadForm] = useState({
    entityType: "project",
    entityId: "",
    file: null,
  });

  // Audit logs filters, pagination, detail & create modals
  const [auditEntityType, setAuditEntityType] = useState("");
  const [auditActorId, setAuditActorId] = useState("");
  const [auditPage, setAuditPage] = useState(1);
  const [selectedLogId, setSelectedLogId] = useState(null);
  const [showCreateAudit, setShowCreateAudit] = useState(false);
  const [auditForm, setAuditForm] = useState({
    action: "",
    entityType: "",
    entityId: "",
    metadataText: "",
  });

  const {
    data: docsData,
    isLoading: docsLoading,
    isError: docsError,
    error: docsErrObj,
  } = useQuery({
    queryKey: ["documents", docEntityType, docEntityId],
    queryFn: () =>
      documentsApi.list({
        ...(docEntityType.trim() ? { entityType: docEntityType.trim() } : {}),
        ...(docEntityId.trim() ? { entityId: docEntityId.trim() } : {}),
      }),
    enabled: tab === "documents",
  });

  const {
    data: auditData,
    isLoading: auditLoading,
    isError: auditError,
    error: auditErrObj,
  } = useQuery({
    queryKey: ["audit-logs", auditEntityType, auditActorId, auditPage],
    queryFn: () =>
      auditApi.list({
        page: auditPage,
        limit: LIMIT,
        ...(auditEntityType.trim()
          ? { entityType: auditEntityType.trim() }
          : {}),
        ...(auditActorId.trim() ? { actorId: auditActorId.trim() } : {}),
      }),
    enabled: tab === "audit",
  });

  const { data: logDetailData, isLoading: logDetailLoading } = useQuery({
    queryKey: ["audit-log-detail", selectedLogId],
    queryFn: () => auditApi.get(selectedLogId),
    enabled: Boolean(selectedLogId),
  });

  const uploadMutation = useMutation({
    mutationFn: (formData) => documentsApi.upload(formData),
    onSuccess: () => {
      setNotice({ type: "success", text: "Document uploaded successfully." });
      setShowUpload(false);
      setUploadForm({ entityType: "project", entityId: "", file: null });
      queryClient.invalidateQueries({ queryKey: ["documents"] });
    },
    onError: (err) => setNotice({ type: "error", text: apiError(err) }),
  });

  const deleteDocMutation = useMutation({
    mutationFn: (id) => documentsApi.remove(id),
    onSuccess: () => {
      setNotice({ type: "success", text: "Document deleted." });
      queryClient.invalidateQueries({ queryKey: ["documents"] });
    },
    onError: (err) => setNotice({ type: "error", text: apiError(err) }),
  });

  const createAuditMutation = useMutation({
    mutationFn: (payload) => auditApi.create(payload),
    onSuccess: () => {
      setNotice({ type: "success", text: "Audit entry recorded." });
      setShowCreateAudit(false);
      setAuditForm({
        action: "",
        entityType: "",
        entityId: "",
        metadataText: "",
      });
      queryClient.invalidateQueries({ queryKey: ["audit-logs"] });
    },
    onError: (err) => setNotice({ type: "error", text: apiError(err) }),
  });

  const openDocumentUrl = async (docId) => {
    try {
      const res = await documentsApi.getUrl(docId);
      const data = extractData(res);
      const url = data?.url || res?.url;
      if (url) {
        window.open(url, "_blank", "noopener,noreferrer");
      } else {
        setNotice({ type: "error", text: "Document URL unavailable." });
      }
    } catch (err) {
      setNotice({ type: "error", text: apiError(err) });
    }
  };

  const handleUploadSubmit = (e) => {
    e.preventDefault();
    if (!uploadForm.file) {
      setNotice({ type: "error", text: "Please select a file to upload." });
      return;
    }
    const fd = new FormData();
    fd.append("file", uploadForm.file);
    fd.append("entityType", uploadForm.entityType.trim());
    fd.append("entityId", uploadForm.entityId.trim());
    uploadMutation.mutate(fd);
  };

  const handleCreateAudit = (e) => {
    e.preventDefault();
    let metadata;
    if (auditForm.metadataText.trim()) {
      try {
        metadata = JSON.parse(auditForm.metadataText);
      } catch {
        setNotice({ type: "error", text: "Metadata must be valid JSON." });
        return;
      }
    }
    createAuditMutation.mutate({
      action: auditForm.action.trim(),
      entityType: auditForm.entityType.trim(),
      entityId: auditForm.entityId.trim(),
      ...(metadata !== undefined ? { metadata } : {}),
    });
  };

  const docs = extractList(docsData).items;
  const { items: logs, total: auditTotal } = extractList(auditData);
  const auditTotalPages = Math.max(
    1,
    Math.ceil((auditTotal || logs.length) / LIMIT)
  );
  const selectedLog = extractData(logDetailData);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Documents & Audit Logs
          </h1>
          <p className="text-sm text-slate-500">
            Inspect uploaded verification files and platform-wide audit history.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {tab === "documents" ? (
            <button
              onClick={() => setShowUpload(true)}
              className="inline-flex items-center gap-2 rounded-lg bg-[#ff7a00] px-4 py-2 text-sm font-semibold text-white hover:bg-[#e06a00]"
            >
              <Upload className="h-4 w-4" />
              Upload Document
            </button>
          ) : (
            <button
              onClick={() => setShowCreateAudit(true)}
              className="inline-flex items-center gap-2 rounded-lg bg-[#ff7a00] px-4 py-2 text-sm font-semibold text-white hover:bg-[#e06a00]"
            >
              <Plus className="h-4 w-4" />
              Record Audit Log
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
      <div className="flex gap-2 border-b border-slate-200">
        <button
          onClick={() => setTab("documents")}
          className={`inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-semibold transition ${
            tab === "documents"
              ? "border-[#ff7a00] text-[#ff7a00]"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <FileText className="h-4 w-4" /> Documents Vault
        </button>
        <button
          onClick={() => setTab("audit")}
          className={`inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-semibold transition ${
            tab === "audit"
              ? "border-[#ff7a00] text-[#ff7a00]"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <ShieldCheck className="h-4 w-4" /> Audit Trail
        </button>
      </div>

      {tab === "documents" && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-3 rounded-xl border border-slate-200 bg-white p-4">
            <input
              type="text"
              value={docEntityType}
              onChange={(e) => setDocEntityType(e.target.value)}
              placeholder="Filter Entity Type (e.g., contractor, subcontractor, project)"
              className="min-w-[260px] flex-1 rounded-lg border border-slate-200 px-3 py-1.5 text-sm focus:border-[#ff7a00] focus:outline-none"
            />
            <input
              type="text"
              value={docEntityId}
              onChange={(e) => setDocEntityId(e.target.value)}
              placeholder="Filter Entity UUID"
              className="min-w-[260px] flex-1 rounded-lg border border-slate-200 px-3 py-1.5 text-sm focus:border-[#ff7a00] focus:outline-none"
            />
          </div>

          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
            {docsLoading ? (
              <div className="flex items-center justify-center py-16 text-slate-500">
                <Loader2 className="mr-2 h-5 w-5 animate-spin text-[#ff7a00]" />
                Loading documents...
              </div>
            ) : docsError ? (
              <div className="p-8 text-center text-sm text-rose-600">
                {apiError(docsErrObj)}
              </div>
            ) : docs.length === 0 ? (
              <div className="p-12 text-center text-sm text-slate-400">
                No documents found.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead>
                    <tr className="border-b border-slate-100 bg-slate-50/80">
                      <th className="px-5 py-3.5 text-[11px] font-bold uppercase text-slate-500">
                        File Name
                      </th>
                      <th className="px-5 py-3.5 text-[11px] font-bold uppercase text-slate-500">
                        Entity
                      </th>
                      <th className="px-5 py-3.5 text-[11px] font-bold uppercase text-slate-500">
                        MIME / Size
                      </th>
                      <th className="px-5 py-3.5 text-[11px] font-bold uppercase text-slate-500">
                        Uploaded
                      </th>
                      <th className="px-5 py-3.5 text-center text-[11px] font-bold uppercase text-slate-500">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {docs.map((doc) => (
                      <tr key={doc.id} className="hover:bg-slate-50/70">
                        <td className="px-5 py-3.5 text-sm font-semibold text-slate-900">
                          {doc.originalName || doc.filename || doc.key || doc.id}
                        </td>
                        <td className="px-5 py-3.5 text-xs text-slate-600">
                          <span className="font-semibold uppercase text-slate-700">
                            {doc.entityType || "—"}
                          </span>
                          <div className="font-mono text-[11px] text-slate-400">
                            {doc.entityId || "—"}
                          </div>
                        </td>
                        <td className="px-5 py-3.5 text-xs text-slate-500">
                          {doc.mimeType || "file"}{" "}
                          {doc.sizeBytes
                            ? `(${Math.round(doc.sizeBytes / 1024)} KB)`
                            : ""}
                        </td>
                        <td className="px-5 py-3.5 text-xs text-slate-500">
                          {doc.createdAt
                            ? new Date(doc.createdAt).toLocaleString()
                            : "—"}
                        </td>
                        <td className="px-5 py-3.5">
                          <div className="flex items-center justify-center gap-2">
                            <button
                              onClick={() => openDocumentUrl(doc.id)}
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:border-[#ff7a00] hover:text-[#ff7a00]"
                            >
                              <ExternalLink className="h-3.5 w-3.5" /> Open
                            </button>
                            <button
                              onClick={() => {
                                if (window.confirm("Delete this document?")) {
                                  deleteDocMutation.mutate(doc.id);
                                }
                              }}
                              disabled={deleteDocMutation.isPending}
                              className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-2.5 py-1 text-xs font-semibold text-rose-600 hover:bg-rose-50"
                            >
                              <Trash2 className="h-3.5 w-3.5" /> Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {tab === "audit" && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-3 rounded-xl border border-slate-200 bg-white p-4">
            <input
              type="text"
              value={auditEntityType}
              onChange={(e) => {
                setAuditEntityType(e.target.value);
                setAuditPage(1);
              }}
              placeholder="Filter Entity Type (e.g., user, project, tender)"
              className="min-w-[240px] flex-1 rounded-lg border border-slate-200 px-3 py-1.5 text-sm focus:border-[#ff7a00] focus:outline-none"
            />
            <input
              type="text"
              value={auditActorId}
              onChange={(e) => {
                setAuditActorId(e.target.value);
                setAuditPage(1);
              }}
              placeholder="Filter Actor User UUID"
              className="min-w-[240px] flex-1 rounded-lg border border-slate-200 px-3 py-1.5 text-sm focus:border-[#ff7a00] focus:outline-none"
            />
          </div>

          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
            {auditLoading ? (
              <div className="flex items-center justify-center py-16 text-slate-500">
                <Loader2 className="mr-2 h-5 w-5 animate-spin text-[#ff7a00]" />
                Loading audit logs...
              </div>
            ) : auditError ? (
              <div className="p-8 text-center text-sm text-rose-600">
                {apiError(auditErrObj)}
              </div>
            ) : logs.length === 0 ? (
              <div className="p-12 text-center text-sm text-slate-400">
                No audit entries found.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead>
                    <tr className="border-b border-slate-100 bg-slate-50/80">
                      <th className="px-5 py-3.5 text-[11px] font-bold uppercase text-slate-500">
                        Action
                      </th>
                      <th className="px-5 py-3.5 text-[11px] font-bold uppercase text-slate-500">
                        Entity
                      </th>
                      <th className="px-5 py-3.5 text-[11px] font-bold uppercase text-slate-500">
                        Actor
                      </th>
                      <th className="px-5 py-3.5 text-[11px] font-bold uppercase text-slate-500">
                        Timestamp
                      </th>
                      <th className="px-5 py-3.5 text-center text-[11px] font-bold uppercase text-slate-500">
                        Detail
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {logs.map((log) => (
                      <tr key={log.id} className="hover:bg-slate-50/70">
                        <td className="px-5 py-3.5">
                          <span
                            className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${statusBadgeClass(
                              log.action
                            )}`}
                          >
                            {log.action}
                          </span>
                        </td>
                        <td className="px-5 py-3.5 text-xs text-slate-700">
                          <div className="font-semibold">{log.entityType}</div>
                          <div className="font-mono text-[11px] text-slate-400">
                            {log.entityId}
                          </div>
                        </td>
                        <td className="px-5 py-3.5 text-xs text-slate-600">
                          {log.actor?.fullName ||
                            log.actorEmail ||
                            log.actorId ||
                            "System"}
                        </td>
                        <td className="px-5 py-3.5 text-xs text-slate-500">
                          {log.createdAt
                            ? new Date(log.createdAt).toLocaleString()
                            : "—"}
                        </td>
                        <td className="px-5 py-3.5 text-center">
                          <button
                            onClick={() => setSelectedLogId(log.id)}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:border-[#ff7a00] hover:text-[#ff7a00]"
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
                Page <strong>{auditPage}</strong> of{" "}
                <strong>{auditTotalPages}</strong> ({auditTotal} total)
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  disabled={auditPage <= 1}
                  onClick={() => setAuditPage((p) => Math.max(1, p - 1))}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 font-medium disabled:opacity-40"
                >
                  <ChevronLeft className="h-3.5 w-3.5" /> Prev
                </button>
                <button
                  disabled={auditPage >= auditTotalPages}
                  onClick={() => setAuditPage((p) => p + 1)}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 font-medium disabled:opacity-40"
                >
                  Next <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Upload Document Modal */}
      {showUpload && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900">Upload Document</h3>
              <button
                onClick={() => setShowUpload(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleUploadSubmit} className="mt-4 space-y-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Entity Type *
                </label>
                <input
                  required
                  type="text"
                  value={uploadForm.entityType}
                  onChange={(e) =>
                    setUploadForm({ ...uploadForm, entityType: e.target.value })
                  }
                  placeholder="project, subcontractor, contractor, user..."
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Entity UUID *
                </label>
                <input
                  required
                  type="text"
                  value={uploadForm.entityId}
                  onChange={(e) =>
                    setUploadForm({ ...uploadForm, entityId: e.target.value })
                  }
                  placeholder="UUID of target record"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  File *
                </label>
                <input
                  required
                  type="file"
                  onChange={(e) =>
                    setUploadForm({
                      ...uploadForm,
                      file: e.target.files?.[0] || null,
                    })
                  }
                  className="w-full rounded-lg border border-slate-200 p-2 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowUpload(false)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={uploadMutation.isPending}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#ff7a00] px-4 py-2 text-sm font-semibold text-white hover:bg-[#e06a00] disabled:opacity-50"
                >
                  {uploadMutation.isPending && (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  )}
                  Upload
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Create Audit Log Modal */}
      {showCreateAudit && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900">
                Record Audit Log
              </h3>
              <button
                onClick={() => setShowCreateAudit(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleCreateAudit} className="mt-4 space-y-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Action *
                </label>
                <input
                  required
                  type="text"
                  value={auditForm.action}
                  onChange={(e) =>
                    setAuditForm({ ...auditForm, action: e.target.value })
                  }
                  placeholder="e.g., MANUAL_REVIEW, COMPLIANCE_CHECK"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Entity Type *
                </label>
                <input
                  required
                  type="text"
                  value={auditForm.entityType}
                  onChange={(e) =>
                    setAuditForm({ ...auditForm, entityType: e.target.value })
                  }
                  placeholder="e.g., project, company, subcontractor"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Entity ID *
                </label>
                <input
                  required
                  type="text"
                  value={auditForm.entityId}
                  onChange={(e) =>
                    setAuditForm({ ...auditForm, entityId: e.target.value })
                  }
                  placeholder="Record identifier"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Metadata JSON (optional)
                </label>
                <textarea
                  rows={3}
                  value={auditForm.metadataText}
                  onChange={(e) =>
                    setAuditForm({ ...auditForm, metadataText: e.target.value })
                  }
                  placeholder='{"note": "Verified offline receipt"}'
                  className="w-full rounded-lg border border-slate-200 p-2.5 font-mono text-xs"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreateAudit(false)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createAuditMutation.isPending}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#ff7a00] px-4 py-2 text-sm font-semibold text-white hover:bg-[#e06a00] disabled:opacity-50"
                >
                  {createAuditMutation.isPending && (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  )}
                  Save Entry
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Inspect Audit Log Modal */}
      {selectedLogId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900">
                Audit Log Detail
              </h3>
              <button
                onClick={() => setSelectedLogId(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {logDetailLoading ? (
              <div className="flex items-center justify-center py-10 text-slate-500">
                <Loader2 className="mr-2 h-5 w-5 animate-spin text-[#ff7a00]" />
                Loading entry...
              </div>
            ) : selectedLog ? (
              <div className="mt-4 space-y-3 text-sm">
                <div className="grid grid-cols-2 gap-3 rounded-lg bg-slate-50 p-3">
                  <div>
                    <div className="text-xs text-slate-400">Action</div>
                    <div className="font-semibold text-slate-800">
                      {selectedLog.action}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-400">Entity Type</div>
                    <div className="font-semibold text-slate-800">
                      {selectedLog.entityType}
                    </div>
                  </div>
                  <div className="col-span-2">
                    <div className="text-xs text-slate-400">Entity ID</div>
                    <div className="font-mono text-xs text-slate-700">
                      {selectedLog.entityId}
                    </div>
                  </div>
                  <div className="col-span-2">
                    <div className="text-xs text-slate-400">Actor</div>
                    <div className="text-slate-700">
                      {selectedLog.actor?.fullName ||
                        selectedLog.actorId ||
                        "System"}
                    </div>
                  </div>
                </div>
                <div>
                  <div className="mb-1 text-xs font-semibold text-slate-500">
                    Metadata
                  </div>
                  <pre className="max-h-60 overflow-auto rounded-lg bg-slate-900 p-3 text-xs text-slate-100">
                    {JSON.stringify(selectedLog.metadata ?? {}, null, 2)}
                  </pre>
                </div>
              </div>
            ) : (
              <div className="py-6 text-center text-sm text-slate-500">
                Entry not found.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
