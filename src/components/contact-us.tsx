import Link from "next/link";
import { buttonClass } from "@/components/ui/button";
import { HELP } from "@/lib/site";

/** The one button for reaching the team. The page behind it knows whether someone is signed in. */
export const ContactUs = ({ full = false }: { full?: boolean }) => (
  <Link href={HELP} className={`${buttonClass("primary", full)} shrink-0 whitespace-nowrap`}>Contact us</Link>
);
