/** Heading in content/guides.md -> the topic shown on the site. Order is display order. */
export const TOPICS = [
  { heading: "Getting started", slug: "getting-started", title: "Getting started" },
  { heading: "Account & security", slug: "account-and-security", title: "Account and security" },
  { heading: "Workspace", slug: "workspace", title: "Workspace" },
  { heading: "Projects & tasks", slug: "projects-and-tasks", title: "Projects and tasks" },
  { heading: "Time & attendance", slug: "time-and-attendance", title: "Time and attendance" },
  { heading: "People ops", slug: "people", title: "People" },
  { heading: "CRM & meetings", slug: "crm-and-meetings", title: "CRM and meetings" },
  { heading: "Messages & docs", slug: "messages-and-docs", title: "Messages and docs" },
  { heading: "Finance", slug: "finance", title: "Finance" },
  { heading: "Reports & notices", slug: "reports-and-notices", title: "Reports and notices" },
  { heading: "Settings & plans", slug: "settings-and-plans", title: "Settings and plans" },
  { heading: "PWA & notifications", slug: "apps-and-notifications", title: "Apps and notifications" },
];

/** These contradict the current pricing page, so the team checks them first. */
export const NEEDS_REVIEW = new Set(["modules-unavailable", "payslips", "loans", "plans-billing"]);
