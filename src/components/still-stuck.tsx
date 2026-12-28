import Link from "next/link";
import { ContactUs } from "@/components/contact-us";
import { link, sectionGap, sectionTitle } from "@/components/ui/styles";

/** The way to a person, at the end of every page people read to find an answer. */
export function StillStuck() {
  return (
    <section aria-labelledby="stuck" className={`${sectionGap} flex flex-col gap-6 rounded-panel bg-tint p-6 sm:flex-row sm:items-center sm:justify-between sm:px-8`}>
      <div>
        <h2 id="stuck" className={sectionTitle}>Still stuck?</h2>
        <p className="mt-1 text-muted-foreground">
          Write to our team and a person will help you. You can also <Link href="/community" className={link}>see what other customers asked</Link>.
        </p>
      </div>
      <ContactUs />
    </section>
  );
}
