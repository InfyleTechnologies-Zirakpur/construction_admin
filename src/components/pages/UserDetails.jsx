import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  ChevronLeft,
  Loader2,
  UserCheck,
  UserX,
  Trash2,
  FileText,
  ExternalLink,
  Mail,
  Phone,
  MapPin,
  Shield,
  Calendar,
  Save,
} from "lucide-react";
import {
  usersApi,
  companiesApi,
  documentsApi,
  extractList,
  extractData,
  apiError,
} from "../../api";
import { Avatar } from "../common/SafeImage";
import { roleBadgeClass } from "../../theme/colors";
import { MANAGED_ROLES } from "../../api/matrix";

export default function UserDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [notice, setNotice] = useState({ type: "", text: "" });
  const [editForm, setEditForm] = useState({
    fullName: "",
    phone: "",
    role: "job_seeker",
    isActive: true,
  });

  const { data: userData, isLoading: userLoading, isError, error } = useQuery({
    queryKey: ["user-profile", id],
    queryFn: () => usersApi.get(id),
  });

  const { data: docsData } = useQuery({
    queryKey: ["user-docs", id],
    queryFn: () => documentsApi.list(),
  });

  const { data: companiesData } = useQuery({
    queryKey: ["user-company", id],
    queryFn: () => companiesApi.list({ page: 1, limit: 100 }),
  });

  const user = extractData(userData);
  const docs = extractList(docsData).items.filter(
    (d) => d.ownerId === id || d.entityId === id
  );
  const company = extractList(companiesData).items.find((c) => c.userId === id);

  useEffect(() => {
    if (user) {
      setEditForm({
        fullName: user.fullName || "",
        phone: user.phone || "",
        role: user.role || "job_seeker",
        isActive: user.isActive !== false,
      });
    }
  }, [user]);

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ["user-profile", id] });
    queryClient.invalidateQueries({ queryKey: ["users"] });
  };

  const updateMutation = useMutation({
    mutationFn: (payload) => usersApi.update(id, payload),
    onSuccess: () => {
      setNotice({ type: "success", text: "User updated successfully" });
      invalidate();
    },
    onError: (err) => setNotice({ type: "error", text: apiError(err) }),
  });

  const statusMutation = useMutation({
    mutationFn: ({ active }) => usersApi.update(id, { isActive: active }),
    onSuccess: (_res, vars) => {
      setNotice({
        type: "success",
        text: vars.active
          ? "User activated successfully"
          : "User blocked successfully",
      });
      invalidate();
    },
    onError: (err) => setNotice({ type: "error", text: apiError(err) }),
  });

  const deactivateMutation = useMutation({
    mutationFn: () => usersApi.remove(id),
    onSuccess: () => {
      navigate("/users");
    },
    onError: (err) => setNotice({ type: "error", text: apiError(err) }),
  });

  if (userLoading) {
    return (
      <div className="flex h-96 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (isError || !user) {
    return (
      <div className="rounded-2xl border border-red-200 bg-white p-12 text-center">
        <p className="text-sm font-semibold text-red-600">
          {apiError(error) || "User not found"}
        </p>
        <button
          onClick={() => navigate("/users")}
          className="mt-4 rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-white hover:bg-orange-600"
        >
          Back to Users List
        </button>
      </div>
    );
  }

  const isActive = user.isActive !== false;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <button
          onClick={() => navigate("/users")}
          className="inline-flex items-center gap-2 text-xs font-semibold text-slate-500 hover:text-primary transition-colors"
        >
          <ChevronLeft size={16} /> Back to Users
        </button>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={() => statusMutation.mutate({ active: !isActive })}
            disabled={statusMutation.isPending}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors disabled:opacity-50 ${
              isActive
                ? "border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100"
                : "border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
            }`}
          >
            {isActive ? <UserX size={15} /> : <UserCheck size={15} />}
            {isActive ? "Block User" : "Activate User"}
          </button>

          <button
            onClick={() => {
              if (
                window.confirm(
                  "Are you sure you want to deactivate this user account?"
                )
              ) {
                deactivateMutation.mutate();
              }
            }}
            disabled={deactivateMutation.isPending}
            className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-semibold text-red-700 hover:bg-red-100 disabled:opacity-50 transition-colors"
          >
            <Trash2 size={15} /> Deactivate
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

      {/* Main Profile Card */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center gap-5">
          <Avatar user={user} size={68} />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
                {user.fullName || user.email || "Unnamed User"}
              </h1>
              <span
                className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${roleBadgeClass(
                  user.role
                )}`}
              >
                {user.role}
              </span>
              <span
                className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                  isActive
                    ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                    : "bg-slate-100 text-slate-600 border border-slate-200"
                }`}
              >
                {isActive ? "Active Account" : "Inactive / Blocked"}
              </span>
            </div>

            <div className="mt-2.5 flex flex-wrap items-center gap-4 text-xs text-slate-500">
              {user.email && (
                <span className="flex items-center gap-1.5">
                  <Mail size={14} className="text-slate-400" /> {user.email}
                </span>
              )}
              {user.phone && (
                <span className="flex items-center gap-1.5">
                  <Phone size={14} className="text-slate-400" /> {user.phone}
                </span>
              )}
              {user.city && (
                <span className="flex items-center gap-1.5">
                  <MapPin size={14} className="text-slate-400" /> {user.city}
                </span>
              )}
              {user.createdAt && (
                <span className="flex items-center gap-1.5">
                  <Calendar size={14} className="text-slate-400" /> Joined{" "}
                  {new Date(user.createdAt).toLocaleDateString()}
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Edit User Form */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          updateMutation.mutate({
            fullName: editForm.fullName.trim(),
            ...(editForm.phone.trim() ? { phone: editForm.phone.trim() } : {}),
            role: editForm.role,
            isActive: editForm.isActive,
          });
        }}
        className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4"
      >
        <div className="border-b border-slate-100 pb-3 flex items-center justify-between">
          <div>
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-800">
              Edit User Account
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Update profile name, phone, assigned role, or active status.
            </p>
          </div>
          <button
            type="submit"
            disabled={updateMutation.isPending}
            className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-white hover:bg-orange-600 disabled:opacity-50"
          >
            {updateMutation.isPending ? (
              <Loader2 size={14} className="animate-spin" />
            ) : (
              <Save size={14} />
            )}
            Save Changes
          </button>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Full Name
            </label>
            <input
              value={editForm.fullName}
              onChange={(e) =>
                setEditForm({ ...editForm, fullName: e.target.value })
              }
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-primary focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Phone
            </label>
            <input
              value={editForm.phone}
              onChange={(e) =>
                setEditForm({ ...editForm, phone: e.target.value })
              }
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-primary focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Role
            </label>
            <select
              value={editForm.role}
              onChange={(e) => setEditForm({ ...editForm, role: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs capitalize focus:border-primary focus:outline-none"
            >
              {MANAGED_ROLES.map((r) => (
                <option key={r} value={r}>
                  {r.replace("_", " ")}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Account Active
            </label>
            <select
              value={editForm.isActive ? "true" : "false"}
              onChange={(e) =>
                setEditForm({ ...editForm, isActive: e.target.value === "true" })
              }
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-primary focus:outline-none"
            >
              <option value="true">Active</option>
              <option value="false">Blocked / Inactive</option>
            </select>
          </div>
        </div>
      </form>

      {/* Details & Documents */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
          <h2 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-slate-700 border-b border-slate-100 pb-3">
            <Shield size={16} className="text-primary" /> Account Metadata
          </h2>
          <div className="divide-y divide-slate-100 text-sm">
            <div className="py-2.5 flex justify-between">
              <span className="text-slate-500 text-xs">User ID</span>
              <span className="font-mono text-xs text-slate-800">{user.id}</span>
            </div>
            <div className="py-2.5 flex justify-between">
              <span className="text-slate-500 text-xs">Verification</span>
              <span className="font-semibold text-slate-800">
                {user.isVerified ? "Verified" : "Unverified"}
              </span>
            </div>
            <div className="py-2.5 flex justify-between">
              <span className="text-slate-500 text-xs">Email Verified</span>
              <span className="font-medium text-slate-800">
                {user.emailVerified ? "Yes" : "No"}
              </span>
            </div>
            <div className="py-2.5 flex justify-between">
              <span className="text-slate-500 text-xs">Phone Verified</span>
              <span className="font-medium text-slate-800">
                {user.phoneVerified ? "Yes" : "No"}
              </span>
            </div>
            {company && (
              <div className="py-2.5 flex justify-between items-center">
                <span className="text-slate-500 text-xs">Linked Company</span>
                <button
                  onClick={() => navigate(`/companies/${company.id}`)}
                  className="text-xs font-semibold text-primary hover:underline"
                >
                  {company.name}
                </button>
              </div>
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
          <h2 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-slate-700 border-b border-slate-100 pb-3">
            <FileText size={16} className="text-primary" /> Uploaded Documents (
            {docs.length})
          </h2>
          {docs.length === 0 ? (
            <p className="py-8 text-center text-xs text-slate-400">
              No uploaded documents found for this user.
            </p>
          ) : (
            <div className="space-y-2">
              {docs.map((doc) => (
                <div
                  key={doc.id}
                  className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 px-3.5 py-2.5 text-xs"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-slate-800 truncate">
                      {doc.originalFilename || doc.entityType || doc.id}
                    </p>
                    <p className="text-[11px] text-slate-400">
                      {doc.entityType}
                    </p>
                  </div>
                  {doc.url && (
                    <a
                      href={doc.url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 font-semibold text-primary hover:underline shrink-0"
                    >
                      Open <ExternalLink size={12} />
                    </a>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
