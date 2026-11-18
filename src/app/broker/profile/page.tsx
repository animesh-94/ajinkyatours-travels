import { CopyReferralButton } from "@/components/broker/copy-referral-button";
import { Badge } from "@/components/ui/badge";
import { getDb } from "@/db";
import { requireApprovedBrokerPage } from "@/lib/auth/guards";
import {
  getBrokerEffectiveRateBps,
  getBrokerProfileAndKyc,
} from "@/lib/broker/queries";
import { formatCommissionPctFromBps } from "@/lib/money";
import { formatIstDateTime } from "@/lib/time";

export const dynamic = "force-dynamic";

export default async function BrokerProfilePage() {
  const ctx = await requireApprovedBrokerPage();
  const db = getDb();
  const [profile, effectiveRateBps] = await Promise.all([
    getBrokerProfileAndKyc(db, ctx.brokerId),
    getBrokerEffectiveRateBps(db, ctx.commissionRateBps),
  ]);

  if (!profile) {
    return null;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Agency Profile</h1>
        <p className="text-sm text-muted-foreground">
          Verified partner identity, referral code, and submitted KYC records.
        </p>
      </div>

      <div className="rounded-md border border-border bg-surface p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-accent-gold/50 pb-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Referral Code
            </p>
            <p className="font-mono text-2xl font-bold tabular-nums text-foreground">
              {profile.broker.referralCode}
            </p>
          </div>
          <CopyReferralButton code={profile.broker.referralCode} />
        </div>

        <dl className="grid gap-4 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-muted-foreground">Agency Name</dt>
            <dd className="mt-0.5 text-base font-semibold text-foreground">
              {profile.broker.agencyName}
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Commission Tier</dt>
            <dd className="mt-0.5 text-base font-semibold tabular-nums text-foreground">
              {formatCommissionPctFromBps(effectiveRateBps)}
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground">GSTIN</dt>
            <dd className="mt-0.5 font-mono text-base tabular-nums text-foreground">
              {profile.broker.gstNumber}
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground">PAN</dt>
            <dd className="mt-0.5 font-mono text-base tabular-nums text-foreground">
              {profile.broker.panNumber}
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Contact</dt>
            <dd className="mt-0.5 text-base text-foreground">
              {profile.broker.contactPerson} · {profile.broker.phone}
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Address</dt>
            <dd className="mt-0.5 text-base text-foreground">
              {profile.broker.address}
            </dd>
          </div>
        </dl>
      </div>

      <div className="rounded-md border border-border bg-surface p-5 space-y-3">
        <h2 className="text-lg font-bold text-foreground">KYC Documents</h2>
        <ul className="divide-y divide-border">
          {profile.kycDocuments.map((doc) => (
            <li
              key={doc.id}
              className="flex flex-wrap items-center justify-between gap-3 py-3"
            >
              <div>
                <p className="text-base font-semibold text-foreground">
                  {doc.docType.replace("_", " ")}
                </p>
                <p className="text-xs tabular-nums text-muted-foreground">
                  {doc.fileName} · {Math.ceil(doc.sizeBytes / 1024)} KB ·
                  Uploaded {formatIstDateTime(doc.uploadedAtIso)}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Badge tone="emerald">Verified</Badge>
                <a
                  href={`/api/kyc/${doc.id}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[44px] items-center rounded-sm border border-border bg-surface-raised px-3 text-sm font-semibold text-foreground hover:bg-surface"
                >
                  View file
                </a>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

