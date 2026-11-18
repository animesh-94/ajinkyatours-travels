import type { DefaultSession } from "next-auth";

export type AppUserRole = "ADMIN" | "BROKER";
export type AppBrokerStatus = "PENDING" | "APPROVED" | "REJECTED" | "SUSPENDED";

declare module "next-auth" {
  interface User {
    id: string;
    role: AppUserRole;
    brokerId: string | null;
    brokerStatus: AppBrokerStatus | null;
  }

  interface Session {
    user: {
      id: string;
      role: AppUserRole;
      brokerId: string | null;
      brokerStatus: AppBrokerStatus | null;
    } & DefaultSession["user"];
  }
}

declare module "@auth/core/jwt" {
  interface JWT {
    id?: string;
    role?: AppUserRole;
    brokerId?: string | null;
    brokerStatus?: AppBrokerStatus | null;
  }
}

