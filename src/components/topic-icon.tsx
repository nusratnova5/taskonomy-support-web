import {
  Bell, BookOpen, Briefcase, Building2, ChartColumn, Clock, KanbanSquare, MessagesSquare, Rocket,
  Settings, ShieldCheck, Users, Wallet, type LucideIcon,
} from "lucide-react";

const ICONS: Record<string, LucideIcon> = {
  "getting-started": Rocket,
  "account-and-security": ShieldCheck,
  workspace: Building2,
  "projects-and-tasks": KanbanSquare,
  "time-and-attendance": Clock,
  people: Users,
  "crm-and-meetings": Briefcase,
  "messages-and-docs": MessagesSquare,
  finance: Wallet,
  "reports-and-notices": ChartColumn,
  "settings-and-plans": Settings,
  "apps-and-notifications": Bell,
};

/** The bare icon, for a menu. */
export function TopicGlyph({ slug, className }: { slug: string; className?: string }) {
  const Icon = ICONS[slug] ?? BookOpen;
  return <Icon aria-hidden className={className} />;
}

export function TopicIcon({ slug }: { slug: string }) {
  const Icon = ICONS[slug] ?? BookOpen;
  return (
    <span className="flex size-9 shrink-0 items-center justify-center rounded-field bg-tint text-brand">
      <Icon aria-hidden className="size-[1.125rem]" />
    </span>
  );
}
