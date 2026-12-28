import type { Metadata, Viewport } from "next";
import { Figtree } from "next/font/google";
import { ThemeProvider } from "next-themes";
import { HideOnTeam, Main } from "@/components/site-chrome";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { siteUrl } from "@/lib/site";
import "./globals.css";

const figtree = Figtree({ variable: "--font-figtree", subsets: ["latin"] });

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  // Each page names itself as the canonical address, so shared and indexed links agree.
  alternates: { canonical: "./" },
  openGraph: { siteName: "Taskonomy Support", type: "website" },
  title: { default: "Taskonomy Support", template: "%s | Taskonomy Support" },
  description: "Guides, answers and help from the Taskonomy team.",
};

// The browser's address bar takes the page colour. Written out because the tokens do not reach the document head.
export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f9fbf9" },
    { media: "(prefers-color-scheme: dark)", color: "#0b0e0c" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${figtree.variable} h-full antialiased`} suppressHydrationWarning>
      {/* Browser extensions add attributes here before React loads, such as cz-shortcut-listen. */}
      <body className="flex min-h-full flex-col font-sans" suppressHydrationWarning>
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
          <a href="#main" className="sr-only focus:not-sr-only focus:p-3">
            Skip to content
          </a>
          <HideOnTeam>
            <SiteHeader />
          </HideOnTeam>
          <Main>{children}</Main>
          <HideOnTeam>
            <SiteFooter />
          </HideOnTeam>
        </ThemeProvider>
      </body>
    </html>
  );
}
