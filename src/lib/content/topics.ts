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

const ABOUT: Record<string, string> = {
  "getting-started": "Create an account, sign in and join your team.",
  "account-and-security": "Change your password, email or profile, and keep your account safe.",
  workspace: "Find your way around, and move between teams.",
  "projects-and-tasks": "Plan work, give people tasks and time them.",
  "time-and-attendance": "Record your hours and check in for the day.",
  people: "Invite people, set up teams and ask for leave.",
  "crm-and-meetings": "Keep track of customers and sales, and hold calls.",
  "messages-and-docs": "Chat with your team and write pages together.",
  finance: "Send invoices, and see money coming in and going out.",
  "reports-and-notices": "See how work is going, and share news with everyone.",
  "settings-and-plans": "Set up your workspace, and choose or cancel your plan.",
  "apps-and-notifications": "Use Taskonomy on your phone, and choose your alerts.",
};

/** What a topic is about, in plain words. Nothing for a topic the team added later. */
export const aboutTopic = (slug: string): string | undefined => ABOUT[slug];
