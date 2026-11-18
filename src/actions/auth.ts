"use server";

import { AuthError } from "next-auth";
import { signIn, signOut } from "@/lib/auth";
import { loginSchema } from "@/lib/validation/broker";

export async function loginAction(rawInput: unknown) {
  const parsed = loginSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      ok: false as const,
      message: parsed.error.issues[0]?.message ?? "Enter valid credentials.",
    };
  }

  try {
    await signIn("credentials", {
      email: parsed.data.email.toLowerCase(),
      password: parsed.data.password,
      redirect: false,
    });
    return { ok: true as const };
  } catch (err) {
    if (err instanceof AuthError) {
      const errCode = "code" in err ? String(err.code) : "";
      if (errCode === "rate_limited") {
        return {
          ok: false as const,
          message:
            "Too many sign-in attempts. Wait 5 minutes before trying again.",
        };
      }
      return {
        ok: false as const,
        message: "Invalid email or password, or account is disabled.",
      };
    }
    throw err;
  }
}

export async function logoutAction() {
  await signOut({ redirectTo: "/login" });
}

