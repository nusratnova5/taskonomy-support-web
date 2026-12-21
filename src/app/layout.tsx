import type { Metadata } from "next";
import { Figtree } from "next/font/google";
import { ThemeProvider } from "next-themes";
import { ViewTransition } from "react";
import { HideOnTeam, Main } from "@/components/site-chrome";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import "./globals.css";

const figtree = Figtree({ variable: "--font-figtree", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "Taskonomy Support", template: "%s | Taskonomy Support" },
  description: "Guides, answers and help from the Taskonomy team.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${figtree.variable} h-full antialiased`} suppressHydrationWarning>
      <body className="flex min-h-full flex-col font-sans">
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
          <a href="#main" className="sr-only focus:not-sr-only focus:p-3">
            Skip to content
          </a>
          <HideOnTeam>
            <SiteHeader />
          </HideOnTeam>
          <Main>
            {/* A short crossfade between pages; header and footer stay still. */}
            <ViewTransition default="page">{children}</ViewTransition>
          </Main>
          <HideOnTeam>
            <SiteFooter />
          </HideOnTeam>
        </ThemeProvider>
      </body>
    </html>
  );
}
