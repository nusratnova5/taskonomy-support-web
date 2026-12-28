import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { AccountDropdown } from "@/components/account-dropdown";
import { NavLink } from "@/components/nav-link";
import { ThemeToggle } from "@/components/theme-toggle";
import { buttonClass } from "@/components/ui/button";
import { menuItem } from "@/components/ui/styles";
import { signOut } from "@/lib/auth/actions";
import { getSessionRole, getSessionUser } from "@/lib/auth/session";
import { initials } from "@/lib/tickets/thread";

/** A plain link: the one button in the header is "Contact us". */
export const SignIn = ({ inline = false }: { inline?: boolean } = {}) =>
  inline ? <Link href="/login" className={buttonClass("secondary", true)}>Sign in</Link> : <NavLink href="/login">Sign in</NavLink>;

/** `inline` lists the links flat, for the narrow-screen menu that is already a panel. */
export async function AccountMenu({ inline = false }: { inline?: boolean } = {}) {
  const user = await getSessionUser();
  if (!user) return <SignIn inline={inline} />;
  // The page itself still checks; this only decides whether to show the link.
  const role = await getSessionRole();
  // The team has no menu here: Account and Sign out live in the team area, so this is just the way back.
  if (role) {
    return (
      <Link href="/team/inbox" className={inline ? `${menuItem} flex items-center gap-2` : `${buttonClass("quiet")} whitespace-nowrap`}>
        <ArrowLeft aria-hidden className="size-4" />
        Back to admin panel
      </Link>
    );
  }
  const name = user.name ?? user.email;
  const links = (
    <>
      <Link href="/tickets" className={menuItem}>My tickets</Link>
      <Link href="/account" className={menuItem}>Account</Link>
      <form action={signOut}>
        <button type="submit" className={`${menuItem} text-muted-foreground`}>Sign out</button>
      </form>
    </>
  );
  if (inline) return links;
  return (
    <AccountDropdown initials={initials(name)}>
      <div className="mb-1 truncate border-b border-border px-3 py-2 text-muted-foreground">{user.email}</div>
      {links}
      <div className="mt-1 flex items-center justify-between border-t border-border px-3 pt-2 pb-1 text-muted-foreground">
        Theme
        <ThemeToggle />
      </div>
    </AccountDropdown>
  );
}
