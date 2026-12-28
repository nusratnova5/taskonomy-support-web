import type { ReactNode } from "react";
import { formLead, pageTitle } from "@/components/ui/styles";

export type Fact = { name: string; text: string };

const SUPPORT: Fact[] = [
  { name: "Guides first", text: "Step-by-step help for every module." },
  { name: "One place", text: "Follow every question and answer." },
  { name: "Replies by email", text: "A person writes back to you." },
];

type Props = {
  title: string;
  /** The line or lines under the title. */
  lead?: ReactNode;
  /** Short rows under the lead, shown on wide screens only. */
  facts?: Fact[];
  /** A small line under the rows. */
  note?: ReactNode;
  /** The title and what is beside it go once the form has been sent. */
  hideWhenSent?: boolean;
  children: ReactNode;
};

/**
 * The page for signing in, signing up, contacting us and the other account steps: the title and a few short facts on the left, centred against the form on the right.
 * It is centred on purpose: the form is taller than the left side, and at the top it left a large empty space under it. So the title sits lower than on other pages.
 * Do not move it back to the top.
 * On a phone the title comes first, then the form. Below the two columns both share one column of the form's width, centred, so there is no empty strip beside it. The title is the page's one heading.
 */
export function SplitPage({ title, lead, facts = SUPPORT, note, hideWhenSent = false, children }: Props) {
  return (
    // `group`: a page that hides its introduction once a message is sent looks for what marks it as sent.
    <section className="group grid w-full items-start gap-12 lg:grid-cols-2 lg:items-center lg:gap-x-0">
      <div className={`mx-auto w-full max-w-lg lg:mx-0 lg:max-w-none lg:pr-12 ${hideWhenSent ? "group-has-[[data-sent]]:hidden" : ""}`}>
        <h1 className={pageTitle}>{title}</h1>
        {lead && <div className="max-w-lg">{typeof lead === "string" ? <p className={formLead}>{lead}</p> : lead}</div>}
        <dl className="mt-12 hidden divide-y divide-border border-y border-border lg:block">
          {facts.map(({ name, text }) => (
            <div key={name} className="grid gap-1 py-4 sm:grid-cols-[8rem_1fr] sm:gap-6">
              <dt className="font-medium">{name}</dt>
              <dd className="text-muted-foreground">{text}</dd>
            </div>
          ))}
        </dl>
        {note && <p className="mt-4 text-sm text-muted-foreground lg:mt-6">{note}</p>}
      </div>
      {/* A short line between the two sides, in the middle. It goes with the left side once that is hidden. */}
      <div className={`mx-auto w-full max-w-lg lg:relative lg:mx-0 lg:max-w-none lg:pl-12 lg:before:absolute lg:before:top-1/2 lg:before:left-0 lg:before:h-4/5 lg:before:w-px lg:before:-translate-y-1/2 lg:before:bg-border ${hideWhenSent ? "lg:group-has-[[data-sent]]:before:hidden lg:group-has-[[data-sent]]:pl-0" : ""}`}>{children}</div>
    </section>
  );
}
