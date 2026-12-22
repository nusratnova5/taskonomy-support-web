import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { AccountDropdown } from "@/components/account-dropdown";
import { signOut } from "@/lib/auth/actions";
import { getSessionRole, getSessionUser } from "@/lib/auth/session";
import { buttonClass } from "@/components/ui/button";
import { initials } from "@/lib/tickets/thread";

const style = "block w-full whitespace-nowrap rounded-control px-2.5 py-1.5 text-left transition-colors duration-[120ms] hover:bg-tint";

/** `inline` lists the links flat, for the narrow-screen menu that is already a panel. */
export async function AccountMenu({ inline = false }: { inline?: boolean } = {}) {
  const user = await getSessionUser();
  if (!user) return <Link href="/login" className={style}>Sign in</Link>;
  // The page itself still checks; this only decides whether to show the link.
  const role = await getSessionRole();
  // An admin has no menu here: Account and Sign out live in the team area, so this is just the way back.
  if (role === "admin") {
    return (
      <Link href="/team/inbox" className={`${buttonClass("secondary", inline)} whitespace-nowrap`}>
        <ArrowLeft aria-hidden className="size-4" />
        Back to admin panel
      </Link>
    );
  }
  const name = user.name ?? user.email;
  const links = (
    <>
      <Link href="/tickets" className={style}>My tickets</Link>
      {role && <Link href="/team/inbox" className={`${style} font-medium text-brand`}>Inbox</Link>}
      <Link href="/account" className={style}>Account</Link>
      <form action={signOut}>
        <button type="submit" className={`${style} text-muted-foreground`}>Sign out</button>
      </form>
    </>
  );
  if (inline) return links;
  return (
    <AccountDropdown initials={initials(name)}>
      <div className="mb-1 truncate border-b border-border px-2.5 py-2 text-muted-foreground">{user.email}</div>
      {links}
    </AccountDropdown>
  );
}
