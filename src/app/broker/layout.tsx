import { BrokerShell } from "@/components/broker/broker-shell";
import { getLiveBrokerContext } from "@/lib/auth/guards";

export const dynamic = "force-dynamic";

export default async function BrokerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const ctx = await getLiveBrokerContext();

  if (!ctx || ctx.status !== "APPROVED") {
    return <>{children}</>;
  }

  return (
    <BrokerShell
      agencyName={ctx.agencyName}
      referralCode={ctx.referralCode}
      walletBalancePaise={ctx.walletBalancePaise}
    >
      {children}
    </BrokerShell>
  );
}

