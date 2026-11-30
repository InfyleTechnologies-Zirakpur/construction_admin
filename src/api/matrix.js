// Frontend mirror of backend src/common/permissions/permission-matrix.ts.
// Keep in sync: Capability -> allowed roles. Admin panel gates UI with `can()`;
// the backend RolesGuard + AuthorizationService remain the real enforcers.
export const ROLES = [
  "admin",
  "contractor",
  "subcontractor",
  "site_engineer",
  "company",
  "job_seeker",
];

export const MANAGED_ROLES = [
  "job_seeker",
  "company",
  "contractor",
  "subcontractor",
  "site_engineer",
  "admin",
];

export const ROLE_INFO = {
  admin: {
    label: "Admin",
    does: "Full platform governance, verification, moderation, audits, reports, and RBAC.",
    doesNot: "Does not operate as a field worker.",
  },
  job_seeker: {
    label: "Job Seeker",
    does: "Applies to jobs, saves jobs, manages own profile, attendance, and documents.",
    doesNot: "Cannot post jobs, create projects, or view profitability.",
  },
  company: {
    label: "Company",
    does: "Posts jobs & tenders, awards tenders, hires workers, and reviews applicants.",
    doesNot: "Cannot apply to jobs or manage contractor field sites.",
  },
  contractor: {
    label: "Contractor",
    does: "Creates projects and sites, assigns engineers, manages inventory & profitability.",
    doesNot: "Cannot apply to jobs or bid as subcontractor.",
  },
  subcontractor: {
    label: "Subcontractor",
    does: "Bids on tenders, executes awarded tenders, hires/fires workers, submits tender reports & material logs.",
    doesNot: "Cannot access unassigned tenders/sites or operate while pending/banned.",
  },
  site_engineer: {
    label: "Site Engineer",
    does: "Enters daily labour, material requests/logs, expense and progress data on assigned sites only.",
    doesNot: "Cannot view project profitability, approve material requisitions, or access unassigned sites.",
  },
};

export const PermissionMatrix = {
  manageUsers: ["admin"],
  createProject: ["admin", "contractor"],
  createSite: ["admin", "contractor"],
  enterDailyData: ["admin", "contractor", "site_engineer", "subcontractor"],
  submitDailyReport: ["admin", "contractor", "site_engineer", "subcontractor"],
  viewProfitability: ["admin", "contractor"],
  createJob: ["admin", "company", "subcontractor"],
  applyJob: ["job_seeker"],
  manageCalculators: ["admin"],
  createTender: ["admin", "company"],
  applyTender: ["subcontractor"],
  awardTender: ["admin", "company"],
  manageWorkforce: ["admin", "company", "subcontractor", "contractor"],
};

export const CAPABILITY_LABELS = {
  manageUsers: "Manage users",
  createProject: "Create project",
  createSite: "Create site",
  enterDailyData: "Enter daily site data",
  submitDailyReport: "Submit daily report",
  viewProfitability: "View project profitability",
  createJob: "Create job",
  applyJob: "Apply for job",
  manageCalculators: "Manage calculators",
  createTender: "Create tender",
  applyTender: "Apply to tender",
  awardTender: "Award tender",
  manageWorkforce: "Manage workforce",
};

export const can = (capability, role) =>
  (PermissionMatrix[capability] || []).includes(role);

// Admin panel is admin-only; every capability except seeker/subcontractor-only actions applies to admin.
export const adminHasAll = Object.keys(PermissionMatrix)
  .filter((cap) => !["applyJob", "applyTender"].includes(cap))
  .every((cap) => can(cap, "admin"));
