"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Bell,
  Bus,
  CalendarDays,
  CalendarPlus,
  ExternalLink,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Moon,
  PanelLeft,
  PlusCircle,
  Search,
  ShieldAlert,
  Sun,
  Tags,
  Ticket,
  UserCog,
  Users,
  X,
} from "lucide-react";
import { logoutAction } from "@/actions/auth";
import { useTheme } from "@/components/layout/theme-provider";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export type AdminSectionKey =
  | "overview"
  | "book"
  | "on-demand"
  | "schedule"
  | "bookings"
  | "fleet"
  | "brokers"
  | "users"
  | "decommission"
  | "pricing"
  | "notifications";

interface AdminShellProps {
  adminName: string;
  adminEmail: string;
  isPreview?: boolean;
  previewSection?: AdminSectionKey;
  children: React.ReactNode;
}

const NAV_GROUPS: Array<{
  label: string;
  items: Array<{
    key: AdminSectionKey;
    href: string;
    label: string;
    icon: typeof LayoutDashboard;
  }>;
}> = [
  {
    label: "Operations",
    items: [
      { key: "overview", href: "/admin", label: "Overview", icon: LayoutDashboard },
      {
        key: "book",
        href: "/admin/book",
        label: "Book & Hold Seats",
        icon: PlusCircle,
      },
      {
        key: "on-demand",
        href: "/admin/on-demand",
        label: "On-Demand / Extra Bus",
        icon: CalendarPlus,
      },
      {
        key: "schedule",
        href: "/admin/schedule",
        label: "Date Schedule",
        icon: CalendarDays,
      },
      {
        key: "bookings",
        href: "/admin/bookings",
        label: "Bookings & Manifests",
        icon: Ticket,
      },
      { key: "fleet", href: "/admin/fleet", label: "Fleet & Routes", icon: Bus },
    ],
  },
  {
    label: "Partners & Users",
    items: [
      { key: "brokers", href: "/admin/brokers", label: "Brokers & KYC", icon: Users },
      {
        key: "users",
        href: "/admin/users",
        label: "Staff & Customers",
        icon: UserCog,
      },
    ],
  },
  {
    label: "Controls",
    items: [
      {
        key: "decommission",
        href: "/admin/decommission",
        label: "Decommission & Refunds",
        icon: ShieldAlert,
      },
      { key: "pricing", href: "/admin/pricing", label: "Dynamic Pricing", icon: Tags },
      {
        key: "notifications",
        href: "/admin/notifications",
        label: "Alerts & Notices",
        icon: Megaphone,
      },
    ],
  },
];

function getInitials(name: string): string {
  const parts = name
    .replace(/\(.*\)/g, "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return "AD";
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
  return `${parts[0]![0] ?? ""}${parts[parts.length - 1]![0] ?? ""}`.toUpperCase();
}

export function AdminShell({
  adminName,
  adminEmail,
  isPreview = false,
  previewSection = "overview",
  children,
}: AdminShellProps) {
  const pathname = usePathname();
  const { theme, toggleTheme } = useTheme();
  const [collapsed, setCollapsed] = React.useState(false);
  const [mobileOpen, setMobileOpen] = React.useState(false);

  const firstName = adminName.split(" ")[0] || "Admin";
  const initials = getInitials(adminName);

  function resolveHref(item: { key: AdminSectionKey; href: string }): string {
    if (!isPreview) return item.href;
    return item.key === "overview"
      ? "/dev/admin-preview"
      : `/dev/admin-preview?section=${item.key}`;
  }

  function isItemActive(item: { key: AdminSectionKey; href: string }): boolean {
    if (isPreview) return previewSection === item.key;
    return pathname === item.href;
  }

  const activeLabel = React.useMemo(() => {
    for (const group of NAV_GROUPS) {
      for (const item of group.items) {
        if (isPreview ? previewSection === item.key : pathname === item.href) {
          return item.label;
        }
      }
    }
    return "Overview";
  }, [pathname, isPreview, previewSection]);

  const showGreeting = isPreview
    ? previewSection === "overview"
    : pathname === "/admin";

  function handleToggleSidebar() {
    if (window.innerWidth < 1024) {
      setMobileOpen((prev) => !prev);
    } else {
      setCollapsed((prev) => !prev);
    }
  }

  return (
    <div className="admin-theme flex min-h-screen w-full bg-background text-foreground">
      {/* Desktop collapsible sidebar */}
      <aside
        aria-label="Admin sidebar"
        className={cn(
          "hidden shrink-0 flex-col border-r border-border bg-surface transition-[width] duration-200 lg:flex",
          collapsed ? "w-[72px]" : "w-64",
        )}
      >
        <div className="flex h-16 items-center gap-3 border-b border-border px-4">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-sm bg-primary text-xs font-semibold text-primary-foreground">
            AT
          </div>
          {!collapsed ? (
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-foreground">
                Ajinkya Ops
              </p>
              <p className="truncate text-xs text-muted-foreground">
                Operations Console
              </p>
            </div>
          ) : null}
        </div>

        <nav
          aria-label="Admin console"
          className="flex-1 space-y-5 overflow-y-auto px-3 py-4"
        >
          {NAV_GROUPS.map((group) => (
            <div key={group.label} className="space-y-1">
              {!collapsed ? (
                <p className="px-2.5 pb-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  {group.label}
                </p>
              ) : null}
              {group.items.map((item) => {
                const active = isItemActive(item);
                const Icon = item.icon;
                return (
                  <Link
                    key={item.key}
                    href={resolveHref(item)}
                    aria-current={active ? "page" : undefined}
                    title={collapsed ? item.label : undefined}
                    className={cn(
                      "flex min-h-[42px] items-center gap-3 rounded-sm px-2.5 text-sm font-medium no-underline transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      collapsed && "justify-center px-0",
                      active
                        ? "bg-primary text-primary-foreground"
                        : "text-text-secondary hover:bg-surface-raised hover:text-foreground",
                    )}
                  >
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    {!collapsed ? (
                      <span className="truncate">{item.label}</span>
                    ) : null}
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="border-t border-border p-3">
          {!collapsed ? (
            <div className="mb-3 flex items-center gap-2.5 rounded-sm bg-surface-raised p-2">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-border bg-surface text-xs font-semibold text-foreground">
                {initials}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-semibold text-foreground">
                  {adminName}
                </p>
                <p className="truncate text-[11px] text-muted-foreground">
                  {adminEmail}
                </p>
              </div>
            </div>
          ) : null}

          {isPreview ? (
            <Link
              href="/dev/ui-check"
              className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-sm border border-border bg-surface text-xs font-medium text-foreground no-underline hover:bg-surface-raised"
            >
              <ExternalLink className="h-4 w-4 shrink-0" aria-hidden="true" />
              {!collapsed ? <span>Back to UI Check</span> : null}
            </Link>
          ) : (
            <form action={logoutAction}>
              <Button
                type="submit"
                variant="secondary"
                size={collapsed ? "icon" : "default"}
                className={cn("w-full", collapsed && "mx-auto")}
                title={collapsed ? "Sign out" : undefined}
                aria-label="Sign out"
              >
                <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
                {!collapsed ? <span>Sign out</span> : null}
              </Button>
            </form>
          )}
        </div>
      </aside>

      {/* Mobile slide-over navigation */}
      {mobileOpen ? (
        <div
          className="fixed inset-0 z-50 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Admin navigation"
        >
          <div
            onClick={() => setMobileOpen(false)}
            className="fixed inset-0 bg-black/50"
          />
          <aside className="relative z-10 flex h-full w-72 flex-col border-r border-border bg-surface">
            <div className="flex h-16 items-center justify-between border-b border-border px-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-sm bg-primary text-xs font-semibold text-primary-foreground">
                  AT
                </div>
                <span className="text-sm font-semibold text-foreground">
                  Ajinkya Ops
                </span>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => setMobileOpen(false)}
                aria-label="Close navigation"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </Button>
            </div>
            <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
              {NAV_GROUPS.map((group) => (
                <div key={group.label} className="space-y-1">
                  <p className="px-2.5 pb-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    {group.label}
                  </p>
                  {group.items.map((item) => {
                    const active = isItemActive(item);
                    const Icon = item.icon;
                    return (
                      <Link
                        key={item.key}
                        href={resolveHref(item)}
                        onClick={() => setMobileOpen(false)}
                        aria-current={active ? "page" : undefined}
                        className={cn(
                          "flex min-h-[42px] items-center gap-3 rounded-sm px-2.5 text-sm font-medium no-underline transition-colors",
                          active
                            ? "bg-primary text-primary-foreground"
                            : "text-text-secondary hover:bg-surface-raised hover:text-foreground",
                        )}
                      >
                        <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>{item.label}</span>
                      </Link>
                    );
                  })}
                </div>
              ))}
            </nav>
          </aside>
        </div>
      ) : null}

      {/* Main inset */}
      <div className="flex min-w-0 flex-1 flex-col bg-background">
        <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-border bg-surface px-4 sm:px-6">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={handleToggleSidebar}
            aria-label="Toggle navigation"
          >
            <PanelLeft className="h-5 w-5" aria-hidden="true" />
          </Button>

          <div className="min-w-0 flex-1">
            <h1 className="truncate text-base font-semibold tracking-tight text-foreground sm:text-lg">
              {showGreeting ? `Welcome back, ${firstName}` : activeLabel}
            </h1>
          </div>

          <div className="flex items-center gap-1">
            {isPreview ? (
              <span className="mr-1 hidden rounded-sm border border-border bg-surface-raised px-2.5 py-1 text-xs font-medium text-text-secondary sm:inline-flex">
                UI Preview
              </span>
            ) : null}
            <Link
              href={
                isPreview
                  ? "/dev/admin-preview?section=bookings"
                  : "/admin/bookings"
              }
              aria-label="Search bookings"
              title="Bookings & Manifests"
              className="inline-flex h-10 w-10 items-center justify-center rounded-sm text-text-secondary no-underline hover:bg-surface-raised hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <Search className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              href={
                isPreview
                  ? "/dev/admin-preview?section=notifications"
                  : "/admin/notifications"
              }
              aria-label="Notifications and alerts"
              title="Alerts & Notices"
              className="inline-flex h-10 w-10 items-center justify-center rounded-sm text-text-secondary no-underline hover:bg-surface-raised hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <Bell className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={toggleTheme}
              aria-label={
                theme === "dark" ? "Switch to light mode" : "Switch to dark mode"
              }
              title={
                theme === "dark" ? "Switch to light mode" : "Switch to dark mode"
              }
            >
              {theme === "dark" ? (
                <Sun className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Moon className="h-4 w-4" aria-hidden="true" />
              )}
            </Button>
            <div
              title={`${adminName} (${adminEmail})`}
              className="ml-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-border bg-surface-raised text-xs font-semibold text-foreground"
            >
              {initials}
            </div>
          </div>
        </header>

        <div className="flex-1 p-4 sm:p-6">{children}</div>
      </div>
    </div>
  );
}
