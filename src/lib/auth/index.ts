import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import NextAuth, { CredentialsSignin } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { z } from "zod";
import { getDb } from "@/db";
import { brokers, users } from "@/db/schema";
import { checkRateLimit } from "@/lib/rate-limit";
import { authConfig } from "./config";

const credentialsSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(6),
});

class RateLimitedLoginError extends CredentialsSignin {
  code = "rate_limited";
}

function extractIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0]?.trim() || "unknown";
  }
  return request.headers.get("x-real-ip") ?? "unknown";
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  providers: [
    Credentials({
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(rawCredentials, request) {
        const parsed = credentialsSchema.safeParse(rawCredentials);
        if (!parsed.success) return null;

        const email = parsed.data.email.toLowerCase();
        const db = getDb();
        const ip = extractIp(request);
        const rl = await checkRateLimit(db, {
          bucket: "login",
          identifier: `${ip}:${email}`,
          limit: 10,
          windowSeconds: 300,
        });
        if (!rl.allowed) {
          throw new RateLimitedLoginError();
        }

        const userRows = await db
          .select()
          .from(users)
          .where(eq(users.email, email))
          .limit(1);
        const user = userRows[0];
        if (!user || !user.isActive) return null;

        const validPassword = await bcrypt.compare(
          parsed.data.password,
          user.passwordHash,
        );
        if (!validPassword) return null;

        if (user.role === "BROKER") {
          const brokerRows = await db
            .select({
              id: brokers.id,
              status: brokers.status,
            })
            .from(brokers)
            .where(eq(brokers.userId, user.id))
            .limit(1);
          const broker = brokerRows[0];
          if (!broker) return null;

          return {
            id: user.id,
            email: user.email,
            name: user.name,
            role: "BROKER",
            brokerId: broker.id,
            brokerStatus: broker.status,
          };
        }

        return {
          id: user.id,
          email: user.email,
          name: user.name,
          role: "ADMIN",
          brokerId: null,
          brokerStatus: null,
        };
      },
    }),
  ],
});

