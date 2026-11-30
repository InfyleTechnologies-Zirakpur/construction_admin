// Deep-link map: backend notification event -> admin screen.
// referenceId becomes ?focus=<id> so the target row highlights + scrolls into view.
export const NOTIFICATION_TARGETS = {
  new_job: (ref) => `/jobs${ref ? `?focus=${ref}` : ""}`,
  application_update: (ref) => `/applications${ref ? `?focus=${ref}` : ""}`,
  project_assignment: (ref) => `/projects${ref ? `?focus=${ref}` : ""}`,
  project_update: (ref) => `/projects${ref ? `?focus=${ref}` : ""}`,
  site_assignment: (ref) => `/site-operations${ref ? `?focus=${ref}` : ""}`,
  attendance_event: (ref) => `/site-operations${ref ? `?focus=${ref}` : ""}`,
  daily_report_submitted: (ref) => `/reports${ref ? `?focus=${ref}` : ""}`,
  new_tender_posted: (ref) => `/tenders${ref ? `/${ref}` : ""}`,
  tender_application_received: (ref) => `/tenders${ref ? `?focus=${ref}` : ""}`,
  tender_application_status: (ref) => `/tenders${ref ? `?focus=${ref}` : ""}`,
  tender_report_submitted: (ref) => `/tenders${ref ? `?focus=${ref}` : ""}`,
  subcontractor_approved: (ref) => `/subcontractors${ref ? `/${ref}` : ""}`,
  subcontractor_rejected: (ref) => `/subcontractors${ref ? `/${ref}` : ""}`,
  subcontractor_banned: (ref) => `/subcontractors${ref ? `/${ref}` : ""}`,
  subcontractor_unbanned: (ref) => `/subcontractors${ref ? `/${ref}` : ""}`,
  subcontractor_activated: (ref) => `/subcontractors${ref ? `/${ref}` : ""}`,
  subcontractor_deactivated: (ref) => `/subcontractors${ref ? `/${ref}` : ""}`,
  worker_hired: (ref) => `/workers${ref ? `?focus=${ref}` : ""}`,
  worker_terminated: (ref) => `/workers${ref ? `?focus=${ref}` : ""}`,
  material_request_created: () => `/materials`,
  material_request_approved: () => `/materials`,
  material_request_fulfilled: () => `/materials`,
  material_request_rejected: () => `/materials`,
  admin_announcement: () => null,
};

export const notificationTarget = (notif) => {
  const fn = NOTIFICATION_TARGETS[notif.event];
  if (!fn) return "/dashboard";
  return fn(notif.referenceId) || null;
};
