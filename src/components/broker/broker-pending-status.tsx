import { logoutAction } from "@/actions/auth";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SITE_CONFIG } from "@/config/site";
import type { BrokerContext } from "@/lib/auth/guards";

export function BrokerPendingStatus({ broker }: { broker: BrokerContext }) {
  const isPending = broker.status === "PENDING";

  return (
    <div className="mx-auto max-w-2xl space-y-6 py-6">
      <div className="space-y-4 rounded-md border border-border bg-surface p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-accent-gold/50 pb-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Broker Portal Access
            </p>
            <h1 className="mt-1 font-serif text-2xl font-semibold text-foreground">
              {broker.agencyName}
            </h1>
          </div>
          <Badge tone={isPending ? "amber" : "rose"}>{broker.status}</Badge>
        </div>

        {isPending ? (
          <>
            <p className="text-base text-text-secondary">
              Your agency registration and KYC documents have been received.
              Portal tools, wholesale fares, and customer booking remain locked
              until our operations desk completes verification.
            </p>

            <ol className="space-y-3 border-t border-border pt-4">
              <li className="flex items-start gap-3">
                <span className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-sm bg-primary text-xs font-bold text-primary-foreground tabular-nums">
                  1
                </span>
                <div>
                  <p className="font-semibold text-foreground">Submitted</p>
                  <p className="text-sm text-muted-foreground">
                    Agency details, Aadhaar card, and bank account details stored.
                  </p>
                </div>
              </li>
              <li className="flex items-start gap-3">
                <span className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-sm border border-warning bg-[var(--warning-bg)] text-xs font-bold text-warning tabular-nums">
                  2
                </span>
                <div>
                  <p className="font-semibold text-foreground">Under review</p>
                  <p className="text-sm text-muted-foreground">
                    An administrator verifies your Aadhaar card and bank details
                    to activate your broker coupon code.
                  </p>
                </div>
              </li>
              <li className="flex items-start gap-3">
                <span className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-sm border border-border bg-surface-raised text-xs font-bold text-muted-foreground tabular-nums">
                  3
                </span>
                <div>
                  <p className="font-semibold text-muted-foreground">Decision</p>
                  <p className="text-sm text-muted-foreground">
                    You will receive an email confirmation once approved or if a
                    re-upload is requested.
                  </p>
                </div>
              </li>
            </ol>
          </>
        ) : (
          <div className="space-y-2">
            <p className="text-base text-text-secondary">
              {broker.status === "REJECTED"
                ? "Your broker application was not approved."
                : "Your broker account is currently suspended."}
            </p>
            {broker.rejectionReason ? (
              <p className="rounded-sm border border-danger/40 bg-[var(--danger-bg)] p-3 text-sm text-foreground">
                Reason: {broker.rejectionReason}
              </p>
            ) : null}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
          <div className="text-sm text-muted-foreground">
            Support: <span className="tabular-nums font-semibold text-foreground">{SITE_CONFIG.supportPhone}</span> ·{" "}
            {SITE_CONFIG.supportEmail}
          </div>

          <form action={logoutAction}>
            <Button type="submit" variant="secondary">
              Sign out
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}

