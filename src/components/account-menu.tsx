import Link from "next/link";
import { signOut } from "@/lib/auth/actions";
import { getSessionUser } from "@/lib/auth/session";

export async function AccountMenu() {
  const user = await getSessionUser();
  if (!user) return <Link href="/login">Sign in</Link>;
  return (
    <>
      <Link href="/tickets">{user.name ?? user.email}</Link>
      <form action={signOut}>
        <button type="submit" className="underline">
          Sign out
        </button>
      </form>
    </>
  );
}
