import { UserRound } from "lucide-react";
import Link from "next/link";
import { signOut } from "@/lib/auth/actions";
import { getSessionUser } from "@/lib/auth/session";

const style = "whitespace-nowrap rounded-control px-2.5 py-1.5 transition-colors duration-[120ms] hover:bg-tint";

export async function AccountMenu() {
  const user = await getSessionUser();
  if (!user) return <Link href="/login" className={style}>Sign in</Link>;
  return (
    <>
      <Link href="/tickets" className={`${style} max-w-48 truncate lg:max-w-32`}>{user.name ?? user.email}</Link>
      {/* An icon where the header is one line, so it does not wrap. */}
      <Link href="/account" className={style} title="Account">
        <UserRound aria-hidden className="hidden size-4 lg:block" />
        <span className="lg:sr-only">Account</span>
      </Link>
      <form action={signOut}>
        <button type="submit" className={`${style} text-muted-foreground`}>Sign out</button>
      </form>
    </>
  );
}
