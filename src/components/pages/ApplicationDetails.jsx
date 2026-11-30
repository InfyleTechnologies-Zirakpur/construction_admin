import { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  Loader2,
  Mail,
  Phone,
  Briefcase,
  MapPin,
  FileText,
  Calendar,
  ExternalLink,
} from "lucide-react";
import { applicationsApi, extractData, apiError } from "../../api";
import { Avatar } from "../common/SafeImage";
import { statusBadgeClass } from "../../theme/colors";

const STATUS_OPTIONS = [
  { key: "reviewed", label: "Mark Reviewed" },
  { key: "shortlisted", label: "Shortlist" },
  { key: "accepted", label: "Accept" },
  { key: "rejected", label: "Reject" },
];

export default function ApplicationDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [remark, setRemark] = useState("");
  const [notice, setNotice] = useState({ type: "", text: "" });

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ["application", id],
    queryFn: () => applicationsApi.get(id),
  });

  const statusMutation = useMutation({
    mutationFn: ({ status, remark: note }) =>
      applicationsApi.updateStatus(id, {
        status,
        ...(note.trim() ? { remark: note.trim() } : {}),
      }),
    onSuccess: (_, vars) => {
      setNotice({
        type: "success",
        text: `Application status updated to "${vars.status}".`,
      });
      queryClient.invalidateQueries({ queryKey: ["application", id] });
      queryClient.invalidateQueries({ queryKey: ["applications"] });
    },
    onError: (err) => setNotice({ type: "error", text: apiError(err) }),
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20 text-slate-500">
        <Loader2 className="mr-2 h-5 w-5 animate-spin text-[#ff7a00]" />
        Loading application details...
      </div>
    );
  }

  if (isError) {
    return (
      <div className="space-y-4">
        <button
          onClick={() => navigate("/applications")}
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Applications
        </button>
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-700">
          {apiError(error)}
        </div>
      </div>
    );
  }

  const app = extractData(data) || {};
  const applicant = app.applicant || app.user || {};
  const job = app.job || {};

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <button
          onClick={() => navigate("/applications")}
          className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Applications
        </button>

        <span
          className={`inline-flex rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wide ${statusBadgeClass(
            app.status
          )}`}
        >
          {(app.status || "pending").replace(/_/g, " ")}
        </span>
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
        {/* Applicant & Application Details */}
        <div className="space-y-6 lg:col-span-2">
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-start gap-4">
              <Avatar
                src={applicant.avatarUrl}
                name={applicant.fullName || "Applicant"}
                size="lg"
              />
              <div className="flex-1">
                <h1 className="text-xl font-bold text-slate-900">
                  {applicant.fullName || "Unnamed Applicant"}
                </h1>
                <p className="text-sm text-slate-500">
                  Role: {(applicant.role || "job_seeker").replace(/_/g, " ")}
                </p>

                <div className="mt-4 grid gap-3 text-sm text-slate-600 sm:grid-cols-2">
                  <div className="flex items-center gap-2">
                    <Mail className="h-4 w-4 text-slate-400" />
                    <span>{applicant.email || "No email"}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Phone className="h-4 w-4 text-slate-400" />
                    <span>{applicant.phone || "No phone"}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Calendar className="h-4 w-4 text-slate-400" />
                    <span>
                      Applied:{" "}
                      {app.createdAt
                        ? new Date(app.createdAt).toLocaleString()
                        : "—"}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Briefcase className="h-4 w-4 text-slate-400" />
                    <span>
                      Experience:{" "}
                      {app.experienceYears != null
                        ? `${app.experienceYears} yrs`
                        : "Not specified"}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {app.coverNote && (
              <div className="mt-6 border-t border-slate-100 pt-5">
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Cover Note
                </h2>
                <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-slate-700">
                  {app.coverNote}
                </p>
              </div>
            )}

            {app.remark && (
              <div className="mt-5 rounded-lg border border-slate-200 bg-slate-50 p-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Review Remark
                </h3>
                <p className="mt-1 text-sm text-slate-700">{app.remark}</p>
              </div>
            )}

            {app.resumeUrl && (
              <div className="mt-5 border-t border-slate-100 pt-5">
                <a
                  href={app.resumeUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:border-[#ff7a00] hover:text-[#ff7a00]"
                >
                  <FileText className="h-4 w-4" />
                  View Resume / Document
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            )}
          </div>

          {/* Job Summary */}
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-400">
              Job Details
            </h2>
            <div className="mt-3 flex flex-wrap items-start justify-between gap-4">
              <div>
                <h3 className="text-lg font-bold text-slate-900">
                  {job.title || "Untitled Job"}
                </h3>
                <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-slate-500">
                  {job.city && (
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5" /> {job.city}
                    </span>
                  )}
                  {job.trade && <span>Trade: {job.trade}</span>}
                  {job.employmentType && <span>{job.employmentType}</span>}
                </div>
              </div>
              {job.id && (
                <button
                  onClick={() => navigate(`/jobs/${job.id}`)}
                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-[#ff7a00] hover:text-[#ff7a00]"
                >
                  Open Job
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Decision / Status Update Panel */}
        <div className="space-y-4">
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-base font-bold text-slate-900">
              Update Application Status
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Transition the application through reviewed, shortlisted, accepted, or rejected.
            </p>

            <div className="mt-4">
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Reviewer Remark (optional)
              </label>
              <textarea
                rows={3}
                value={remark}
                onChange={(e) => setRemark(e.target.value)}
                placeholder="Add interview notes or decision reason..."
                className="w-full rounded-lg border border-slate-200 p-2.5 text-sm focus:border-[#ff7a00] focus:outline-none"
              />
            </div>

            <div className="mt-4 grid gap-2">
              {STATUS_OPTIONS.map((opt) => {
                const active = app.status === opt.key;
                const isReject = opt.key === "rejected";
                const isAccept = opt.key === "accepted";
                return (
                  <button
                    key={opt.key}
                    disabled={statusMutation.isPending || active}
                    onClick={() =>
                      statusMutation.mutate({ status: opt.key, remark })
                    }
                    className={`flex items-center justify-center rounded-lg px-4 py-2.5 text-sm font-semibold transition disabled:opacity-50 ${
                      active
                        ? "border border-slate-200 bg-slate-100 text-slate-500"
                        : isAccept
                        ? "bg-emerald-600 text-white hover:bg-emerald-700"
                        : isReject
                        ? "bg-rose-600 text-white hover:bg-rose-700"
                        : "bg-[#ff7a00] text-white hover:bg-[#e06a00]"
                    }`}
                  >
                    {statusMutation.isPending ? (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    ) : null}
                    {active ? `Currently ${opt.key}` : opt.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
