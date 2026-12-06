import { Link } from "@tanstack/react-router";
import {
  ShieldCheck,
  LayoutDashboard,
  Radar,
  Fish,
  Activity,
  FileText,
  Settings as SettingsIcon,
  Swords,
  Bot,
  PanelLeftClose,
  PanelLeftOpen,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { Role } from "@/lib/role";

interface NavItem {
  label: string;
  to?: string;
  icon: React.ElementType;
  soon?: boolean;
}

const primary: NavItem[] = [{ label: "Overview", to: "/overview", icon: LayoutDashboard }];

const blueTeam: NavItem[] = [
  { label: "Threat Monitor", to: "/blue-team/threats", icon: Radar },
  { label: "Phishing Detection", to: "/blue-team/phishing", icon: Fish },
  { label: "Traffic Analysis", to: "/blue-team/traffic", icon: Activity },
];

const redTeam: NavItem[] = [{ label: "Authorized Lab", to: "/red-team", icon: Swords }];
const jarvis: NavItem[] = [{ label: "AI Assistant", to: "/assistant", icon: Bot }];

const bottom: NavItem[] = [
  { label: "Reports", to: "/reports", icon: FileText },
  { label: "Settings", to: "/settings", icon: SettingsIcon },
];

function NavLink({ item, collapsed }: { item: NavItem; collapsed: boolean }) {
  const Icon = item.icon;
  const base =
    "group flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring";

  if (!item.to || item.soon) {
    return (
      <div
        className={cn(base, "cursor-not-allowed text-muted-foreground/60")}
        title={collapsed ? item.label : undefined}
        aria-disabled
      >
        <Icon className="size-4 shrink-0" aria-hidden />
        {!collapsed && (
          <span className="flex-1 truncate">
            {item.label}
          </span>
        )}
      </div>
    );
  }

  return (
    <Link
      to={item.to}
      title={collapsed ? item.label : undefined}
      className={cn(base, "text-muted-foreground hover:bg-surface-2/70 hover:text-foreground")}
      activeProps={{
        className: cn(
          base,
          "bg-primary/12 text-foreground border border-primary/30 shadow-[inset_2px_0_0_0_var(--primary)]",
        ),
      }}
      activeOptions={{ exact: false }}
    >
      <Icon className="size-4 shrink-0" aria-hidden />
      {!collapsed && <span className="truncate">{item.label}</span>}
    </Link>
  );
}

function Group({
  title,
  items,
  collapsed,
}: {
  title?: string;
  items: NavItem[];
  collapsed: boolean;
}) {
  return (
    <div className="space-y-1">
      {title && !collapsed && <p className="label-eyebrow px-3 pb-1 pt-4">{title}</p>}
      {title && collapsed && <div className="my-3 border-t border-border/60" />}
      {items.map((item) => (
        <NavLink key={item.label + (item.to ?? "")} item={item} collapsed={collapsed} />
      ))}
    </div>
  );
}

export function AppSidebar({
  collapsed,
  onToggle,
  role,
}: {
  collapsed: boolean;
  onToggle: () => void;
  role: Role;
}) {
  return (
    <aside
      className={cn(
        "glass sticky top-0 flex h-screen shrink-0 flex-col transition-[width] duration-300",
        collapsed ? "w-[74px]" : "w-64",
      )}
    >
      <div className="flex items-center gap-3 px-4 py-5">
        <div className="grid size-9 shrink-0 place-items-center rounded-lg bg-primary/15 text-primary ring-1 ring-primary/30">
          <ShieldCheck className="size-5" aria-hidden />
        </div>
        {!collapsed && (
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold tracking-tight">SENTINEL AI</p>
            <p className="truncate text-xs text-muted-foreground">Cyber Defense Platform</p>
          </div>
        )}
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 pb-4" aria-label="Main navigation">
        {role === "cyber" ? (
          <>
            <Group items={primary} collapsed={collapsed} />
            <Group title="Blue Team" items={blueTeam} collapsed={collapsed} />
            <Group title="Red Team" items={redTeam} collapsed={collapsed} />
            <Group title="Assistant" items={jarvis} collapsed={collapsed} />
            <div className="my-3 border-t border-border/60" />
            <Group items={bottom} collapsed={collapsed} />
          </>
        ) : (
          <Group items={primary} collapsed={collapsed} />
        )}
      </nav>

      <div className="px-3 pb-4">
        <button
          type="button"
          onClick={onToggle}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-surface-2/70 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
        >
          {collapsed ? (
            <PanelLeftOpen className="size-4" aria-hidden />
          ) : (
            <PanelLeftClose className="size-4" aria-hidden />
          )}
          {!collapsed && <span>Collapse</span>}
        </button>
      </div>
    </aside>
  );
}
