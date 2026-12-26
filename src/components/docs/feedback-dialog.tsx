"use client";

import { ThumbsUp, X } from "lucide-react";
import { useRef } from "react";
import { Rating } from "@/app/docs/[topic]/[guide]/rating";

/** "Give feedback" beside the page: opens the same rating as the end of the guide, in a window over it. */
export function FeedbackDialog({ articleId }: { articleId: number }) {
  const dialog = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button
        type="button"
        onClick={() => dialog.current?.showModal()}
        className="flex min-h-8 w-full items-center gap-2 text-left text-muted-foreground transition-colors duration-[120ms] hover:text-foreground"
      >
        <ThumbsUp aria-hidden className="size-4" /> Give feedback
      </button>
      <dialog
        ref={dialog}
        aria-labelledby="feedback-title"
        // A click on the dim area outside the window closes it.
        onClick={(event) => event.target === event.currentTarget && event.currentTarget.close()}
        className="panel overscroll-contain m-auto w-[min(28rem,calc(100vw-2rem))] rounded-panel border border-border bg-surface p-6 text-foreground shadow-float backdrop:bg-black/50"
      >
        <div className="mb-4 flex items-start justify-between gap-4">
          <h2 id="feedback-title" className="text-heading font-semibold">Give feedback</h2>
          <button type="button" aria-label="Close" onClick={() => dialog.current?.close()} className="-m-2 rounded-control p-2 text-muted-foreground hover:bg-tint hover:text-foreground">
            <X aria-hidden className="size-5" />
          </button>
        </div>
        <Rating articleId={articleId} popup />
      </dialog>
    </>
  );
}
