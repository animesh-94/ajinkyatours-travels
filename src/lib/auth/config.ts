import type { NextAuthConfig } from "next-auth";
import { NextResponse } from "next/server";
import type { AppBrokerStatus, AppUserRole } from "@/types/next-auth";

export const authConfig: NextAuthConfig = {
  trustHost: true,
  pages: {
    signIn: "/login",
  },
  session: {
    strategy: "jwt",
    maxAge: 60 * 60 * 12,
  },
  providers: [],
  callbacks: {
    jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.role = user.role;
        token.brokerId = user.brokerId;
        token.brokerStatus = user.brokerStatus;
      }
      return token;
    },
    session({ session, token }) {
      if (session.user) {
        session.user.id = typeof token.id === "string" ? token.id : "";
        session.user.role = (token.role as AppUserRole | undefined) ?? "BROKER";
        session.user.brokerId =
          typeof token.brokerId === "string" ? token.brokerId : null;
        session.user.brokerStatus =
          (token.brokerStatus as AppBrokerStatus | null | undefined) ?? null;
      }
      return session;
    },
    authorized({ request, auth }) {
      const { pathname } = request.nextUrl;

      if (pathname === "/admin/login") {
        return NextResponse.redirect(
          new URL("/login?callbackUrl=%2Fadmin", request.url),
        );
      }

      if (pathname === "/broker/login") {
        return NextResponse.redirect(
          new URL("/login?callbackUrl=%2Fbroker", request.url),
        );
      }

      if (pathname === "/broker/register") {
        return true;
      }

      if (pathname.startsWith("/admin")) {
        if (!auth?.user) {
          const loginUrl = new URL("/login", request.url);
          loginUrl.searchParams.set("callbackUrl", pathname);
          return NextResponse.redirect(loginUrl);
        }
        if (auth.user.role !== "ADMIN") {
          return NextResponse.redirect(new URL("/broker", request.url));
        }
        return true;
      }

      if (pathname.startsWith("/broker")) {
        if (!auth?.user) {
          const loginUrl = new URL("/login", request.url);
          loginUrl.searchParams.set("callbackUrl", pathname);
          return NextResponse.redirect(loginUrl);
        }
        if (auth.user.role === "ADMIN") {
          return NextResponse.redirect(new URL("/admin", request.url));
        }
        // Live DB status (APPROVED vs PENDING/REJECTED/SUSPENDED) is enforced
        // by requireBrokerPage / requireApprovedBrokerPage so newly approved
        // brokers don't get stuck in a stale JWT redirect loop.
        return true;
      }

      return true;
    },
  },
};

