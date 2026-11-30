import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  CreditCard,
  Plus,
  Loader2,
  RotateCcw,
  CheckCircle,
  X,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { paymentsApi, extractList, apiError } from "../../api";
import { statusBadgeClass } from "../../theme/colors";

const LIMIT = 15;

export default function Payments() {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [notice, setNotice] = useState({ type: "", text: "" });

  const [showCreate, setShowCreate] = useState(false);
  const [createForm, setCreateForm] = useState({
    amount: "",
    currency: "INR",
    paymentMethod: "bank_transfer",
    description: "",
    transactionId: "",
  });

  const [statusModal, setStatusModal] = useState(null);
  const [statusForm, setStatusForm] = useState({
    status: "completed",
    transactionId: "",
    remarks: "",
  });

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ["payments", status, page],
    queryFn: () =>
      paymentsApi.list({
        page,
        limit: LIMIT,
        ...(status ? { status } : {}),
      }),
  });

  const createMutation = useMutation({
    mutationFn: (payload) => paymentsApi.create(payload),
    onSuccess: () => {
      setNotice({ type: "success", text: "Payment record created." });
      setShowCreate(false);
      setCreateForm({
        amount: "",
        currency: "INR",
        paymentMethod: "bank_transfer",
        description: "",
        transactionId: "",
      });
      queryClient.invalidateQueries({ queryKey: ["payments"] });
    },
    onError: (err) => setNotice({ type: "error", text: apiError(err) }),
  });

  const updateStatusMutation = useMutation({
    mutationFn: ({ id, payload }) => paymentsApi.updateStatus(id, payload),
    onSuccess: () => {
      setNotice({ type: "success", text: "Payment status updated." });
      setStatusModal(null);
      queryClient.invalidateQueries({ queryKey: ["payments"] });
    },
    onError: (err) => setNotice({ type: "error", text: apiError(err) }),
  });

  const refundMutation = useMutation({
    mutationFn: ({ id, reason }) => paymentsApi.refund(id, reason),
    onSuccess: () => {
      setNotice({ type: "success", text: "Payment refunded." });
      queryClient.invalidateQueries({ queryKey: ["payments"] });
    },
    onError: (err) => setNotice({ type: "error", text: apiError(err) }),
  });

  const { items, total } = extractList(data);
  const totalPages = Math.max(1, Math.ceil((total || items.length) / LIMIT));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Payments</h1>
          <p className="text-sm text-slate-500">
            Track platform disbursements, update settlement status, and issue refunds.
          </p>
        </div>

        <button
          onClick={() => setShowCreate(true)}
          className="inline-flex items-center gap-2 rounded-lg bg-[#ff7a00] px-4 py-2 text-sm font-semibold text-white hover:bg-[#e06a00]"
        >
          <Plus className="h-4 w-4" /> Record Payment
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

      {/* Filter Bar */}
      <div className="flex flex-wrap gap-2 rounded-xl border border-slate-200 bg-white p-4">
        {[
          { key: "", label: "All" },
          { key: "pending", label: "Pending" },
          { key: "processing", label: "Processing" },
          { key: "completed", label: "Completed" },
          { key: "failed", label: "Failed" },
          { key: "refunded", label: "Refunded" },
        ].map((f) => (
          <button
            key={f.key || "all"}
            onClick={() => {
              setStatus(f.key);
              setPage(1);
            }}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
              status === f.key
                ? "bg-[#ff7a00] text-white"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        {isLoading ? (
          <div className="flex items-center justify-center py-16 text-slate-500">
            <Loader2 className="mr-2 h-5 w-5 animate-spin text-[#ff7a00]" />
            Loading payments...
          </div>
        ) : isError ? (
          <div className="p-8 text-center text-sm text-rose-600">
            {apiError(error)}
          </div>
        ) : items.length === 0 ? (
          <div className="p-12 text-center text-sm text-slate-400">
            No payments match the filter.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/80">
                  <th className="px-5 py-3.5 text-[11px] font-bold uppercase text-slate-500">
                    Transaction
                  </th>
                  <th className="px-5 py-3.5 text-[11px] font-bold uppercase text-slate-500">
                    Method / Description
                  </th>
                  <th className="px-5 py-3.5 text-[11px] font-bold uppercase text-slate-500">
                    Amount
                  </th>
                  <th className="px-5 py-3.5 text-[11px] font-bold uppercase text-slate-500">
                    Status
                  </th>
                  <th className="px-5 py-3.5 text-center text-[11px] font-bold uppercase text-slate-500">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-2.5">
                        <CreditCard className="h-4 w-4 text-[#ff7a00]" />
                        <div>
                          <div className="font-mono text-xs font-semibold text-slate-800">
                            {p.transactionId || p.id.slice(0, 8)}
                          </div>
                          <div className="text-[11px] text-slate-400">
                            {p.createdAt
                              ? new Date(p.createdAt).toLocaleString()
                              : "—"}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-600">
                      <div className="font-semibold uppercase text-slate-700">
                        {(p.paymentMethod || "manual").replace(/_/g, " ")}
                      </div>
                      <div className="text-slate-400">
                        {p.description || "—"}
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-sm font-bold text-slate-900">
                      {p.currency || "INR"}{" "}
                      {Number(p.amount || 0).toLocaleString("en-IN")}
                    </td>
                    <td className="px-5 py-3.5">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${statusBadgeClass(
                          p.status
                        )}`}
                      >
                        {p.status}
                      </span>
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center justify-center gap-2">
                        <button
                          onClick={() => {
                            setStatusModal(p);
                            setStatusForm({
                              status: p.status || "completed",
                              transactionId: p.transactionId || "",
                              remarks: "",
                            });
                          }}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:border-[#ff7a00] hover:text-[#ff7a00]"
                        >
                          <CheckCircle className="h-3.5 w-3.5" /> Status
                        </button>
                        {p.status !== "refunded" && (
                          <button
                            onClick={() => {
                              const reason = window.prompt(
                                "Refund reason (optional):"
                              );
                              if (reason !== null) {
                                refundMutation.mutate({
                                  id: p.id,
                                  reason: reason.trim(),
                                });
                              }
                            }}
                            className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-2.5 py-1 text-xs font-semibold text-rose-600 hover:bg-rose-50"
                          >
                            <RotateCcw className="h-3.5 w-3.5" /> Refund
                          </button>
                        )}
                      </div>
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

      {/* Create Payment Modal */}
      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900">
                Record Payment
              </h3>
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
                createMutation.mutate({
                  amount: Number(createForm.amount),
                  currency: createForm.currency,
                  paymentMethod: createForm.paymentMethod,
                  ...(createForm.description.trim()
                    ? { description: createForm.description.trim() }
                    : {}),
                  ...(createForm.transactionId.trim()
                    ? { transactionId: createForm.transactionId.trim() }
                    : {}),
                });
              }}
              className="mt-4 space-y-3"
            >
              <input
                required
                type="number"
                min={0.01}
                step="any"
                placeholder="Amount *"
                value={createForm.amount}
                onChange={(e) =>
                  setCreateForm({ ...createForm, amount: e.target.value })
                }
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
              <select
                value={createForm.paymentMethod}
                onChange={(e) =>
                  setCreateForm({
                    ...createForm,
                    paymentMethod: e.target.value,
                  })
                }
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              >
                <option value="bank_transfer">Bank Transfer</option>
                <option value="upi">UPI</option>
                <option value="card">Card</option>
                <option value="cash">Cash</option>
              </select>
              <input
                placeholder="Transaction Reference ID"
                value={createForm.transactionId}
                onChange={(e) =>
                  setCreateForm({
                    ...createForm,
                    transactionId: e.target.value,
                  })
                }
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
              <textarea
                rows={2}
                placeholder="Description"
                value={createForm.description}
                onChange={(e) =>
                  setCreateForm({ ...createForm, description: e.target.value })
                }
                className="w-full rounded-lg border border-slate-200 p-2 text-sm"
              />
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
                  Save
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Update Status Modal */}
      {statusModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <h3 className="text-lg font-bold text-slate-900">
              Update Payment Status
            </h3>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                updateStatusMutation.mutate({
                  id: statusModal.id,
                  payload: {
                    status: statusForm.status,
                    ...(statusForm.transactionId.trim()
                      ? { transactionId: statusForm.transactionId.trim() }
                      : {}),
                    ...(statusForm.remarks.trim()
                      ? { remarks: statusForm.remarks.trim() }
                      : {}),
                  },
                });
              }}
              className="mt-4 space-y-3"
            >
              <select
                value={statusForm.status}
                onChange={(e) =>
                  setStatusForm({ ...statusForm, status: e.target.value })
                }
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              >
                <option value="pending">pending</option>
                <option value="processing">processing</option>
                <option value="completed">completed</option>
                <option value="failed">failed</option>
                <option value="refunded">refunded</option>
              </select>
              <input
                placeholder="Transaction ID"
                value={statusForm.transactionId}
                onChange={(e) =>
                  setStatusForm({
                    ...statusForm,
                    transactionId: e.target.value,
                  })
                }
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
              <textarea
                rows={2}
                placeholder="Remarks"
                value={statusForm.remarks}
                onChange={(e) =>
                  setStatusForm({ ...statusForm, remarks: e.target.value })
                }
                className="w-full rounded-lg border border-slate-200 p-2 text-sm"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setStatusModal(null)}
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
    </div>
  );
}
