import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Loader2, Save, UserX } from "lucide-react";
import { workersApi, extractData, apiError } from "../../api";
import { statusBadgeClass } from "../../theme/colors";

export default function WorkerDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [notice, setNotice] = useState({ type: "", text: "" });
  const [form, setForm] = useState({
    name: "",
    phone: "",
    email: "",
    city: "",
    skillsText: "",
    availability: "available",
  });
  const [availReason, setAvailReason] = useState("");
  const [fireReason, setFireReason] = useState("");

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ["worker", id],
    queryFn: () => workersApi.get(id),
  });

  const worker = extractData(data);

  useEffect(() => {
    if (worker) {
      setForm({
        name: worker.name || "",
        phone: worker.phone || "",
        email: worker.email || "",
        city: worker.city || "",
        skillsText: Array.isArray(worker.skills)
          ? worker.skills.join(", ")
          : "",
        availability: worker.availability || "available",
      });
    }
  }, [worker]);

  const updateMutation = useMutation({
    mutationFn: (payload) => workersApi.update(id, payload),
    onSuccess: () => {
      setNotice({ type: "success", text: "Worker profile updated." });
      queryClient.invalidateQueries({ queryKey: ["worker", id] });
      queryClient.invalidateQueries({ queryKey: ["workers-list"] });
    },
    onError: (err) => setNotice({ type: "error", text: apiError(err) }),
  });

  const availMutation = useMutation({
    mutationFn: (payload) => workersApi.updateAvailability(id, payload),
    onSuccess: () => {
      setNotice({ type: "success", text: "Availability updated." });
      queryClient.invalidateQueries({ queryKey: ["worker", id] });
      queryClient.invalidateQueries({ queryKey: ["workers-list"] });
    },
    onError: (err) => setNotice({ type: "error", text: apiError(err) }),
  });

  const fireMutation = useMutation({
    mutationFn: (payload) => workersApi.fire(id, payload),
    onSuccess: () => {
      setNotice({ type: "success", text: "Worker assignment fired/terminated." });
      setFireReason("");
      queryClient.invalidateQueries({ queryKey: ["worker", id] });
      queryClient.invalidateQueries({ queryKey: ["workers-hired"] });
    },
    onError: (err) => setNotice({ type: "error", text: apiError(err) }),
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20 text-slate-500">
        <Loader2 className="mr-2 h-5 w-5 animate-spin text-[#ff7a00]" />
        Loading worker...
      </div>
    );
  }

  if (isError || !worker) {
    return (
      <div className="space-y-4">
        <button
          onClick={() => navigate("/workers")}
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-600"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Workers
        </button>
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-700">
          {error ? apiError(error) : "Worker not found"}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <button
          onClick={() => navigate("/workers")}
          className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Workers
        </button>
        <span
          className={`rounded-full px-3 py-1 text-xs font-bold uppercase ${statusBadgeClass(
            worker.availability || "available"
          )}`}
        >
          {(worker.availability || "available").replace(/_/g, " ")}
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
        <form
          onSubmit={(e) => {
            e.preventDefault();
            updateMutation.mutate({
              name: form.name.trim(),
              phone: form.phone.trim(),
              ...(form.email.trim() ? { email: form.email.trim() } : {}),
              ...(form.city.trim() ? { city: form.city.trim() } : {}),
              skills: form.skillsText
                .split(",")
                .map((s) => s.trim())
                .filter(Boolean),
            });
          }}
          className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-2"
        >
          <h1 className="text-xl font-bold text-slate-900">{worker.name}</h1>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Full Name
              </label>
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Phone
              </label>
              <input
                required
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Email
              </label>
              <input
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                City
              </label>
              <input
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Skills (comma-separated)
              </label>
              <input
                value={form.skillsText}
                onChange={(e) =>
                  setForm({ ...form, skillsText: e.target.value })
                }
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={updateMutation.isPending}
            className="inline-flex items-center gap-2 rounded-lg bg-[#ff7a00] px-4 py-2 text-sm font-semibold text-white hover:bg-[#e06a00]"
          >
            <Save className="h-4 w-4" /> Save Profile
          </button>
        </form>

        <div className="space-y-4">
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm space-y-3">
            <h2 className="text-base font-bold text-slate-900">
              Availability Control
            </h2>
            <select
              value={form.availability}
              onChange={(e) =>
                setForm({ ...form, availability: e.target.value })
              }
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            >
              <option value="available">Available</option>
              <option value="busy">Busy</option>
              <option value="on_leave">On Leave</option>
            </select>
            <input
              placeholder="Reason (optional)"
              value={availReason}
              onChange={(e) => setAvailReason(e.target.value)}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
            <button
              disabled={availMutation.isPending}
              onClick={() =>
                availMutation.mutate({
                  availability: form.availability,
                  ...(availReason.trim() ? { reason: availReason.trim() } : {}),
                })
              }
              className="w-full rounded-lg bg-slate-800 px-4 py-2 text-sm font-semibold text-white"
            >
              Update Availability
            </button>
          </div>

          <div className="rounded-xl border border-rose-200 bg-rose-50/40 p-6 space-y-3">
            <h2 className="text-base font-bold text-rose-900">
              Fire Active Assignment
            </h2>
            <textarea
              rows={2}
              placeholder="Termination reason (min 2 chars)..."
              value={fireReason}
              onChange={(e) => setFireReason(e.target.value)}
              className="w-full rounded-lg border border-rose-200 bg-white p-2 text-sm"
            />
            <button
              disabled={fireMutation.isPending}
              onClick={() => {
                if (fireReason.trim().length < 2) {
                  setNotice({
                    type: "error",
                    text: "Please enter a termination reason.",
                  });
                  return;
                }
                fireMutation.mutate({ reason: fireReason.trim() });
              }}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700"
            >
              <UserX className="h-4 w-4" /> Fire Worker
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
