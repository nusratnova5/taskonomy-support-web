import { formPanel, pageTitle } from "@/components/ui/styles";
import type { ReactNode } from "react";

/** The centred card the account pages share. */
export function AuthPanel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className={`${formPanel} max-w-md`}>
      <h1 className={pageTitle}>{title}</h1>
      {children}
    </section>
  );
}
