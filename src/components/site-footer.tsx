const columns = [
  {
    title: "Help",
    links: [
      { label: "Guides", href: "/" },
      { label: "FAQ", href: "/faq" },
      { label: "Status", href: "/status" },
      { label: "What's new", href: "/changelog" },
      { label: "Contact us", href: "/contact" },
    ],
  },
  {
    title: "Taskonomy",
    links: [
      { label: "taskonomy.app", href: "https://taskonomy.app/" },
      { label: "Open Taskonomy", href: "https://dash.taskonomy.app/" },
    ],
  },
  {
    title: "Legal",
    links: [
      { label: "Privacy", href: "https://taskonomy.app/privacy" },
      { label: "Terms", href: "https://taskonomy.app/terms" },
      { label: "Refunds", href: "https://taskonomy.app/refund" },
    ],
  },
];

export function SiteFooter() {
  return (
    <footer className="mt-16 border-t border-border text-sm text-muted-foreground">
      <div className="mx-auto grid max-w-6xl grid-cols-2 gap-8 px-4 py-10 sm:grid-cols-3">
        {columns.map((column) => (
          <nav key={column.title} aria-label={column.title}>
            <p className="font-semibold text-foreground">{column.title}</p>
            <ul className="mt-3 space-y-2">
              {column.links.map((link) => (
                <li key={link.href}>
                  <a href={link.href} className="hover:text-brand">{link.label}</a>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <p className="mx-auto max-w-6xl px-4 pb-8">Taskonomy, a product of Brain Gig LLC</p>
    </footer>
  );
}
