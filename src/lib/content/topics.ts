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

const INTRO: Record<string, string> = {
  "getting-started": "Everything you need to get into Taskonomy for the first time. You will sign in, set up or join a workspace, and see who can do what.",
  "account-and-security": "Your profile, your password and the ways you sign in. These guides help you keep your account yours, even if you lose a phone.",
  workspace: "How to find your way around Taskonomy. You will learn the menu and search, what the Home page shows, and how to switch between teams.",
  "projects-and-tasks": "Where the daily work happens. Set up a project for a client, give people tasks, and time the work as you go.",
  "time-and-attendance": "Record your hours, send your week for approval, and check in for the day. Teams with a time clock can connect it here too.",
  people: "Invite people, put them in teams and keep their details up to date. This is also where leave and loans live.",
  "crm-and-meetings": "Keep track of leads and customers from first hello to signed deal. Plan client meetings and hold calls without leaving Taskonomy.",
  "messages-and-docs": "Talk with your team and write pages together, in the same place as the work.",
  finance: "See what the business earned and spent, bill clients from their projects, and show your team their payslips.",
  "reports-and-notices": "See how work is going in numbers, and post news that everyone in the workspace can read.",
  "settings-and-plans": "Set up your workspace, then choose, change or cancel your plan. Most of this is for owners and admins.",
  "apps-and-notifications": "Put Taskonomy on your phone, keep working when the signal drops, and choose which alerts you get.",
};

/** A topic's opening paragraph, a little longer than `aboutTopic`. Falls back to that for a topic the team added later. */
export const introTopic = (slug: string): string | undefined => INTRO[slug] ?? ABOUT[slug];

const BEFORE: Record<string, string> = {
  "getting-started": "You need an email address. To join an existing team, ask an owner or admin for an invitation. To start your own, you do not need one.",
  people: "Inviting people and approving leave is for owners, admins and managers. If you are a member, you can still read how to ask for leave.",
  finance: "Most of this is only for owners and admins. Each guide says at the top who can do it.",
};

/** What to know first, for the few topics where it matters. */
export const beforeTopic = (slug: string): string | undefined => BEFORE[slug];
