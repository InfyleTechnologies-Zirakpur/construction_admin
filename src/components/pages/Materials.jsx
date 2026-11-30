import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Package,
  Plus,
  Loader2,
  X,
  ArrowLeftRight,
  CheckCircle,
  XCircle,
} from "lucide-react";
import {
  materialsApi,
  projectsApi,
  extractList,
  apiError,
} from "../../api";
import { statusBadgeClass } from "../../theme/colors";

export default function Materials() {
  const queryClient = useQueryClient();
  const [tab, setTab] = useState("catalog");
  const [notice, setNotice] = useState({ type: "", text: "" });

  // Catalog Create/Edit modal
  const [showMatModal, setShowMatModal] = useState(false);
  const [editingMat, setEditingMat] = useState(null);
  const [matForm, setMatForm] = useState({
    name: "",
    unit: "bags",
    category: "",
    defaultRate: "",
    description: "",
  });

  // Site Inventory selectors
  const [projectId, setProjectId] = useState("");
  const [siteId, setSiteId] = useState("");
  const [txTypeFilter, setTxTypeFilter] = useState("");
  const [showTxModal, setShowTxModal] = useState(false);
  const [txForm, setTxForm] = useState({
    materialId: "",
    type: "purchase",
    date: new Date().toISOString().slice(0, 10),
    quantity: 1,
    rate: "",
    supplier: "",
    remarks: "",
  });

  const { data: catalogRes, isLoading: catalogLoading } = useQuery({
    queryKey: ["materials-catalog"],
    queryFn: () => materialsApi.list({ limit: 100 }),
  });
  const catalog = extractList(catalogRes).items;

  const { data: projectsRes } = useQuery({
    queryKey: ["materials-projects"],
    queryFn: () => projectsApi.list({ limit: 100 }),
    enabled: tab === "site",
  });
  const projects = extractList(projectsRes).items;

  useEffect(() => {
    if (!projectId && projects.length > 0) setProjectId(projects[0].id);
  }, [projects, projectId]);

  const { data: sitesRes } = useQuery({
    queryKey: ["materials-sites", projectId],
    queryFn: () => projectsApi.sites(projectId),
    enabled: tab === "site" && Boolean(projectId),
  });
  const sites = extractList(sitesRes).items;

  useEffect(() => {
    if (sites.length > 0 && !sites.some((s) => s.id === siteId)) {
      setSiteId(sites[0].id);
    } else if (sites.length === 0) {
      setSiteId("");
    }
  }, [sites, siteId]);

  const { data: stockRes, isLoading: stockLoading } = useQuery({
    queryKey: ["site-stock", siteId],
    queryFn: () => materialsApi.siteStock(siteId),
    enabled: tab === "site" && Boolean(siteId),
  });

  const { data: txRes, isLoading: txLoading } = useQuery({
    queryKey: ["site-transactions", siteId, txTypeFilter],
    queryFn: () =>
      materialsApi.siteTransactions(siteId, {
        limit: 50,
        ...(txTypeFilter ? { type: txTypeFilter } : {}),
      }),
    enabled: tab === "site" && Boolean(siteId),
  });

  const saveMaterialMutation = useMutation({
    mutationFn: ({ id, payload }) =>
      id ? materialsApi.update(id, payload) : materialsApi.create(payload),
    onSuccess: () => {
      setNotice({ type: "success", text: "Material catalog saved." });
      setShowMatModal(false);
      setEditingMat(null);
      queryClient.invalidateQueries({ queryKey: ["materials-catalog"] });
    },
    onError: (err) => setNotice({ type: "error", text: apiError(err) }),
  });

  const createTxMutation = useMutation({
    mutationFn: (payload) => materialsApi.createSiteTransaction(siteId, payload),
    onSuccess: () => {
      setNotice({ type: "success", text: "Material transaction recorded." });
      setShowTxModal(false);
      queryClient.invalidateQueries({ queryKey: ["site-stock", siteId] });
      queryClient.invalidateQueries({
        queryKey: ["site-transactions", siteId],
      });
    },
    onError: (err) => setNotice({ type: "error", text: apiError(err) }),
  });

  const reqStatusMutation = useMutation({
    mutationFn: ({ id, payload }) =>
      materialsApi.updateRequestStatus(id, payload),
    onSuccess: () => {
      setNotice({ type: "success", text: "Requisition status updated." });
      queryClient.invalidateQueries({ queryKey: ["site-stock", siteId] });
      queryClient.invalidateQueries({
        queryKey: ["site-transactions", siteId],
      });
    },
    onError: (err) => setNotice({ type: "error", text: apiError(err) }),
  });

  const stockItems = extractList(stockRes).items;
  const transactions = extractList(txRes).items;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Materials & Site Inventory
          </h1>
          <p className="text-sm text-slate-500">
            Manage master material catalog, live site stock balances, and requisition approvals.
          </p>
        </div>

        {tab === "catalog" ? (
          <button
            onClick={() => {
              setEditingMat(null);
              setMatForm({
                name: "",
                unit: "bags",
                category: "",
                defaultRate: "",
                description: "",
              });
              setShowMatModal(true);
            }}
            className="inline-flex items-center gap-2 rounded-lg bg-[#ff7a00] px-4 py-2 text-sm font-semibold text-white hover:bg-[#e06a00]"
          >
            <Plus className="h-4 w-4" /> Add Material
          </button>
        ) : (
          siteId && (
            <button
              onClick={() => {
                setTxForm({
                  materialId: catalog[0]?.id || "",
                  type: "purchase",
                  date: new Date().toISOString().slice(0, 10),
                  quantity: 1,
                  rate: "",
                  supplier: "",
                  remarks: "",
                });
                setShowTxModal(true);
              }}
              className="inline-flex items-center gap-2 rounded-lg bg-[#ff7a00] px-4 py-2 text-sm font-semibold text-white hover:bg-[#e06a00]"
            >
              <ArrowLeftRight className="h-4 w-4" /> Record Transaction
            </button>
          )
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

      {/* Tabs */}
      <div className="flex gap-2 border-b border-slate-200">
        <button
          onClick={() => setTab("catalog")}
          className={`border-b-2 px-4 py-2.5 text-sm font-semibold ${
            tab === "catalog"
              ? "border-[#ff7a00] text-[#ff7a00]"
              : "border-transparent text-slate-500"
          }`}
        >
          Master Catalog ({catalog.length})
        </button>
        <button
          onClick={() => setTab("site")}
          className={`border-b-2 px-4 py-2.5 text-sm font-semibold ${
            tab === "site"
              ? "border-[#ff7a00] text-[#ff7a00]"
              : "border-transparent text-slate-500"
          }`}
        >
          Site Stock & Transactions
        </button>
      </div>

      {tab === "catalog" && (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          {catalogLoading ? (
            <div className="flex items-center justify-center py-14 text-slate-500">
              <Loader2 className="mr-2 h-5 w-5 animate-spin text-[#ff7a00]" />
              Loading catalog...
            </div>
          ) : catalog.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-400">
              No materials in catalog yet.
            </div>
          ) : (
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/80">
                  <th className="px-5 py-3.5 text-[11px] font-bold uppercase text-slate-500">
                    Material
                  </th>
                  <th className="px-5 py-3.5 text-[11px] font-bold uppercase text-slate-500">
                    Category
                  </th>
                  <th className="px-5 py-3.5 text-[11px] font-bold uppercase text-slate-500">
                    Unit
                  </th>
                  <th className="px-5 py-3.5 text-[11px] font-bold uppercase text-slate-500">
                    Default Rate
                  </th>
                  <th className="px-5 py-3.5 text-center text-[11px] font-bold uppercase text-slate-500">
                    Action
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {catalog.map((m) => (
                  <tr key={m.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-2.5">
                        <Package className="h-4 w-4 text-[#ff7a00]" />
                        <span className="text-sm font-semibold text-slate-900">
                          {m.name}
                        </span>
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-600">
                      {m.category || "General"}
                    </td>
                    <td className="px-5 py-3.5 text-xs font-medium text-slate-700">
                      {m.unit}
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-700">
                      {m.defaultRate != null
                        ? `₹${Number(m.defaultRate).toLocaleString("en-IN")}`
                        : "—"}
                    </td>
                    <td className="px-5 py-3.5 text-center">
                      <button
                        onClick={() => {
                          setEditingMat(m);
                          setMatForm({
                            name: m.name || "",
                            unit: m.unit || "bags",
                            category: m.category || "",
                            defaultRate: m.defaultRate ?? "",
                            description: m.description || "",
                          });
                          setShowMatModal(true);
                        }}
                        className="rounded-lg border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-700 hover:border-[#ff7a00] hover:text-[#ff7a00]"
                      >
                        Edit
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {tab === "site" && (
        <div className="space-y-6">
          <div className="grid gap-4 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-3">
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
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-500">
                Transaction Type
              </label>
              <select
                value={txTypeFilter}
                onChange={(e) => setTxTypeFilter(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              >
                <option value="">All Types</option>
                <option value="purchase">Purchase</option>
                <option value="request">Request</option>
                <option value="issue">Issue</option>
                <option value="consumption">Consumption</option>
                <option value="return">Return</option>
              </select>
            </div>
          </div>

          {!siteId ? (
            <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-400">
              Select a project and site to inspect stock and transactions.
            </div>
          ) : (
            <>
              {/* Stock Balance */}
              <div className="rounded-xl border border-slate-200 bg-white p-5">
                <h2 className="text-base font-bold text-slate-900">
                  Live Site Stock Balance
                </h2>
                {stockLoading ? (
                  <div className="py-6 text-sm text-slate-400">
                    Loading stock...
                  </div>
                ) : stockItems.length === 0 ? (
                  <div className="py-6 text-sm text-slate-400">
                    No stock recorded on this site yet.
                  </div>
                ) : (
                  <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    {stockItems.map((s, i) => (
                      <div
                        key={s.materialId || i}
                        className="rounded-lg border border-slate-200 bg-slate-50 p-3.5"
                      >
                        <div className="text-xs font-semibold text-slate-500">
                          {s.materialName || s.material?.name || "Material"}
                        </div>
                        <div className="mt-1 text-xl font-bold text-slate-900">
                          {s.currentStock ?? s.balance ?? s.quantity ?? 0}{" "}
                          <span className="text-xs font-normal text-slate-500">
                            {s.unit || s.material?.unit || ""}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Transactions */}
              <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
                <div className="border-b border-slate-100 px-5 py-4">
                  <h2 className="text-base font-bold text-slate-900">
                    Site Material Transactions ({transactions.length})
                  </h2>
                </div>
                {txLoading ? (
                  <div className="py-8 text-center text-sm text-slate-400">
                    Loading transactions...
                  </div>
                ) : transactions.length === 0 ? (
                  <div className="p-8 text-center text-sm text-slate-400">
                    No transactions recorded.
                  </div>
                ) : (
                  <table className="w-full text-left">
                    <thead>
                      <tr className="border-b border-slate-100 bg-slate-50/80">
                        <th className="px-5 py-3 text-[11px] font-bold uppercase text-slate-500">
                          Date / Type
                        </th>
                        <th className="px-5 py-3 text-[11px] font-bold uppercase text-slate-500">
                          Material
                        </th>
                        <th className="px-5 py-3 text-[11px] font-bold uppercase text-slate-500">
                          Qty / Total
                        </th>
                        <th className="px-5 py-3 text-[11px] font-bold uppercase text-slate-500">
                          Status
                        </th>
                        <th className="px-5 py-3 text-center text-[11px] font-bold uppercase text-slate-500">
                          Requisition Action
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {transactions.map((tx) => (
                        <tr key={tx.id}>
                          <td className="px-5 py-3 text-xs">
                            <div className="font-semibold text-slate-800">
                              {tx.date}
                            </div>
                            <div className="uppercase text-slate-400">
                              {tx.type}
                            </div>
                          </td>
                          <td className="px-5 py-3 text-sm font-medium text-slate-800">
                            {tx.material?.name || tx.materialId}
                          </td>
                          <td className="px-5 py-3 text-xs text-slate-700">
                            {tx.quantity}{" "}
                            {tx.totalCost != null
                              ? `(₹${Number(tx.totalCost).toLocaleString("en-IN")})`
                              : ""}
                          </td>
                          <td className="px-5 py-3">
                            <span
                              className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${statusBadgeClass(
                                tx.requestStatus || "completed"
                              )}`}
                            >
                              {tx.requestStatus || "recorded"}
                            </span>
                          </td>
                          <td className="px-5 py-3 text-center">
                            {tx.type === "request" &&
                              (!tx.requestStatus ||
                                tx.requestStatus === "pending") && (
                                <div className="flex justify-center gap-1.5">
                                  <button
                                    onClick={() =>
                                      reqStatusMutation.mutate({
                                        id: tx.id,
                                        payload: { requestStatus: "approved" },
                                      })
                                    }
                                    className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white"
                                  >
                                    <CheckCircle className="h-3 w-3" /> Approve
                                  </button>
                                  <button
                                    onClick={() =>
                                      reqStatusMutation.mutate({
                                        id: tx.id,
                                        payload: { requestStatus: "fulfilled", fulfillmentType: "issue" },
                                      })
                                    }
                                    className="rounded-lg bg-[#ff7a00] px-2.5 py-1 text-xs font-semibold text-white"
                                  >
                                    Fulfill
                                  </button>
                                  <button
                                    onClick={() =>
                                      reqStatusMutation.mutate({
                                        id: tx.id,
                                        payload: { requestStatus: "rejected" },
                                      })
                                    }
                                    className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-2.5 py-1 text-xs font-semibold text-rose-600"
                                  >
                                    <XCircle className="h-3 w-3" /> Reject
                                  </button>
                                </div>
                              )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </>
          )}
        </div>
      )}

      {/* Material Catalog Modal */}
      {showMatModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900">
                {editingMat ? "Edit Material" : "Add Material"}
              </h3>
              <button
                onClick={() => setShowMatModal(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                saveMaterialMutation.mutate({
                  id: editingMat?.id,
                  payload: {
                    name: matForm.name.trim(),
                    unit: matForm.unit.trim(),
                    ...(matForm.category.trim()
                      ? { category: matForm.category.trim() }
                      : {}),
                    ...(matForm.defaultRate !== ""
                      ? { defaultRate: Number(matForm.defaultRate) }
                      : {}),
                    ...(matForm.description.trim()
                      ? { description: matForm.description.trim() }
                      : {}),
                  },
                });
              }}
              className="mt-4 space-y-3"
            >
              <input
                required
                placeholder="Material Name *"
                value={matForm.name}
                onChange={(e) =>
                  setMatForm({ ...matForm, name: e.target.value })
                }
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
              <input
                required
                placeholder="Unit (e.g., bags, tons, kg) *"
                value={matForm.unit}
                onChange={(e) =>
                  setMatForm({ ...matForm, unit: e.target.value })
                }
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
              <input
                placeholder="Category (e.g., Cement, Steel)"
                value={matForm.category}
                onChange={(e) =>
                  setMatForm({ ...matForm, category: e.target.value })
                }
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
              <input
                type="number"
                placeholder="Default Rate (₹)"
                value={matForm.defaultRate}
                onChange={(e) =>
                  setMatForm({ ...matForm, defaultRate: e.target.value })
                }
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
              <textarea
                rows={2}
                placeholder="Description"
                value={matForm.description}
                onChange={(e) =>
                  setMatForm({ ...matForm, description: e.target.value })
                }
                className="w-full rounded-lg border border-slate-200 p-2 text-sm"
              />
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowMatModal(false)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saveMaterialMutation.isPending}
                  className="rounded-lg bg-[#ff7a00] px-4 py-2 text-sm font-semibold text-white"
                >
                  Save
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Record Site Transaction Modal */}
      {showTxModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900">
                Record Material Transaction
              </h3>
              <button
                onClick={() => setShowTxModal(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                createTxMutation.mutate({
                  materialId: txForm.materialId,
                  type: txForm.type,
                  date: txForm.date,
                  quantity: Number(txForm.quantity),
                  ...(txForm.rate !== "" ? { rate: Number(txForm.rate) } : {}),
                  ...(txForm.supplier.trim()
                    ? { supplier: txForm.supplier.trim() }
                    : {}),
                  ...(txForm.remarks.trim()
                    ? { remarks: txForm.remarks.trim() }
                    : {}),
                });
              }}
              className="mt-4 space-y-3"
            >
              <select
                required
                value={txForm.materialId}
                onChange={(e) =>
                  setTxForm({ ...txForm, materialId: e.target.value })
                }
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              >
                <option value="">Select Material *</option>
                {catalog.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name} ({m.unit})
                  </option>
                ))}
              </select>
              <select
                value={txForm.type}
                onChange={(e) => setTxForm({ ...txForm, type: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              >
                <option value="purchase">Purchase</option>
                <option value="request">Request</option>
                <option value="issue">Issue</option>
                <option value="consumption">Consumption</option>
                <option value="return">Return</option>
              </select>
              <input
                required
                type="date"
                value={txForm.date}
                onChange={(e) => setTxForm({ ...txForm, date: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  required
                  type="number"
                  min={0.01}
                  step="any"
                  placeholder="Quantity *"
                  value={txForm.quantity}
                  onChange={(e) =>
                    setTxForm({ ...txForm, quantity: e.target.value })
                  }
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                />
                <input
                  type="number"
                  placeholder="Unit Rate (₹)"
                  value={txForm.rate}
                  onChange={(e) =>
                    setTxForm({ ...txForm, rate: e.target.value })
                  }
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <input
                placeholder="Supplier"
                value={txForm.supplier}
                onChange={(e) =>
                  setTxForm({ ...txForm, supplier: e.target.value })
                }
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
              <textarea
                rows={2}
                placeholder="Remarks"
                value={txForm.remarks}
                onChange={(e) =>
                  setTxForm({ ...txForm, remarks: e.target.value })
                }
                className="w-full rounded-lg border border-slate-200 p-2 text-sm"
              />
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowTxModal(false)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createTxMutation.isPending}
                  className="rounded-lg bg-[#ff7a00] px-4 py-2 text-sm font-semibold text-white"
                >
                  Record
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
