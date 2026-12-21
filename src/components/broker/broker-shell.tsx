"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Building2,
  CalendarPlus,
  Check,
  Copy,
  ExternalLink,
  LayoutDashboard,
  LogOut,
  Menu,
  Tags,
  Ticket,
  Wallet,
  X,
} from "lucide-react";
import { logoutAction } from "@/actions/auth";
import { cn } from "@/lib/utils";

interface BrokerShellProps {
  agencyName: string;
  referralCode: string;
  razorpayAccountId: string | null;
  isPreview?: boolean;
  previewTab?: "dashboard" | "book";
  children: React.ReactNode;
}

const NAV_ITEMS = [
  { href: "/broker", label: "Dashboard", icon: LayoutDashboard },
  { href: "/broker/book", label: "Book Seats", icon: CalendarPlus },
  { href: "/broker/bookings", label: "Bookings", icon: Ticket },
  { href: "/broker/ledger", label: "Settlement Ledger", icon: Wallet },
  { href: "/broker/rates", label: "Tariff Sheet", icon: Tags },
  { href: "/broker/profile", label: "Agency Profile", icon: Building2 },
] as const;

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "AG";
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
  return `${parts[0]![0] ?? ""}${parts[parts.length - 1]![0] ?? ""}`.toUpperCase();
}

export function BrokerShell({
  agencyName,
  referralCode,
  razorpayAccountId,
  isPreview = false,
  previewTab = "dashboard",
  children,
}: BrokerShellProps) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [copied, setCopied] = React.useState(false);

  const initials = getInitials(agencyName);
  const activeItem = isPreview
    ? previewTab === "book"
      ? NAV_ITEMS[1]
      : NAV_ITEMS[0]
    : (NAV_ITEMS.find((item) => item.href === pathname) ?? NAV_ITEMS[0]);

  function resolveHref(href: string): string {
    if (!isPreview) return href;
    if (href === "/broker/book") return "/dev/broker-preview?tab=book";
    return "/dev/broker-preview?tab=dashboard";
  }

  function isActiveItem(href: string): boolean {
    if (isPreview) {
      return previewTab === "book"
        ? href === "/broker/book"
        : href === "/broker";
    }
    return pathname === href;
  }

  function handleCopyCode() {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      void navigator.clipboard.writeText(referralCode);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    }
  }

  const sidebarContent = (
    <div className="flex h-full flex-col bg-white text-zinc-950">
      {/* Brand Header */}
      <div className="flex h-16 items-center justify-between border-b border-zinc-200 px-4">
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#9A0606] text-xs font-bold text-white shadow-xs">
            AT
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-bold text-zinc-950">
              Partner Desk
            </p>
            <p className="truncate text-[11px] font-medium text-zinc-500">
              {agencyName}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          aria-label="Close partner menu"
          className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-zinc-500 hover:bg-zinc-100 lg:hidden"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {/* Partner Code + Route Status Card */}
      <div className="border-b border-zinc-200 p-3.5">
        <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                5-Char Broker Code
              </p>
              <p className="mt-0.5 font-mono text-base font-extrabold tracking-wider text-[#9A0606] tabular-nums">
                {referralCode}
              </p>
            </div>
            <button
              type="button"
              onClick={handleCopyCode}
              aria-label="Copy broker code"
              className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg border border-zinc-300 bg-white px-2.5 text-xs font-semibold text-zinc-800 transition-colors hover:border-[#9A0606] hover:text-[#9A0606]"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                  <span className="text-emerald-700">Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Copy</span>
                </>
              )}
            </button>
          </div>

          <Link
            href="/broker/profile"
            onClick={() => setMobileOpen(false)}
            className="mt-2.5 flex items-center justify-between gap-2 rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-[11px] no-underline transition-colors hover:border-zinc-400"
          >
            <span className="font-semibold text-zinc-600">Razorpay Route</span>
            <span
              className={cn(
                "inline-flex items-center gap-1 font-bold",
                razorpayAccountId ? "text-emerald-700" : "text-amber-700",
              )}
            >
              <span
                className={cn(
                  "h-1.5 w-1.5 rounded-full",
                  razorpayAccountId ? "bg-emerald-600" : "bg-amber-500",
                )}
              />
              {razorpayAccountId ? "₹500 Instant" : "Setup Pending"}
            </span>
          </Link>
        </div>
      </div>

      {/* Navigation */}
      <nav
        aria-label="Broker portal"
        className="flex-1 space-y-1 overflow-y-auto px-3 py-4"
      >
        <p className="px-2.5 pb-1 text-[10px] font-bold uppercase tracking-wider text-zinc-400">
          Workspace
        </p>
        {NAV_ITEMS.map((item) => {
          const active = isActiveItem(item.href);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={resolveHref(item.href)}
              onClick={() => setMobileOpen(false)}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex min-h-[42px] items-center gap-3 rounded-lg px-3 text-sm font-semibold no-underline transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A0606]",
                active
                  ? "bg-[#9A0606] text-white shadow-xs"
                  : "text-zinc-700 hover:bg-zinc-100 hover:text-zinc-950",
              )}
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="truncate">{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* Footer Actions */}
      <div className="space-y-2 border-t border-zinc-200 p-3">
        <Link
          href="/"
          className="flex min-h-[38px] w-full items-center justify-center gap-2 rounded-lg border border-zinc-200 bg-zinc-50 px-3 text-xs font-semibold text-zinc-700 no-underline transition-colors hover:bg-zinc-100 hover:text-zinc-950"
        >
          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Customer Website</span>
        </Link>

        <form action={logoutAction}>
          <button
            type="submit"
            className="flex min-h-[40px] w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-zinc-200 bg-white px-3 text-xs font-bold text-zinc-800 transition-colors hover:border-red-300 hover:bg-red-50 hover:text-red-700"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Sign out</span>
          </button>
        </form>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen w-full bg-[#F5F5F7] text-zinc-950">
      {/* Desktop Sidebar */}
      <aside
        aria-label="Partner sidebar"
        className="hidden w-64 shrink-0 border-r border-zinc-200 bg-white lg:block"
      >
        <div className="sticky top-0 h-screen">{sidebarContent}</div>
      </aside>

      {/* Mobile Slide-Over Drawer */}
      {mobileOpen ? (
        <div
          className="fixed inset-0 z-50 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Partner navigation"
        >
          <div
            onClick={() => setMobileOpen(false)}
            className="fixed inset-0 bg-black/50"
          />
          <aside className="relative z-10 h-full w-72 border-r border-zinc-200 bg-white shadow-xl">
            {sidebarContent}
          </aside>
        </div>
      ) : null}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-zinc-200 bg-white px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open partner navigation"
              className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-zinc-200 bg-zinc-50 text-zinc-800 hover:bg-zinc-100 lg:hidden"
            >
              <Menu className="h-4 w-4" aria-hidden="true" />
            </button>
            <div className="min-w-0">
              <h1 className="truncate text-base font-bold tracking-tight text-zinc-950 sm:text-lg">
                {activeItem.label}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {isPreview ? (
              <span className="hidden rounded-md border border-zinc-300 bg-zinc-100 px-2.5 py-1 text-xs font-semibold text-zinc-700 sm:inline-flex">
                Demo Preview
              </span>
            ) : null}
            {!isActiveItem("/broker/book") ? (
              <Link
                href={resolveHref("/broker/book")}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#9A0606] px-3.5 text-xs font-bold text-white no-underline shadow-xs transition-colors hover:bg-[#7D0505] sm:px-4 sm:text-sm"
              >
                <CalendarPlus className="h-4 w-4" aria-hidden="true" />
                <span>Book Seats</span>
              </Link>
            ) : null}
            <div
              title={agencyName}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#9A0606]/25 bg-[#FEF2F2] text-xs font-bold text-[#9A0606]"
            >
              {initials}
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1180px] flex-1 p-4 sm:p-6">
          {children}
        </main>
      </div>
    </div>
  );
}
