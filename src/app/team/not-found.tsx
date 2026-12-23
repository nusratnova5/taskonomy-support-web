import Link from "next/link";
import { AdminPage } from "@/components/ui/admin-page";
import { buttonClass } from "@/components/ui/button";

/** Inside the team area, with the menu still there. It does not say which of the two it is. */
export default function TeamNotFound() {
  return (
    <AdminPage title="You can't open this page" description="It does not exist, or an admin has not opened it to you. Ask an admin if you need it.">
      <Link href="/team/inbox" className={buttonClass()}>Go to the inbox</Link>
    </AdminPage>
  );
}
