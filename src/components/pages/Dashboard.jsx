import {
  Users,
  Building2,
  HardHat,
  FolderKanban,
  FileSignature,
  Download,
  Loader2,
  IndianRupee,
  Briefcase,
} from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import {
  usersApi,
  companiesApi,
  contractorsApi,
  subcontractorsApi,
  projectsApi,
  tendersApi,
  workersApi,
  reportsApi,
  extractList,
  extractData,
  apiError,
} from "../../api";

import StatsCard from "../dashboard/StatsCard";
import UserGrowthChart from "../dashboard/UserGrowthChart";
import ProjectStatusChart from "../dashboard/ProjectStatusChart";
import OperationalStats from "../dashboard/OperationalStats";
import RecentUsers from "../dashboard/RecentUsers";
import RecentProjects from "../dashboard/RecentProjects";

export default function Dashboard() {
  const { data, isLoading, isError, error } = useQuery({
    queryKey: ["dashboard-live"],
    queryFn: () =>
      Promise.allSettled([
        usersApi.list({ page: 1, limit: 6 }),
        companiesApi.list({ page: 1, limit: 6 }),
        contractorsApi.list({ page: 1, limit: 6 }),
        projectsApi.list({ page: 1, limit: 6 }),
        projectsApi.stats(),
        subcontractorsApi.list({ page: 1, limit: 1 }),
        tendersApi.list({ page: 1, limit: 1 }),
        workersApi.list({ page: 1, limit: 1 }),
        reportsApi.opsUsers(),
        reportsApi.opsCompanies(),
        reportsApi.opsJobsApps(),
        reportsApi.opsAttendance(),
        reportsApi.revenue(),
      ]),
  });

  const val = (idx) =>
    data?.[idx]?.status === "fulfilled" ? data[idx].value : null;

  const usersData = val(0);
  const companiesData = val(1);
  const contractorsData = val(2);
  const projectsData = val(3);
  const projectStats = extractData(val(4)) || {};
  const subcontractorsData = val(5);
  const tendersData = val(6);
  const workersData = val(7);
  const opsUsers = extractData(val(8)) || {};
  const opsCompanies = extractData(val(9)) || {};
  const opsJobsApps = extractData(val(10)) || {};
  const opsAttendance = extractData(val(11)) || {};
  const revenueReport = extractData(val(12)) || {};

  const dashboardStats = [
    {
      title: "Total Users",
      value: opsUsers.totalUsers ?? extractList(usersData).total,
      icon: Users,
      link: "/users",
    },
    {
      title: "Subcontractors",
      value: extractList(subcontractorsData).total,
      icon: HardHat,
      link: "/subcontractors",
    },
    {
      title: "Companies",
      value: opsCompanies.totalCompanies ?? extractList(companiesData).total,
      icon: Building2,
      link: "/companies",
    },
    {
      title: "Contractors",
      value: extractList(contractorsData).total,
      icon: Briefcase,
      link: "/contractors",
    },
    {
      title: "Open Tenders",
      value: extractList(tendersData).total,
      icon: FileSignature,
      link: "/tenders",
    },
    {
      title: "Projects",
      value: projectStats.total ?? extractList(projectsData).total,
      icon: FolderKanban,
      link: "/projects",
    },
    {
      title: "Registered Workers",
      value: extractList(workersData).total,
      icon: Users,
      link: "/workers",
    },
    {
      title: "Reported Revenue",
      value: `₹${Number(revenueReport.totalRevenue ?? 0).toLocaleString("en-IN")}`,
      icon: IndianRupee,
      link: "/reports",
    },
  ];

  const roleChartData = Object.entries(opsUsers.roleDistribution || {}).map(
    ([role, count]) => ({
      role: role.replace("_", " "),
      count: Number(count) || 0,
    })
  );

  const projectStatusData = [
    { name: "Active", value: Number(projectStats.active ?? 0) },
    { name: "Draft", value: Number(projectStats.draft ?? 0) },
    { name: "Completed", value: Number(projectStats.completed ?? 0) },
  ].filter((d) => d.value > 0);

  const totalCompanies = Number(opsCompanies.totalCompanies || 0);
  const verifiedCompanies = Number(
    opsCompanies.verificationBreakdown?.verified || 0
  );
  const totalUsersCount = Number(opsUsers.totalUsers || 0);
  const activeUsersCount = Number(opsUsers.activeUsers || 0);
  const totalJobs = Number(opsJobsApps.totalJobs || 0);
  const totalApps = Number(opsJobsApps.totalApplications || 0);

  const liveOperationalStats = [
    {
      label: "Active User Accounts",
      value: `${activeUsersCount} / ${totalUsersCount}`,
      percentage:
        totalUsersCount > 0
          ? Math.round((activeUsersCount / totalUsersCount) * 100)
          : 0,
    },
    {
      label: "Verified Companies",
      value: `${verifiedCompanies} / ${totalCompanies}`,
      percentage:
        totalCompanies > 0
          ? Math.round((verifiedCompanies / totalCompanies) * 100)
          : 0,
    },
    {
      label: "Jobs Posted",
      value: totalJobs,
      percentage: Math.min(100, totalJobs > 0 ? 100 : 0),
    },
    {
      label: "Job Applications",
      value: totalApps,
      percentage:
        totalJobs > 0 ? Math.min(100, Math.round((totalApps / Math.max(1, totalJobs * 5)) * 100)) : 0,
    },
    {
      label: "Attendance Check-ins",
      value: `${opsAttendance.totalCheckIns ?? 0} (${opsAttendance.totalHoursWorked ?? 0}h)`,
      percentage: Math.min(100, (opsAttendance.totalCheckIns ?? 0) > 0 ? 85 : 0),
    },
  ];

  const recentUsers = extractList(usersData).items.map((user) => ({
    id: user.id,
    name: user.fullName || user.email,
    email: user.email,
    role: user.role,
    status: user.isBlocked
      ? "Blocked"
      : user.isActive === false
      ? "Inactive"
      : "Active",
    date: user.createdAt || "",
  }));

  const recentProjects = extractList(projectsData).items.map((project) => ({
    id: project.id,
    name: project.name,
    contractor: project.location || "",
    progress: Number(project.progress ?? 0),
    status: project.status || "active",
  }));

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-primary">
            Overview Dashboard
          </span>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Constructor Admin Overview
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-slate-500">
            Live backend metrics across users, subcontractors, tenders, projects, and revenue.
          </p>
        </div>

        <button
          onClick={() => window.print()}
          className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-xs font-semibold text-white shadow-sm shadow-primary/20 transition hover:bg-orange-600 focus:outline-none focus:ring-2 focus:ring-primary/20"
        >
          <Download size={15} />
          Print / Export Snapshot
        </button>
      </div>

      {isError && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
          Failed to load dashboard data: {apiError(error)}
        </div>
      )}

      {/* Top Live Metrics */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {isLoading
          ? Array.from({ length: 8 }).map((_, index) => (
              <div
                key={index}
                className="h-28 animate-pulse rounded-2xl border border-slate-200 bg-white"
              />
            ))
          : dashboardStats.map((stat) => (
              <Link key={stat.title} to={stat.link} className="block">
                <StatsCard
                  title={stat.title}
                  value={stat.value}
                  icon={stat.icon}
                />
              </Link>
            ))}
      </div>

      {/* Charts Row */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <UserGrowthChart data={roleChartData} />
        </div>
        <div>
          <ProjectStatusChart
            data={
              projectStatusData.length > 0
                ? projectStatusData
                : [{ name: "No Projects", value: 1 }]
            }
          />
        </div>
      </div>

      {/* Live Operational Stats & Recent Projects */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div>
          <OperationalStats data={liveOperationalStats} />
        </div>
        <div className="lg:col-span-2">
          {isLoading ? (
            <div className="h-72 animate-pulse rounded-2xl border border-slate-200 bg-white" />
          ) : (
            <RecentProjects projects={recentProjects} />
          )}
        </div>
      </div>

      {/* Recent Users */}
      <div>
        {isLoading ? (
          <div className="flex h-48 items-center justify-center rounded-2xl border border-slate-200 bg-white">
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
          </div>
        ) : (
          <RecentUsers users={recentUsers} />
        )}
      </div>
    </div>
  );
}
