import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { DocLayout } from "@/components/docs/doc-layout";
import { SearchBox } from "@/components/search/search-box";
import { TopicCard } from "@/components/topic-links";
import { PageHeader } from "@/components/ui/page-header";
import { cardLink, overline, sectionGap, sectionTitle, textLink } from "@/components/ui/styles";
import { navTopics } from "@/lib/content/cached";

const DESCRIPTION = "Guides for every part of Taskonomy, from signing in to sending your first invoice.";

export const metadata: Metadata = { title: "Docs", description: DESCRIPTION };

// Rendered in full on the server, so it reads without JavaScript.
export const instant = false;

/** The first three things most people do, in order. */
const START = [
  { href: "/docs/getting-started/sign-in", title: "Sign in and create an account", about: "Two minutes, and you are in." },
  { href: "/docs/getting-started/create-join-agency", title: "Create or join a workspace", about: "Start your own, or accept an invite from your team." },
  { href: "/docs/getting-started/roles-permissions", title: "Roles and permissions", about: "Who can see and change what." },
];

/** The topics in the menu, grouped by what people are doing. A topic the team adds later lands in "More". */
const PARTS: { label: string; topics: string[] }[] = [
  { label: "Start here", topics: ["getting-started", "account-and-security", "workspace"] },
  { label: "Everyday work", topics: ["projects-and-tasks", "time-and-attendance", "people", "messages-and-docs", "apps-and-notifications"] },
  { label: "Sales and money", topics: ["crm-and-meetings", "finance", "reports-and-notices", "settings-and-plans"] },
];

const CONTENTS = [
  { id: "what", text: "What is Taskonomy?" },
  { id: "start", text: "Next steps" },
  { id: "topics", text: "Browse by topic" },
  { id: "help", text: "Get help" },
];

export default async function DocsPage() {
  // Read for each visit (from cache), so the site builds without a database.
  await connection();
  const topics = await navTopics();
  const known = new Set(PARTS.flatMap((part) => part.topics));
  const groups = [
    ...PARTS.map((part) => ({ label: part.label, topics: part.topics.flatMap((slug) => topics.find((topic) => topic.slug === slug) ?? []) })),
    { label: "More", topics: topics.filter((topic) => !known.has(topic.slug)) },
  ].filter((group) => group.topics.length > 0);
  return (
    <DocLayout contents={CONTENTS} header={<PageHeader title="Taskonomy Docs" description={DESCRIPTION} />}>
      <div className="mb-8 max-w-xl">
        <SearchBox />
      </div>

      <section aria-labelledby="what" className="max-w-3xl space-y-4 leading-relaxed">
        <h2 id="what" className={sectionTitle}>What is Taskonomy?</h2>
        <p>
          Taskonomy is one workspace for the whole agency. Projects, tasks and time sit beside attendance and leave, and sales and finance
          sit beside those, so nobody has to open three apps to answer a simple question.
        </p>
        <p>You pay one price for the team, however many people you hire. These docs show you how each part works, one short guide at a time.</p>
        <p>
          In these guides, <strong>select</strong> means click or tap. Words in <strong>bold</strong> are the names you see on the screen, such as a button or a menu.
        </p>
      </section>

      <section aria-labelledby="start" className={sectionGap}>
        <h2 id="start" className={sectionTitle}>Next steps</h2>
        <p className="mt-4 mb-6 max-w-3xl leading-relaxed">New here? These three get you going.</p>
        <ul className="grid gap-4 md:grid-cols-3">
          {START.map((step) => (
            <li key={step.href}>
              <Link
                href={step.href}
                className={`${cardLink} flex h-full flex-col gap-2 p-4 sm:p-6`}
              >
                <span className="text-heading font-semibold">{step.title}</span>
                <span className="text-sm text-muted-foreground">{step.about}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="topics" className={sectionGap}>
        <h2 id="topics" className={sectionTitle}>Browse by topic</h2>
        <div className="mt-6 space-y-8">
          {groups.map((group) => (
            <div key={group.label}>
              <h3 className={`${overline} mb-3`}>{group.label}</h3>
              <ul className="grid gap-4 md:grid-cols-2">
                {group.topics.map((topic) => (
                  <li key={topic.slug}>
                    <TopicCard topic={topic} as="h4" />
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <section aria-labelledby="help" className={`${sectionGap} max-w-3xl space-y-4 leading-relaxed`}>
        <h2 id="help" className={sectionTitle}>Get help</h2>
        <p>
          Can&rsquo;t find what you need? <Link href="/contact" className={textLink}>Write to our team</Link> and a person will help you. You can
          also <Link href="/community" className={textLink}>see what other customers asked</Link>, or read the <Link href="/faq" className={textLink}>common questions</Link>.
        </p>
      </section>

    </DocLayout>
  );
}
