import Link from "next/link";
import type { ReactNode } from "react";
import { buttonClass } from "@/components/ui/button";
import { chip, sectionGap, sectionTitle } from "@/components/ui/styles";
import type { Thread, ThreadSort } from "@/db/thread";
import { repliesLabel, threadTitle } from "@/lib/forum/group";
import type { Params } from "@/lib/params";
import { Post, PostBody, type PostContext } from "./post";
import { Replies } from "./replies";
import { Reply } from "./reply";

/** Oldest first unless asked, so a thread reads down to the last message and the reply button under it. */
const SORTS: { sort: ThreadSort; label: string }[] = [
  { sort: "earliest", label: "Oldest first" },
  { sort: "latest", label: "Newest first" },
];

type Props = Pick<PostContext, "forum" | "reply"> & {
  thread: Thread;
  sort: ThreadSort;
  /** This page's own address, without anything after "?". */
  path: string;
  /** The reply the reader came for: its group starts open. */
  openReply: number | null;
  /** Solved or closed, so nobody is waiting for an answer. */
  finished: boolean;
  fileSuffix?: string;
  /** Said above the reply button, such as why there is none. */
  notice?: ReactNode;
  /** What else the reader can do here, beside the reply button. */
  actions?: ReactNode;
};

/** What the address asks for. Anything else shows the page as usual. */
export function threadParams(params: Params): { sort: ThreadSort; openReply: number | null } {
  const reply = typeof params.reply === "string" && /^[1-9]\d{0,9}$/.test(params.reply) ? Number(params.reply) : null;
  return { sort: params.sort === "latest" ? "latest" : "earliest", openReply: reply };
}

/** The question and the answers below it, for the forum, a private ticket and a private link. */
export function ThreadView({ thread, sort, path, openReply, forum, reply, finished, fileSuffix = "", notice, actions }: Props) {
  const linkTo = (id: number) => `${path}?reply=${id}#reply-${id}`;
  const context: PostContext = { now: new Date(), forum, reply, fileSuffix, linkTo };
  const { question, answers, count } = thread;
  // Nothing to answer yet: whoever asked can only add to the question, so the button does not call for it. A visitor's own link has no account behind it.
  const adding = count === 0 && (question.mine || !forum);
  const signIn = !reply && forum && !forum.closed ? forum.signIn : null;
  return (
    <>
      <div className="mt-6">
        <PostBody body={question.body} files={question.files} fileCount={question.fileCount} context={context} />
      </div>
      <section aria-labelledby="replies" className={sectionGap}>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
          <h2 id="replies" className={sectionTitle}>{threadTitle(count, finished)}</h2>
          {answers.length > 1 && (
            <nav aria-label="Sort replies" className="flex gap-2">
              {SORTS.map((option) => (
                <Link key={option.sort} href={option.sort === "earliest" ? path : `${path}?sort=${option.sort}`} scroll={false} aria-current={option.sort === sort ? "true" : undefined} className={chip(option.sort === sort)}>
                  {option.label}
                </Link>
              ))}
            </nav>
          )}
        </div>
        <ol className="mt-4 space-y-4 empty:hidden">
          {answers.map(({ answer, replies }) => {
            const holdsOpen = openReply !== null && replies.some((nested) => nested.id === openReply);
            return (
              <li key={answer.id} id={`reply-${answer.id}`} className="scroll-mt-6 rounded-panel border border-border bg-surface p-4 target:border-brand sm:p-6">
                <Post post={answer} context={context} />
                <Replies key={String(holdsOpen)} count={replies.length} label={repliesLabel(replies)} startOpen={holdsOpen}>
                  <ol className="mt-3 space-y-6 border-l-2 border-border pl-4 sm:ml-4 sm:pl-6">
                    {replies.map((nested) => (
                      <li key={nested.id} id={`reply-${nested.id}`} className="scroll-mt-6 rounded-field target:outline-2 target:outline-offset-8 target:outline-brand">
                        <Post post={nested} context={context} />
                      </li>
                    ))}
                  </ol>
                </Replies>
              </li>
            );
          })}
        </ol>
        {notice && <div className="mt-6 text-sm text-muted-foreground">{notice}</div>}
        {/* An open form takes the line under the buttons. */}
        <div className="mt-6 flex flex-wrap items-center gap-2 empty:hidden">
          {reply && <Reply {...reply} adding={adding} />}
          {signIn && <Link href={signIn} className={buttonClass()}>Sign in to reply</Link>}
          {actions}
        </div>
      </section>
    </>
  );
}
