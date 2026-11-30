import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2, Eye, ChevronRight, ChevronLeft } from "lucide-react";
import { contractorsApi, extractList, apiError } from "../../api";
import DataTable from "../common/DataTable";
import { statusBadgeClass } from "../../theme/colors";

const COLUMNS = [
  { key: "company", label: "Contractor Company" },
  { key: "contact", label: "Contact Details" },
  { key: "city", label: "Operational City" },
  { key: "status", label: "Verification Status" },
  { key: "actions", label: "Action", center: true },
];

const STATUS_FILTERS = [
  { key: "all", label: "All" },
  { key: "pending", label: "Pending" },
  { key: "verified", label: "Verified" },
  { key: "rejected", label: "Rejected" },
];

const LIMIT = 20;

export default function Contractors() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState("all");
  const [page, setPage] = useState(1);

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ["contractors", statusFilter, page],
    queryFn: () =>
      contractorsApi.list({
        page,
        limit: LIMIT,
        ...(statusFilter !== "all" ? { status: statusFilter } : {}),
      }),
  });

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ["contractors"] });
  };

  const { items: contractors, total } = extractList(data);
  const totalPages = Math.max(1, Math.ceil(total / LIMIT));

  const onAction = (action, id) => {
    if (action === "profile" || action === "view") {
      navigate(`/contractors/${id}`);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-primary">
            Contractor Network
          </span>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Contractors
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-slate-500">
            {isLoading
              ? "Loading contractors..."
              : `Manage and verify ${total} registered contractors`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-slate-200 bg-white p-1 shadow-xs">
          {STATUS_FILTERS.map((filter) => (
            <button
              key={filter.key}
              onClick={() => {
                setStatusFilter(filter.key);
                setPage(1);
              }}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                statusFilter === filter.key
                  ? "bg-primary text-white shadow-xs"
                  : "text-slate-600 hover:text-slate-900 hover:bg-slate-50"
              }`}
            >
              {filter.label}
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
        {isError ? (
          <div className="p-12 text-center">
            <p className="text-sm font-semibold text-red-600">{apiError(error)}</p>
            <button
              onClick={invalidate}
              className="mt-3 rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-white hover:bg-orange-600"
            >
              Retry
            </button>
          </div>
        ) : isLoading ? (
          <div className="flex h-64 items-center justify-center">
            <Loader2 className="h-7 w-7 animate-spin text-primary" />
          </div>
        ) : (
          <DataTable
            id="contractors-table"
            columns={COLUMNS}
            data={contractors}
            onAction={onAction}
            emptyText="No contractors found."
            renderRow={(contractor) => (
              <tr
                key={contractor.id}
                onClick={() => navigate(`/contractors/${contractor.id}`)}
                className="transition-colors hover:bg-slate-50/70 cursor-pointer"
              >
                <td className="px-5 py-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-50 text-sm font-bold text-primary">
                      {(contractor.companyName || "C").charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <p className="font-semibold text-sm text-slate-900 hover:text-primary transition-colors">
                        {contractor.companyName}
                      </p>
                      <p className="text-xs text-slate-400">
                        ID: {contractor.id.slice(0, 8)}
                      </p>
                    </div>
                  </div>
                </td>
                <td className="px-5 py-4 text-xs text-slate-600">
                  <p className="font-medium text-slate-800">
                    {contractor.contactEmail || "—"}
                  </p>
                  <p className="text-slate-400 mt-0.5">
                    {contractor.contactPhone || ""}
                  </p>
                </td>
                <td className="px-5 py-4 text-xs text-slate-600">
                  {contractor.city || "—"}
                </td>
                <td className="px-5 py-4">
                  <span
                    className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${statusBadgeClass(
                      contractor.verificationStatus
                    )}`}
                  >
                    {contractor.verificationStatus || "pending"}
                  </span>
                </td>
                <td className="px-5 py-4 text-center">
                  <button
                    data-action="profile"
                    data-id={contractor.id}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-primary hover:text-primary transition-colors"
                  >
                    <Eye size={14} className="pointer-events-none" />
                    <span className="pointer-events-none hidden sm:inline">
                      Details
                    </span>
                    <ChevronRight size={14} className="pointer-events-none" />
                  </button>
                </td>
              </tr>
            )}
          />
        )}
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white px-5 py-3 text-xs text-slate-600 shadow-xs">
          <span>
            Page {page} of {totalPages} ({total} contractors)
          </span>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page <= 1}
              className="rounded-lg border border-slate-200 p-1.5 hover:bg-slate-50 disabled:opacity-40"
            >
              <ChevronLeft size={16} />
            </button>
            <button
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page >= totalPages}
              className="rounded-lg border border-slate-200 p-1.5 hover:bg-slate-50 disabled:opacity-40"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
