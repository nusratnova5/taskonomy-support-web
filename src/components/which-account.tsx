import Link from "next/link";
import { formLead, link } from "@/components/ui/styles";

/** People arrive with a login for the app, which does not work here. */
export function WhichAccount() {
  return (
    <>
      <p className={formLead}>This account is only for getting help. It is separate from your Taskonomy login.</p>
      <p className="mt-1 text-sm text-muted-foreground">
        Want to use Taskonomy itself? <Link href="https://dash.taskonomy.app/" className={link}>Open the app</Link>.
      </p>
    </>
  );
}
