/** The topics in the menu, grouped by what people are doing. A topic the team adds later lands in "More". */
export const PARTS: { label: string; topics: string[] }[] = [
  { label: "Start here", topics: ["getting-started", "account-and-security", "workspace"] },
  { label: "Everyday work", topics: ["projects-and-tasks", "time-and-attendance", "people", "messages-and-docs", "apps-and-notifications"] },
  { label: "Sales and money", topics: ["crm-and-meetings", "finance", "reports-and-notices", "settings-and-plans"] },
];

/** The topics under their group, in the order of `PARTS`. Empty groups are left out. */
export function groupTopics<T extends { slug: string }>(topics: T[]): { label: string; topics: T[] }[] {
  const known = new Set(PARTS.flatMap((part) => part.topics));
  return [
    ...PARTS.map((part) => ({ label: part.label, topics: part.topics.flatMap((slug) => topics.find((topic) => topic.slug === slug) ?? []) })),
    { label: "More", topics: topics.filter((topic) => !known.has(topic.slug)) },
  ].filter((group) => group.topics.length > 0);
}
