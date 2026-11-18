"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { logoutAction } from "@/actions/auth";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface BrokerShellProps {
  agencyName: string;
  referralCode: string;
  children: React.ReactNode;
}

const NAV_ITEMS = [
  { href: "/broker", label: "Dashboard" },
  { href: "/broker/book", label: "Book for customer" },
  { href: "/broker/bookings", label: "Bookings" },
  { href: "/broker/ledger", label: "Ledger" },
  { href: "/broker/rates", label: "Rates" },
  { href: "/broker/profile", label: "Profile" },
];

export function BrokerShell({
  agencyName,
  referralCode,
  children,
}: BrokerShellProps) {
  const pathname = usePathname();

  return (
    <div className="mx-auto max-w-[1200px] px-4 py-6">
      <div className="grid gap-6 lg:grid-cols-12">
        <aside className="lg:col-span-3">
          <div className="sticky top-20 space-y-4 rounded-md border border-border bg-surface p-4">
            <div className="border-b border-accent-gold/50 pb-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Approved Broker
              </p>
              <p className="mt-0.5 text-base font-bold text-foreground">
                {agencyName}
              </p>
              <p className="mt-1 font-mono text-xs tabular-nums text-saffron-text">
                Code: {referralCode}
              </p>
            </div>

            <nav aria-label="Broker portal" className="flex flex-wrap gap-1 lg:flex-col">
              {NAV_ITEMS.map((item) => {
                const active = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "inline-flex min-h-[44px] items-center rounded-sm px-3 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      active
                        ? "bg-primary text-primary-foreground"
                        : "text-text-secondary hover:bg-surface-raised hover:text-foreground",
                    )}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>

            <form action={logoutAction} className="border-t border-border pt-3">
              <Button type="submit" variant="secondary" className="w-full">
                Sign out
              </Button>
            </form>
          </div>
        </aside>

        <div className="min-w-0 lg:col-span-9">{children}</div>
      </div>
    </div>
  );
}

