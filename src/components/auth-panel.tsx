import type { ReactNode } from "react";
import { formPanel, pageTitle } from "@/components/ui/styles";

/** The centred card the account pages share, also used for a link that no longer works. */
export function AuthPanel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className={`${formPanel} max-w-md`}>
      <h1 className={pageTitle}>{title}</h1>
      {children}
    </section>
  );
}
