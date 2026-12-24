import { CircleCheck } from "lucide-react";
import { getDb } from "@/db/client";
import { usualReply } from "@/db/reports";
import { canEmail } from "@/lib/mail/send";

/** Shown once, on the ticket just sent: that it arrived, and what happens next. */
export async function SentNotice({ email, isPublic }: { email: string; isPublic: boolean }) {
  const within = await usualReply(getDb());
  return (
    <div role="status" className="mb-6 flex items-start gap-3 rounded-panel bg-tint p-4">
      <CircleCheck aria-hidden className="mt-1 size-5 shrink-0 text-brand" />
      <div className="min-w-0">
        <p className="font-semibold">{isPublic ? "Your question is posted" : "We got your message"}</p>
        <p className="mt-1 break-words">
          {canEmail() ? (
            <>We will email {email} when someone replies{within && `, usually within ${within}`}. The answer will also be on this page, and you can find it again under My tickets.</>
          ) : (
            <>The answer will be on this page{within && `, usually within ${within}`}. You can find it again under My tickets.</>
          )}
        </p>
      </div>
    </div>
  );
}
