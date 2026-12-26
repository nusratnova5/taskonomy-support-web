import { BookOpen, Inbox, Mail, type LucideIcon } from "lucide-react";
import Image from "next/image";
import type { ReactNode } from "react";

type Point = { icon: LucideIcon; title: string; text: string };

const SUPPORT: { heading: string; points: Point[] } = {
  heading: "Help from the Taskonomy team",
  points: [
    { icon: BookOpen, title: "Guides first", text: "Step-by-step guides for every part of Taskonomy." },
    { icon: Inbox, title: "One place for your questions", text: "Follow every question and answer after you sign in." },
    { icon: Mail, title: "Replies by email", text: "A person from our team writes back to you." },
  ],
};

/**
 * The page for signing in, signing up, getting help and the other account steps: a short panel about the support site on wide
 * screens, and the form beside it. On a phone only the form shows. The title is the page's one heading.
 */
export function SplitPage({ title, children, aside = SUPPORT }: { title: string; children: ReactNode; aside?: typeof SUPPORT }) {
  return (
    <div className="mx-auto grid w-full max-w-5xl items-start gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-16 lg:py-6">
      <aside aria-label="About support" className="hidden flex-col gap-12 rounded-panel bg-tint p-10 lg:sticky lg:top-24 lg:flex">
        <div>
          <span className="flex size-10 items-center justify-center rounded-control bg-brand">
            <Image src="/brand/mark.webp" alt="" width={24} height={24} className="size-6 brightness-0 invert [html:not(.light)_&]:invert-0" />
          </span>
          <p className="mt-8 text-3xl leading-tight font-semibold tracking-tight text-balance">{aside.heading}</p>
        </div>
        <ul className="space-y-6">
          {aside.points.map(({ icon: Icon, title: name, text }) => (
            <li key={name} className="flex gap-4">
              <Icon aria-hidden className="mt-0.5 size-5 shrink-0 text-brand" />
              <div>
                <p className="font-medium">{name}</p>
                <p className="mt-1 text-sm text-muted-foreground">{text}</p>
              </div>
            </li>
          ))}
        </ul>
      </aside>
      {/* `group`: the contact page hides its introduction once a message is sent. */}
      <section className="group mx-auto w-full max-w-md lg:mx-0 lg:max-w-lg">
        <h1 className="text-3xl leading-tight font-semibold tracking-tight text-balance break-words sm:text-4xl">{title}</h1>
        {children}
      </section>
    </div>
  );
}
