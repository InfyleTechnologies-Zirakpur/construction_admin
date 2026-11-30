import { apiClient } from "./client";

const unwrap = (promise) => promise.then((response) => response.data);

export const apiError = (error) => {
  const res = error?.response?.data;
  if (res?.errors && typeof res.errors === "object") {
    const firstFieldErrors = Object.entries(res.errors)
      .flatMap(([field, msgs]) =>
        Array.isArray(msgs) ? msgs.map((m) => `${field}: ${m}`) : []
      )
      .slice(0, 3);
    if (firstFieldErrors.length > 0) {
      return `${res.message || "Validation failed"} — ${firstFieldErrors.join("; ")}`;
    }
  }
  return res?.message || error?.message || "Something went wrong";
};

const WRAPPER_KEYS = new Set(["success", "message", "data"]);

const isPureWrapper = (obj) => {
  if (!obj || typeof obj !== "object" || Array.isArray(obj)) return false;
  if (!("data" in obj) || obj.data === undefined) return false;
  const keys = Object.keys(obj);
  return keys.length > 0 && keys.every((k) => WRAPPER_KEYS.has(k));
};

/**
 * Unwraps NestJS TransformInterceptor + controller `{ success, message, data }` envelopes
 * down to the core entity / payload object.
 */
export const extractData = (payload) => {
  let curr = payload;
  let guard = 0;
  while (guard < 4 && isPureWrapper(curr)) {
    curr = curr.data;
    guard += 1;
  }
  return curr;
};

/**
 * Extracts `{ items, total, page, limit, totalPages, summary }` from any backend list response:
 * - `{ success, message, data: [...] }`
 * - `{ success, message, data: { data: [...], total, page, limit } }`
 * - `{ success, message, data: { users: [...], meta: { total, page, limit, totalPages } } }`
 * - `{ success, message, data: { success: true, data: { items: [...], total, summary } } }`
 */
export const extractList = (payload) => {
  if (!payload) return { items: [], total: 0 };

  let curr = payload;
  let total;
  let page;
  let limit;
  let totalPages;
  let summary;

  for (let i = 0; i < 4; i++) {
    if (!curr || typeof curr !== "object") break;
    if (Array.isArray(curr)) {
      return {
        items: curr,
        total: total ?? curr.length,
        page,
        limit,
        totalPages,
        summary,
      };
    }

    if (curr.total !== undefined) total = curr.total;
    if (curr.page !== undefined) page = curr.page;
    if (curr.limit !== undefined) limit = curr.limit;
    if (curr.totalPages !== undefined) totalPages = curr.totalPages;
    if (curr.summary !== undefined) summary = curr.summary;

    if (curr.meta && typeof curr.meta === "object") {
      if (curr.meta.total !== undefined) total = curr.meta.total;
      if (curr.meta.page !== undefined) page = curr.meta.page;
      if (curr.meta.limit !== undefined) limit = curr.meta.limit;
      if (curr.meta.totalPages !== undefined) totalPages = curr.meta.totalPages;
    }

    if (Array.isArray(curr.items)) {
      return {
        items: curr.items,
        total: total ?? curr.items.length,
        page,
        limit,
        totalPages,
        summary,
      };
    }

    const arrayValue = Object.entries(curr).find(
      ([k, v]) => k !== "meta" && Array.isArray(v)
    )?.[1];
    if (arrayValue) {
      return {
        items: arrayValue,
        total: total ?? arrayValue.length,
        page,
        limit,
        totalPages,
        summary,
      };
    }

    if (curr.data && typeof curr.data === "object") {
      curr = curr.data;
    } else {
      break;
    }
  }

  return { items: [], total: total ?? 0, page, limit, totalPages, summary };
};

export const authApi = {
  login: (payload) =>
    unwrap(apiClient.post("/auth/login", { method: "email", ...payload })),
  me: () => unwrap(apiClient.get("/auth/me")),
  logout: (fcmToken) =>
    unwrap(apiClient.post("/auth/logout", fcmToken ? { fcmToken } : {})),
};

export const usersApi = {
  list: (params) => unwrap(apiClient.get("/users", { params })),
  get: (id) => unwrap(apiClient.get(`/users/${id}`)),
  create: (payload) => unwrap(apiClient.post("/users", payload)),
  update: (id, payload) => unwrap(apiClient.patch(`/users/${id}`, payload)),
  remove: (id) => unwrap(apiClient.delete(`/users/${id}`)),
  profile: () => unwrap(apiClient.get("/users/profile")),
  updateProfile: (payload) => unwrap(apiClient.patch("/users/profile", payload)),
};

export const companiesApi = {
  list: (params) => unwrap(apiClient.get("/companies", { params })),
  get: (id) => unwrap(apiClient.get(`/companies/${id}`)),
  create: (payload) => unwrap(apiClient.post("/companies", payload)),
  update: (id, payload) => unwrap(apiClient.patch(`/companies/${id}`, payload)),
  verify: (id, payload) =>
    unwrap(apiClient.patch(`/companies/${id}/verify`, payload)),
};

export const contractorsApi = {
  list: (params) => unwrap(apiClient.get("/contractors", { params })),
  get: (id) => unwrap(apiClient.get(`/contractors/${id}`)),
  create: (payload) => unwrap(apiClient.post("/contractors", payload)),
  update: (id, payload) => unwrap(apiClient.patch(`/contractors/${id}`, payload)),
  verify: (id, payload) =>
    unwrap(apiClient.patch(`/contractors/${id}/verify`, payload)),
};

export const subcontractorsApi = {
  list: (params) => unwrap(apiClient.get("/subcontractors", { params })),
  get: (id) => unwrap(apiClient.get(`/subcontractors/${id}`)),
  create: (payload) => unwrap(apiClient.post("/subcontractors", payload)),
  update: (id, payload) =>
    unwrap(apiClient.patch(`/subcontractors/${id}`, payload)),
  statusHistory: (id) =>
    unwrap(apiClient.get(`/subcontractors/${id}/status-history`)),
  verify: (id, payload) =>
    unwrap(apiClient.patch(`/subcontractors/${id}/verify`, payload)),
  approve: (id, reason) =>
    unwrap(apiClient.patch(`/subcontractors/${id}/approve`, reason ? { reason } : {})),
  reject: (id, reason) =>
    unwrap(apiClient.patch(`/subcontractors/${id}/reject`, { reason })),
  ban: (id, reason) =>
    unwrap(apiClient.patch(`/subcontractors/${id}/ban`, reason ? { reason } : {})),
  unban: (id, reason) =>
    unwrap(apiClient.patch(`/subcontractors/${id}/unban`, reason ? { reason } : {})),
  activate: (id, reason) =>
    unwrap(apiClient.patch(`/subcontractors/${id}/activate`, reason ? { reason } : {})),
  deactivate: (id, reason) =>
    unwrap(apiClient.patch(`/subcontractors/${id}/deactivate`, reason ? { reason } : {})),
  updateStatus: (id, payload) =>
    unwrap(apiClient.patch(`/subcontractors/${id}/status`, payload)),
};

export const tendersApi = {
  list: (params) => unwrap(apiClient.get("/tenders", { params })),
  mine: (params) => unwrap(apiClient.get("/tenders/mine", { params })),
  get: (id) => unwrap(apiClient.get(`/tenders/${id}`)),
  create: (payload) => unwrap(apiClient.post("/tenders", payload)),
  update: (id, payload) => unwrap(apiClient.patch(`/tenders/${id}`, payload)),
  close: (id) => unwrap(apiClient.post(`/tenders/${id}/close`)),
  cancel: (id) => unwrap(apiClient.post(`/tenders/${id}/cancel`)),
  updateStatus: (id, status) =>
    unwrap(apiClient.patch(`/tenders/${id}/status`, { status })),
  award: (id, payload) => unwrap(apiClient.post(`/tenders/${id}/award`, payload)),
  applicationsForTender: (id, params) =>
    unwrap(apiClient.get(`/tenders/${id}/applications`, { params })),
  getApplication: (id) => unwrap(apiClient.get(`/tenders/applications/${id}`)),
  updateApplicationStatus: (id, payload) =>
    unwrap(apiClient.patch(`/tenders/applications/${id}/status`, payload)),
  bulkShortlist: (applicationIds) =>
    unwrap(apiClient.post("/tenders/applications/bulk-shortlist", { applicationIds })),
  reports: (id, params) => unwrap(apiClient.get(`/tenders/${id}/reports`, { params })),
  createReport: (id, payload) =>
    unwrap(apiClient.post(`/tenders/${id}/reports`, payload)),
};

export const workersApi = {
  list: (params) => unwrap(apiClient.get("/workers", { params })),
  available: (params) => unwrap(apiClient.get("/workers/available", { params })),
  get: (id) => unwrap(apiClient.get(`/workers/${id}`)),
  create: (payload) => unwrap(apiClient.post("/workers", payload)),
  update: (id, payload) => unwrap(apiClient.patch(`/workers/${id}`, payload)),
  remove: (id) => unwrap(apiClient.delete(`/workers/${id}`)),
  hired: (params) => unwrap(apiClient.get("/workers/hired", { params })),
  hiredDetail: (id) => unwrap(apiClient.get(`/workers/hired/${id}`)),
  history: (params) => unwrap(apiClient.get("/workers/history", { params })),
  hire: (payload) => unwrap(apiClient.post("/workers/hire", payload)),
  fire: (id, payload) => unwrap(apiClient.post(`/workers/${id}/fire`, payload)),
  terminateAssignment: (assignmentId, payload) =>
    unwrap(apiClient.post(`/workers/assignments/${assignmentId}/terminate`, payload)),
  updateAssignment: (assignmentId, payload) =>
    unwrap(apiClient.patch(`/workers/assignments/${assignmentId}`, payload)),
  updateAvailability: (id, payload) =>
    unwrap(apiClient.patch(`/workers/${id}/availability`, payload)),
};

export const projectsApi = {
  list: (params) => unwrap(apiClient.get("/projects", { params })),
  stats: () => unwrap(apiClient.get("/projects/stats")),
  get: (id) => unwrap(apiClient.get(`/projects/${id}`)),
  create: (payload) => unwrap(apiClient.post("/projects", payload)),
  update: (id, payload) => unwrap(apiClient.patch(`/projects/${id}`, payload)),
  sites: (projectId) => unwrap(apiClient.get(`/projects/${projectId}/sites`)),
  createSite: (projectId, payload) =>
    unwrap(apiClient.post(`/projects/${projectId}/sites`, payload)),
  site: (siteId) => unwrap(apiClient.get(`/sites/${siteId}`)),
  updateSite: (siteId, payload) =>
    unwrap(apiClient.patch(`/sites/${siteId}`, payload)),
  assignEngineer: (siteId, userId) =>
    unwrap(apiClient.post(`/sites/${siteId}/assign-engineer`, { userId })),
  removeEngineer: (siteId, assignmentId) =>
    unwrap(apiClient.delete(`/sites/${siteId}/assignments/${assignmentId}`)),
};

export const siteEngineersApi = {
  list: () => unwrap(apiClient.get("/site-engineers")),
  stats: () => unwrap(apiClient.get("/site-engineers/stats")),
  get: (id) => unwrap(apiClient.get(`/site-engineers/${id}`)),
  create: (payload) => unwrap(apiClient.post("/site-engineers", payload)),
  updatePassword: (id, password) =>
    unwrap(apiClient.put(`/site-engineers/${id}/password`, { password })),
};

export const materialsApi = {
  list: (params) => unwrap(apiClient.get("/materials", { params })),
  get: (id) => unwrap(apiClient.get(`/materials/${id}`)),
  create: (payload) => unwrap(apiClient.post("/materials", payload)),
  update: (id, payload) => unwrap(apiClient.patch(`/materials/${id}`, payload)),
  siteTransactions: (siteId, params) =>
    unwrap(apiClient.get(`/sites/${siteId}/materials`, { params })),
  createSiteTransaction: (siteId, payload) =>
    unwrap(apiClient.post(`/sites/${siteId}/materials`, payload)),
  siteStock: (siteId, params) =>
    unwrap(apiClient.get(`/sites/${siteId}/materials/stock`, { params })),
  getTransaction: (id) =>
    unwrap(apiClient.get(`/materials/transactions/${id}`)),
  updateRequestStatus: (id, payload) =>
    unwrap(apiClient.patch(`/materials/transactions/${id}/status`, payload)),
};

export const attendanceApi = {
  list: (params) => unwrap(apiClient.get("/attendance", { params })),
  summary: (params) => unwrap(apiClient.get("/attendance/summary", { params })),
  today: (params) => unwrap(apiClient.get("/attendance/today", { params })),
  get: (id) => unwrap(apiClient.get(`/attendance/${id}`)),
  mark: (payload) => unwrap(apiClient.post("/attendance", payload)),
  siteAttendance: (siteId, params) =>
    unwrap(apiClient.get(`/sites/${siteId}/attendance`, { params })),
  siteCheckIn: (siteId, payload) =>
    unwrap(apiClient.post(`/sites/${siteId}/attendance/check-in`, payload)),
  siteCheckOut: (siteId, payload) =>
    unwrap(apiClient.post(`/sites/${siteId}/attendance/check-out`, payload)),
  siteLabour: (siteId, params) =>
    unwrap(apiClient.get(`/sites/${siteId}/labour`, { params })),
  createSiteLabour: (siteId, payload) =>
    unwrap(apiClient.post(`/sites/${siteId}/labour`, payload)),
};

export const expensesApi = {
  listBySite: (siteId, params) =>
    unwrap(apiClient.get(`/sites/${siteId}/expenses`, { params })),
  createForSite: (siteId, payload) =>
    unwrap(apiClient.post(`/sites/${siteId}/expenses`, payload)),
  get: (id) => unwrap(apiClient.get(`/expenses/${id}`)),
  update: (id, payload) => unwrap(apiClient.patch(`/expenses/${id}`, payload)),
};

export const paymentsApi = {
  list: (params) => unwrap(apiClient.get("/payments", { params })),
  get: (id) => unwrap(apiClient.get(`/payments/${id}`)),
  create: (payload) => unwrap(apiClient.post("/payments", payload)),
  updateStatus: (id, payload) =>
    unwrap(apiClient.patch(`/payments/${id}/status`, payload)),
  refund: (id, reason) =>
    unwrap(apiClient.post(`/payments/${id}/refund`, reason ? { reason } : {})),
};

export const jobsApi = {
  list: (params) => unwrap(apiClient.get("/jobs", { params })),
  counts: () => unwrap(apiClient.get("/jobs/counts")),
  get: (id) => unwrap(apiClient.get(`/jobs/${id}`)),
  create: (payload) => unwrap(apiClient.post("/jobs", payload)),
  update: (id, payload) => unwrap(apiClient.patch(`/jobs/${id}`, payload)),
  moderate: (id, payload) =>
    unwrap(apiClient.patch(`/jobs/${id}/moderate`, payload)),
  close: (id) => unwrap(apiClient.post(`/jobs/${id}/close`)),
  remove: (id) => unwrap(apiClient.delete(`/jobs/${id}`)),
};

export const postsApi = {
  list: (params) => unwrap(apiClient.get("/posts", { params })),
  get: (id) => unwrap(apiClient.get(`/posts/${id}`)),
  create: (payload) => unwrap(apiClient.post("/posts", payload)),
  update: (id, payload) => unwrap(apiClient.patch(`/posts/${id}`, payload)),
  remove: (id) => unwrap(apiClient.delete(`/posts/${id}`)),
  toggleLike: (id) => unwrap(apiClient.post(`/posts/${id}/like`)),
  comments: (id, params) =>
    unwrap(apiClient.get(`/posts/${id}/comments`, { params })),
  addComment: (id, payload) =>
    unwrap(apiClient.post(`/posts/${id}/comments`, payload)),
};

export const applicationsApi = {
  list: (params) => unwrap(apiClient.get("/applications", { params })),
  get: (id) => unwrap(apiClient.get(`/applications/${id}`)),
  updateStatus: (id, payload) =>
    unwrap(apiClient.patch(`/applications/${id}/status`, payload)),
  bulkShortlist: (applicationIds) =>
    unwrap(apiClient.post("/applications/bulk-shortlist", { applicationIds })),
};

export const documentsApi = {
  list: (params) => unwrap(apiClient.get("/documents", { params })),
  get: (id) => unwrap(apiClient.get(`/documents/${id}`)),
  getUrl: (id) => unwrap(apiClient.get(`/documents/${id}/url`)),
  upload: (formData) => unwrap(apiClient.post("/documents/upload", formData)),
  presign: (payload) => unwrap(apiClient.post("/documents/presign", payload)),
  remove: (id) => unwrap(apiClient.delete(`/documents/${id}`)),
};

export const auditApi = {
  list: (params) => unwrap(apiClient.get("/audit-logs", { params })),
  get: (id) => unwrap(apiClient.get(`/audit-logs/${id}`)),
  create: (payload) => unwrap(apiClient.post("/audit-logs", payload)),
};

export const reportsApi = {
  projectReports: (projectId, params) =>
    unwrap(apiClient.get(`/projects/${projectId}/reports`, { params })),
  siteReports: (siteId, params) =>
    unwrap(apiClient.get(`/sites/${siteId}/daily-reports`, { params })),
  createSiteReport: (siteId, payload) =>
    unwrap(apiClient.post(`/sites/${siteId}/daily-reports`, payload)),
  get: (id) => unwrap(apiClient.get(`/reports/${id}`)),
  updateDailyReport: (id, payload) =>
    unwrap(apiClient.patch(`/reports/${id}`, payload)),
  updateStatus: (id, payload) =>
    unwrap(apiClient.patch(`/reports/${id}/status`, payload)),
  recordProgress: (siteId, payload) =>
    unwrap(apiClient.post(`/sites/${siteId}/progress`, payload)),
  siteProgress: (siteId, params) =>
    unwrap(apiClient.get(`/sites/${siteId}/progress`, { params })),

  // Project analytics
  projectSummary: (projectId) =>
    unwrap(apiClient.get(`/reports/projects/${projectId}/summary`)),
  projectProgress: (projectId) =>
    unwrap(apiClient.get(`/reports/projects/${projectId}/progress`)),
  projectCost: (projectId, params) =>
    unwrap(apiClient.get(`/reports/projects/${projectId}/cost`, { params })),
  projectLabourCost: (projectId, params) =>
    unwrap(apiClient.get(`/reports/projects/${projectId}/labour-cost`, { params })),
  projectMaterialCost: (projectId, params) =>
    unwrap(apiClient.get(`/reports/projects/${projectId}/material-cost`, { params })),
  projectExpenses: (projectId, params) =>
    unwrap(apiClient.get(`/reports/projects/${projectId}/expenses`, { params })),
  projectProfitability: (projectId) =>
    unwrap(apiClient.get(`/reports/projects/${projectId}/profitability`)),
  projectDailyReports: (projectId, params) =>
    unwrap(apiClient.get(`/reports/projects/${projectId}/daily-reports`, { params })),

  // Site analytics
  siteLabour: (siteId, params) =>
    unwrap(apiClient.get(`/reports/sites/${siteId}/labour`, { params })),
  siteMaterials: (siteId, params) =>
    unwrap(apiClient.get(`/reports/sites/${siteId}/materials`, { params })),
  siteExpenses: (siteId, params) =>
    unwrap(apiClient.get(`/reports/sites/${siteId}/expenses`, { params })),
  siteProgressCurve: (siteId, params) =>
    unwrap(apiClient.get(`/reports/sites/${siteId}/progress`, { params })),

  // Operational & financial analytics
  opsAttendance: (params) =>
    unwrap(apiClient.get("/reports/operations/attendance", { params })),
  opsContractors: (params) =>
    unwrap(apiClient.get("/reports/operations/contractors", { params })),
  opsUsers: (params) =>
    unwrap(apiClient.get("/reports/operations/users", { params })),
  opsCompanies: (params) =>
    unwrap(apiClient.get("/reports/operations/companies", { params })),
  opsJobsApps: (params) =>
    unwrap(apiClient.get("/reports/operations/jobs-applications", { params })),
  financialCosts: (params) =>
    unwrap(apiClient.get("/reports/financial/costs", { params })),
  financialProfitability: (params) =>
    unwrap(apiClient.get("/reports/financial/profitability", { params })),
  placements: (params) => unwrap(apiClient.get("/reports/placements", { params })),
  workers: (params) => unwrap(apiClient.get("/reports/workers", { params })),
  revenue: (params) => unwrap(apiClient.get("/reports/revenue", { params })),

  // Server exports
  createExport: (payload) => unwrap(apiClient.post("/reports/export", payload)),
  listExports: () => unwrap(apiClient.get("/reports/export")),
  getExportStatus: (id) => unwrap(apiClient.get(`/reports/export/${id}`)),
  downloadExportBlob: (id) =>
    apiClient.get(`/reports/export/${id}/download`, { responseType: "blob" }),
  directExportBlob: (params) =>
    apiClient.get("/reports/export/download", { params, responseType: "blob" }),
};

export const notificationsApi = {
  mine: (params) => unwrap(apiClient.get("/notifications", { params })),
  adminList: (params) => unwrap(apiClient.get("/notifications/admin", { params })),
  send: (payload) => unwrap(apiClient.post("/notifications/send", payload)),
  markRead: (id) => unwrap(apiClient.patch(`/notifications/${id}/read`)),
  markAllRead: () => unwrap(apiClient.patch("/notifications/read-all")),
  registerDevice: (payload) =>
    unwrap(apiClient.post("/notifications/register-device", payload)),
  unregisterDevice: (token) =>
    unwrap(apiClient.delete("/notifications/unregister-device", { data: { token } })),
};

export const conversationsApi = {
  list: () => unwrap(apiClient.get("/conversations")),
  get: (id) => unwrap(apiClient.get(`/conversations/${id}`)),
  messages: (id) => unwrap(apiClient.get(`/conversations/${id}/messages`)),
  sendMessage: (id, text) =>
    unwrap(apiClient.post(`/conversations/${id}/messages`, { text })),
  markRead: (id) => unwrap(apiClient.patch(`/conversations/${id}/read`)),
};

export const calculatorsApi = {
  concrete: (params) => unwrap(apiClient.get("/calculators/concrete", { params })),
  cement: (params) => unwrap(apiClient.get("/calculators/cement", { params })),
  sand: (params) => unwrap(apiClient.get("/calculators/sand", { params })),
  aggregate: (params) => unwrap(apiClient.get("/calculators/aggregate", { params })),
  brick: (params) => unwrap(apiClient.get("/calculators/brick", { params })),
  steel: (params) => unwrap(apiClient.get("/calculators/steel", { params })),
  flooring: (params) => unwrap(apiClient.get("/calculators/flooring", { params })),
  paint: (params) => unwrap(apiClient.get("/calculators/paint", { params })),
  plaster: (params) => unwrap(apiClient.get("/calculators/plaster", { params })),
  materialEstimation: (params) =>
    unwrap(apiClient.get("/calculators/material-estimation", { params })),
};
