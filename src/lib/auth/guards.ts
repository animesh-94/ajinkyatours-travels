import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { getDb } from "@/db";
import { brokers, users } from "@/db/schema";
import type { AppBrokerStatus } from "@/types/next-auth";
import { auth } from "./index";

export interface BrokerContext {
  userId: string;
  email: string;
  name: string;
  brokerId: string;
  agencyName: string;
  referralCode: string;
  status: AppBrokerStatus;
  rejectionReason: string | null;
  commissionRateBps: number | null;
  walletBalancePaise: number;
  razorpayAccountId: string | null;
}

export async function getLiveBrokerContext(): Promise<BrokerContext | null> {
  const session = await auth();
  if (!session?.user?.id || session.user.role !== "BROKER") {
    return null;
  }

  const db = getDb();
  const rows = await db
    .select({
      user: users,
      broker: brokers,
    })
    .from(users)
    .innerJoin(brokers, eq(brokers.userId, users.id))
    .where(eq(users.id, session.user.id))
    .limit(1);

  const row = rows[0];
  if (!row || !row.user.isActive) {
    return null;
  }

  return {
    userId: row.user.id,
    email: row.user.email,
    name: row.user.name,
    brokerId: row.broker.id,
    agencyName: row.broker.agencyName,
    referralCode: row.broker.referralCode,
    status: row.broker.status,
    rejectionReason: row.broker.rejectionReason,
    commissionRateBps: row.broker.commissionRateBps,
    walletBalancePaise: row.broker.walletBalancePaise,
    razorpayAccountId: row.broker.razorpayAccountId ?? null,
  };
}

export async function requireBrokerPage(): Promise<BrokerContext> {
  const ctx = await getLiveBrokerContext();
  if (!ctx) {
    redirect("/login");
  }
  return ctx;
}

export async function requireApprovedBrokerPage(): Promise<BrokerContext> {
  const ctx = await requireBrokerPage();
  if (ctx.status !== "APPROVED") {
    redirect("/broker");
  }
  return ctx;
}

export async function requireApprovedBrokerAction(): Promise<BrokerContext> {
  const ctx = await getLiveBrokerContext();
  if (!ctx) {
    throw new Error("Authentication required");
  }
  if (ctx.status !== "APPROVED") {
    throw new Error(
      `Broker account is ${ctx.status}. Only APPROVED brokers can perform this action.`,
    );
  }
  return ctx;
}

export async function requireAdminSession() {
  const session = await auth();
  if (!session?.user?.id || session.user.role !== "ADMIN") {
    return null;
  }
  const db = getDb();
  const rows = await db
    .select()
    .from(users)
    .where(eq(users.id, session.user.id))
    .limit(1);
  const user = rows[0];
  if (!user || !user.isActive || user.role !== "ADMIN") {
    return null;
  }
  return {
    userId: user.id,
    email: user.email,
    name: user.name,
  };
}

export type AdminContext = NonNullable<
  Awaited<ReturnType<typeof requireAdminSession>>
>;

export async function requireAdminPage(): Promise<AdminContext> {
  const ctx = await requireAdminSession();
  if (!ctx) {
    redirect("/login");
  }
  return ctx;
}

export async function requireAdminAction(): Promise<AdminContext> {
  const ctx = await requireAdminSession();
  if (!ctx) {
    throw new Error("Admin authorization required.");
  }
  return ctx;
}

