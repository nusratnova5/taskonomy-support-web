const links = [
  { label: "Privacy", href: "https://taskonomy.app/privacy" },
  { label: "Terms", href: "https://taskonomy.app/terms" },
  { label: "Refunds", href: "https://taskonomy.app/refund" },
];

export function SiteFooter() {
  return (
    <footer className="border-t border-border text-sm text-muted-foreground">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-6">
        <p>Taskonomy, a product of Brain Gig LLC</p>
        <ul className="flex gap-4">
          {links.map((link) => (
            <li key={link.href}>
              <a href={link.href}>{link.label}</a>
            </li>
          ))}
        </ul>
      </div>
    </footer>
  );
}
