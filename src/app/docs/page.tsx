import { ArrowRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { DocLayout } from "@/components/docs/doc-layout";
import { DocCard, tile } from "@/components/docs/doc-card";
import { DOC_LEAD, DOC_TITLE } from "@/components/docs/doc-header";
import { StillStuck } from "@/components/still-stuck";
import { TopicIcon } from "@/components/topic-icon";
import { buttonClass } from "@/components/ui/button";
import { sectionGap, sectionTitle } from "@/components/ui/styles";
import { navTopics } from "@/lib/content/cached";
import { groupTopics } from "@/lib/content/topic-groups";
import { aboutTopic } from "@/lib/content/topics";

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

const CONTENTS = [
  { id: "start", text: "Next steps" },
  { id: "topics", text: "Browse by topic" },
  { id: "what", text: "What is Taskonomy?" },
  { id: "stuck", text: "Still stuck?" },
];

export default async function DocsPage() {
  // Read for each visit (from cache), so the site builds without a database.
  await connection();
  const groups = groupTopics(await navTopics());
  const header = (
    <header className="mb-10 max-w-[45rem] rounded-panel bg-tint px-6 py-8 sm:px-10 sm:py-12">
      <h1 className={DOC_TITLE}>Taskonomy Docs</h1>
      <p className={`mt-3 ${DOC_LEAD}`}>{DESCRIPTION}</p>
      <div className="mt-6 flex flex-wrap gap-3">
        <Link href={START[0].href} className={buttonClass()}>
          Get started <ArrowRight aria-hidden className="size-4" />
        </Link>
      </div>
    </header>
  );
  return (
    <DocLayout contents={CONTENTS} header={header}>
      <section aria-labelledby="start">
        <h2 id="start" className={sectionTitle}>Next steps</h2>
        <p className="mt-4 mb-6 max-w-3xl leading-relaxed">New here? These three get you going.</p>
        <ul className="grid gap-4 md:grid-cols-3">
          {START.map((step, index) => (
            <li key={step.href}>
              <DocCard
                href={step.href}
                badge={<span className={`${tile} rounded-full bg-brand text-sm font-semibold text-brand-foreground`}>{index + 1}</span>}
                title={step.title}
                about={step.about}
                foot="Read the guide"
              />
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="topics" className={sectionGap}>
        <h2 id="topics" className={sectionTitle}>Browse by topic</h2>
        {/* One grid in the order of the menu, so no row is left with a single card. */}
        <ul className="mt-6 grid grid-cols-2 gap-3 sm:gap-4">
          {groups.flatMap((group) => group.topics).map((topic) => (
            <li key={topic.slug}>
              <DocCard
                href={`/docs/${topic.slug}`}
                badge={<TopicIcon slug={topic.slug} />}
                title={topic.title}
                about={aboutTopic(topic.slug)}
                foot={`${topic.guides.length} ${topic.guides.length === 1 ? "guide" : "guides"}`}
                compact
              />
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="what" className={`${sectionGap} max-w-3xl space-y-4 leading-relaxed`}>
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
      <StillStuck />
    </DocLayout>
  );
}
