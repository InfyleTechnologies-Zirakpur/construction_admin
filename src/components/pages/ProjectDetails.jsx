import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  ChevronLeft,
  Loader2,
  MapPin,
  IndianRupee,
  Layers,
  Calendar,
  Plus,
  UserPlus,
  UserMinus,
  Edit2,
  X,
  Save,
  ExternalLink,
} from "lucide-react";
import {
  projectsApi,
  siteEngineersApi,
  extractList,
  extractData,
  apiError,
} from "../../api";
import { statusBadgeClass } from "../../theme/colors";

// Matches backend UpdateProjectDto: @IsEnum(['draft', 'active', 'completed', 'archived'])
const STATUS_OPTIONS = [
  { key: "draft", label: "Draft" },
  { key: "active", label: "Active" },
  { key: "completed", label: "Completed" },
  { key: "archived", label: "Archived" },
];

export default function ProjectDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [selectedStatus, setSelectedStatus] = useState("active");
  const [notice, setNotice] = useState({ type: "", text: "" });
  const [editProject, setEditProject] = useState(null);
  const [siteModal, setSiteModal] = useState(null); // null | { mode: 'create' | 'edit', site?: obj }
  const [assignSiteId, setAssignSiteId] = useState(null);
  const [selectedEngineerId, setSelectedEngineerId] = useState("");

  const { data: projectData, isLoading: projectLoading, isError, error } =
    useQuery({
      queryKey: ["project-detail", id],
      queryFn: () => projectsApi.get(id),
    });

  const { data: sitesData, isLoading: sitesLoading } = useQuery({
    queryKey: ["project-sites", id],
    queryFn: () => projectsApi.sites(id),
  });

  const engineersQuery = useQuery({
    queryKey: ["site-engineers-list"],
    queryFn: () => siteEngineersApi.list(),
  });

  const project = extractData(projectData);
  const sites = extractList(sitesData).items;
  const engineers = extractList(engineersQuery.data).items;

  useEffect(() => {
    if (project?.status) {
      setSelectedStatus(project.status);
    }
  }, [project]);

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ["project-detail", id] });
    queryClient.invalidateQueries({ queryKey: ["project-sites", id] });
    queryClient.invalidateQueries({ queryKey: ["projects"] });
  };

  const updateMutation = useMutation({
    mutationFn: (payload) => projectsApi.update(id, payload),
    onSuccess: () => {
      setNotice({ type: "success", text: "Project updated successfully" });
      setEditProject(null);
      invalidate();
    },
    onError: (err) => setNotice({ type: "error", text: apiError(err) }),
  });

  const createSiteMutation = useMutation({
    mutationFn: (payload) => projectsApi.createSite(id, payload),
    onSuccess: () => {
      setNotice({ type: "success", text: "Site created successfully" });
      setSiteModal(null);
      invalidate();
    },
    onError: (err) => setNotice({ type: "error", text: apiError(err) }),
  });

  const updateSiteMutation = useMutation({
    mutationFn: ({ siteId, payload }) => projectsApi.updateSite(siteId, payload),
    onSuccess: () => {
      setNotice({ type: "success", text: "Site updated successfully" });
      setSiteModal(null);
      invalidate();
    },
    onError: (err) => setNotice({ type: "error", text: apiError(err) }),
  });

  const assignMutation = useMutation({
    mutationFn: ({ siteId, userId }) =>
      projectsApi.assignEngineer(siteId, userId),
    onSuccess: () => {
      setNotice({ type: "success", text: "Site engineer assigned" });
      setAssignSiteId(null);
      setSelectedEngineerId("");
      invalidate();
    },
    onError: (err) => setNotice({ type: "error", text: apiError(err) }),
  });

  const removeEngineerMutation = useMutation({
    mutationFn: ({ siteId, assignmentId }) =>
      projectsApi.removeEngineer(siteId, assignmentId),
    onSuccess: () => {
      setNotice({ type: "success", text: "Engineer removed from site" });
      invalidate();
    },
    onError: (err) => setNotice({ type: "error", text: apiError(err) }),
  });

  const formatBudget = (budget) => {
    if (budget == null || budget === "") return "—";
    const num = Number(budget);
    if (Number.isNaN(num)) return budget;
    if (num >= 10000000) return `₹${(num / 10000000).toFixed(2)} Cr`;
    if (num >= 100000) return `₹${(num / 100000).toFixed(2)} Lakh`;
    return `₹${num.toLocaleString("en-IN")}`;
  };

  if (projectLoading) {
    return (
      <div className="flex h-96 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (isError || !project) {
    return (
      <div className="rounded-2xl border border-red-200 bg-white p-12 text-center">
        <p className="text-sm font-semibold text-red-600">
          {apiError(error) || "Project not found"}
        </p>
        <button
          onClick={() => navigate("/projects")}
          className="mt-4 rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-white hover:bg-orange-600"
        >
          Back to Projects
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <button
          onClick={() => navigate("/projects")}
          className="inline-flex items-center gap-2 text-xs font-semibold text-slate-500 hover:text-primary transition-colors"
        >
          <ChevronLeft size={16} /> Back to Projects
        </button>

        <div className="flex items-center gap-2">
          <button
            onClick={() =>
              setEditProject({
                name: project.name || "",
                location: project.location || "",
                description: project.description || "",
                budget: project.budget ?? "",
                contractValue: project.contractValue ?? "",
                durationDays: project.durationDays ?? "",
              })
            }
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:border-primary hover:text-primary"
          >
            <Edit2 size={14} /> Edit Project
          </button>
          <button
            onClick={() =>
              setSiteModal({
                mode: "create",
                name: "",
                location: "",
                description: "",
                status: "active",
              })
            }
            className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-3.5 py-2 text-xs font-semibold text-white hover:bg-orange-600"
          >
            <Plus size={14} /> Add Site
          </button>
        </div>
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

      {/* Header Card */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center gap-5">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-primary-100 text-primary">
            <Layers size={32} />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
                {project.name}
              </h1>
              <span
                className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${statusBadgeClass(
                  project.status
                )}`}
              >
                {project.status || "active"}
              </span>
            </div>

            <div className="mt-2 flex flex-wrap items-center gap-4 text-xs text-slate-500">
              <span className="flex items-center gap-1.5">
                <MapPin size={14} className="text-slate-400" />
                {project.location || "Location not set"}
              </span>
              <span className="flex items-center gap-1.5">
                <IndianRupee size={14} className="text-slate-400" />
                Budget: {formatBudget(project.budget)}
              </span>
              {project.contractValue && (
                <span className="flex items-center gap-1.5">
                  Contract: {formatBudget(project.contractValue)}
                </span>
              )}
              {project.createdAt && (
                <span className="flex items-center gap-1.5">
                  <Calendar size={14} className="text-slate-400" /> Created{" "}
                  {new Date(project.createdAt).toLocaleDateString()}
                </span>
              )}
            </div>
            {project.description && (
              <p className="mt-3 text-xs text-slate-600">{project.description}</p>
            )}
          </div>
        </div>
      </div>

      {/* Edit Project Modal */}
      {editProject && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-base font-bold text-slate-900">Edit Project</h2>
              <button
                onClick={() => setEditProject(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X size={18} />
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                updateMutation.mutate({
                  name: editProject.name.trim(),
                  location: editProject.location.trim(),
                  description: editProject.description.trim() || undefined,
                  ...(editProject.budget !== ""
                    ? { budget: Number(editProject.budget) }
                    : {}),
                  ...(editProject.contractValue !== ""
                    ? { contractValue: Number(editProject.contractValue) }
                    : {}),
                  ...(editProject.durationDays !== ""
                    ? { durationDays: Number(editProject.durationDays) }
                    : {}),
                });
              }}
              className="space-y-3"
            >
              <input
                required
                value={editProject.name}
                onChange={(e) =>
                  setEditProject({ ...editProject, name: e.target.value })
                }
                placeholder="Project Name"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
              />
              <input
                required
                value={editProject.location}
                onChange={(e) =>
                  setEditProject({ ...editProject, location: e.target.value })
                }
                placeholder="Location"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
              />
              <div className="grid grid-cols-3 gap-2">
                <input
                  type="number"
                  value={editProject.budget}
                  onChange={(e) =>
                    setEditProject({ ...editProject, budget: e.target.value })
                  }
                  placeholder="Budget"
                  className="rounded-xl border border-slate-200 px-3 py-2 text-xs"
                />
                <input
                  type="number"
                  value={editProject.contractValue}
                  onChange={(e) =>
                    setEditProject({
                      ...editProject,
                      contractValue: e.target.value,
                    })
                  }
                  placeholder="Contract Val"
                  className="rounded-xl border border-slate-200 px-3 py-2 text-xs"
                />
                <input
                  type="number"
                  value={editProject.durationDays}
                  onChange={(e) =>
                    setEditProject({
                      ...editProject,
                      durationDays: e.target.value,
                    })
                  }
                  placeholder="Days"
                  className="rounded-xl border border-slate-200 px-3 py-2 text-xs"
                />
              </div>
              <textarea
                rows={2}
                value={editProject.description}
                onChange={(e) =>
                  setEditProject({ ...editProject, description: e.target.value })
                }
                placeholder="Description"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditProject(null)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={updateMutation.isPending}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-white"
                >
                  <Save size={14} /> Save
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Site Create / Edit Modal */}
      {siteModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-base font-bold text-slate-900">
                {siteModal.mode === "create" ? "Create Site" : "Edit Site"}
              </h2>
              <button
                onClick={() => setSiteModal(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X size={18} />
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const payload = {
                  name: siteModal.name.trim(),
                  location: siteModal.location.trim(),
                  ...(siteModal.description.trim()
                    ? { description: siteModal.description.trim() }
                    : {}),
                  ...(siteModal.mode === "edit"
                    ? { status: siteModal.status }
                    : {}),
                };
                if (siteModal.mode === "create") {
                  createSiteMutation.mutate(payload);
                } else {
                  updateSiteMutation.mutate({ siteId: siteModal.id, payload });
                }
              }}
              className="space-y-3"
            >
              <input
                required
                value={siteModal.name}
                onChange={(e) =>
                  setSiteModal({ ...siteModal, name: e.target.value })
                }
                placeholder="Site Name *"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
              />
              <input
                required
                value={siteModal.location}
                onChange={(e) =>
                  setSiteModal({ ...siteModal, location: e.target.value })
                }
                placeholder="Site Location *"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
              />
              {siteModal.mode === "edit" && (
                <select
                  value={siteModal.status}
                  onChange={(e) =>
                    setSiteModal({ ...siteModal, status: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
                >
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                  <option value="completed">Completed</option>
                </select>
              )}
              <textarea
                rows={2}
                value={siteModal.description}
                onChange={(e) =>
                  setSiteModal({ ...siteModal, description: e.target.value })
                }
                placeholder="Description"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setSiteModal(null)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={
                    createSiteMutation.isPending || updateSiteMutation.isPending
                  }
                  className="rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-white"
                >
                  {siteModal.mode === "create" ? "Create Site" : "Save Site"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Status Update Panel */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
        <div className="border-b border-slate-100 pb-3">
          <h2 className="text-sm font-bold uppercase tracking-wider text-slate-800">
            Project Lifecycle Status
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Current status is{" "}
            <strong className="text-primary capitalize">
              {project.status || "active"}
            </strong>
            . Allowed values: draft, active, completed, archived.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {STATUS_OPTIONS.map((opt) => (
            <button
              key={opt.key}
              type="button"
              onClick={() => setSelectedStatus(opt.key)}
              className={`rounded-xl border px-4 py-2 text-xs font-semibold transition-all ${
                selectedStatus === opt.key
                  ? "border-primary bg-primary-50 text-primary shadow-xs"
                  : "border-slate-200 text-slate-600 hover:bg-slate-50"
              }`}
            >
              {opt.label}
            </button>
          ))}

          <button
            onClick={() => updateMutation.mutate({ status: selectedStatus })}
            disabled={updateMutation.isPending || selectedStatus === project.status}
            className="ml-auto inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2 text-xs font-semibold text-white shadow-xs hover:bg-orange-600 disabled:opacity-50 transition-colors"
          >
            {updateMutation.isPending && (
              <Loader2 size={14} className="animate-spin" />
            )}
            Save Status
          </button>
        </div>
      </div>

      {/* Sites Section */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
        <div className="border-b border-slate-100 pb-3 flex items-center justify-between">
          <div>
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-800">
              Construction Sites ({sites.length})
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Sites, assigned engineers, and quick links to field operations.
            </p>
          </div>
        </div>

        {sitesLoading ? (
          <div className="py-12 text-center">
            <Loader2 className="mx-auto h-6 w-6 animate-spin text-primary" />
          </div>
        ) : sites.length === 0 ? (
          <div className="py-12 text-center text-xs text-slate-400">
            No specific sites configured for this project yet.
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {sites.map((site) => (
              <div
                key={site.id}
                className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3 hover:border-primary/40 transition-colors"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">
                      {site.name || "Site Unit"}
                    </h3>
                    <p className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5">
                      <MapPin size={12} className="text-slate-400" />
                      {site.location || site.address || "No address specified"}
                    </p>
                  </div>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${statusBadgeClass(
                      site.status
                    )}`}
                  >
                    {site.status || "active"}
                  </span>
                </div>

                {site.description && (
                  <p className="text-[11px] text-slate-600 line-clamp-2">
                    {site.description}
                  </p>
                )}

                {/* Assignments */}
                {Array.isArray(site.assignments) && site.assignments.length > 0 && (
                  <div className="space-y-1 pt-1 border-t border-slate-200/70">
                    <p className="text-[10px] font-bold uppercase text-slate-400">
                      Assigned Engineers
                    </p>
                    {site.assignments
                      .filter((a) => a.isActive !== false)
                      .map((a) => (
                        <div
                          key={a.id}
                          className="flex items-center justify-between text-[11px] bg-white rounded-lg px-2.5 py-1 border border-slate-200"
                        >
                          <span className="font-medium text-slate-700 truncate">
                            {a.user?.fullName || a.user?.email || a.userId}
                          </span>
                          <button
                            onClick={() =>
                              removeEngineerMutation.mutate({
                                siteId: site.id,
                                assignmentId: a.id,
                              })
                            }
                            className="text-red-500 hover:text-red-700 ml-2"
                            title="Remove engineer"
                          >
                            <UserMinus size={12} />
                          </button>
                        </div>
                      ))}
                  </div>
                )}

                {assignSiteId === site.id && (
                  <div className="flex gap-1.5 pt-1">
                    <select
                      value={selectedEngineerId}
                      onChange={(e) => setSelectedEngineerId(e.target.value)}
                      className="flex-1 rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px]"
                    >
                      <option value="">Select engineer...</option>
                      {engineers.map((eng) => (
                        <option key={eng.id} value={eng.id}>
                          {eng.fullName} ({eng.email})
                        </option>
                      ))}
                    </select>
                    <button
                      disabled={!selectedEngineerId || assignMutation.isPending}
                      onClick={() =>
                        assignMutation.mutate({
                          siteId: site.id,
                          userId: selectedEngineerId,
                        })
                      }
                      className="rounded-lg bg-primary px-2.5 py-1 text-[11px] font-semibold text-white disabled:opacity-50"
                    >
                      Save
                    </button>
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-200/70">
                  <button
                    onClick={() =>
                      setSiteModal({
                        mode: "edit",
                        id: site.id,
                        name: site.name || "",
                        location: site.location || "",
                        description: site.description || "",
                        status: site.status || "active",
                      })
                    }
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:border-primary"
                  >
                    <Edit2 size={11} /> Edit
                  </button>
                  <button
                    onClick={() =>
                      setAssignSiteId(assignSiteId === site.id ? null : site.id)
                    }
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:border-primary"
                  >
                    <UserPlus size={11} /> Assign
                  </button>
                  <button
                    onClick={() =>
                      navigate(`/site-operations?siteId=${site.id}`)
                    }
                    className="ml-auto inline-flex items-center gap-1 text-[11px] font-semibold text-primary hover:underline"
                  >
                    Site Ops <ExternalLink size={11} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
