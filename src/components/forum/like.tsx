"use client";

import { Heart } from "lucide-react";
import Link from "next/link";
import { unstable_rethrow } from "next/navigation";
import { useState, useTransition } from "react";
import { like } from "@/app/forum/actions";
import { iconButton } from "@/components/ui/styles";

type Props = {
  messageId: number;
  likes: number;
  liked: boolean;
  /** Their own reply: the count alone. */
  mine: boolean;
  /** Where a signed-out reader goes to sign in. */
  signIn: string | null;
};

const say = (likes: number) => `${likes} ${likes === 1 ? "like" : "likes"}`;

/** The heart, and the count at the other end of the row. Changes at once, and back again if saving fails. */
export function Like({ messageId, likes, liked, mine, signIn }: Props) {
  const [shown, setShown] = useState({ likes, liked });
  const [error, setError] = useState("");
  const [busy, start] = useTransition();

  function press() {
    // One at a time, so quick presses cannot arrive in the wrong order.
    if (busy) return;
    const before = shown;
    const on = !before.liked;
    setError("");
    setShown({ likes: Math.max(0, before.likes + (on ? 1 : -1)), liked: on });
    start(async () => {
      try {
        const saved = await like(messageId, on);
        if ("error" in saved) {
          setShown(before);
          setError(saved.error);
        } else setShown(saved);
      } catch (problem) {
        unstable_rethrow(problem);
        setShown(before);
        setError("Your like was not saved. Check your connection.");
      }
    });
  }

  const count = shown.likes ? `, ${say(shown.likes)}` : "";
  return (
    <>
      {signIn ? (
        <Link href={signIn} aria-label={`Sign in to like${count}`} data-tip="Sign in to like" data-tip-side="start" className={iconButton}>
          <Heart aria-hidden className="size-4.5" />
        </Link>
      ) : mine ? null : (
        <button type="button" onClick={press} aria-label={`${shown.liked ? "Unlike" : "Like"}${count}`} data-tip={shown.liked ? "Unlike" : "Like"} data-tip-side="start" className={`${iconButton} ${shown.liked ? "text-brand" : ""}`}>
          <Heart aria-hidden className={`size-4.5 ${shown.liked ? "fill-current" : ""}`} />
        </button>
      )}
      {shown.likes > 0 && <span className="order-1 ml-auto text-sm text-muted-foreground">{say(shown.likes)}</span>}
      {error && <span role="alert" className="order-2 basis-full text-sm text-danger">{error}</span>}
    </>
  );
}
