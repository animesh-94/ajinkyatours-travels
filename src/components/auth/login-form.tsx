"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowRight, Eye, EyeOff } from "lucide-react";
import { useForm } from "react-hook-form";
import { loginAction } from "@/actions/auth";
import { ErrorState } from "@/components/ui/error-state";
import { loginSchema, type LoginInput } from "@/lib/validation/broker";

export function LoginForm({
  callbackUrl,
  mode = "BROKER",
  registered = false,
}: {
  callbackUrl?: string;
  mode?: "BROKER" | "ADMIN";
  registered?: boolean;
}) {
  const router = useRouter();
  const [showPassword, setShowPassword] = React.useState(false);
  const [showResetHelp, setShowResetHelp] = React.useState(false);
  const [serverError, setServerError] = React.useState<string | null>(null);
  const [isPending, startTransition] = React.useTransition();

  const isAdmin = mode === "ADMIN";

  const form = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  function onSubmit(values: LoginInput) {
    setServerError(null);
    startTransition(async () => {
      try {
        const res = await loginAction(values);
        if (!res.ok) {
          setServerError(res.message);
          return;
        }
        const safeTarget =
          callbackUrl &&
          callbackUrl.startsWith("/") &&
          !callbackUrl.startsWith("//") &&
          !callbackUrl.includes("\\")
            ? callbackUrl
            : isAdmin
              ? "/admin"
              : "/broker";
        router.push(safeTarget);
        router.refresh();
      } catch (err) {
        setServerError(
          err instanceof Error
            ? err.message
            : "Unable to sign in right now. Please try again.",
        );
      }
    });
  }

  return (
    <div className="mx-auto w-full max-w-[390px] space-y-6">
      <div className="space-y-1.5 text-center">
        <h1 className="text-2xl font-semibold tracking-tight text-zinc-950 sm:text-[26px]">
          {isAdmin ? "Operations Admin Sign In" : "Agent Sign In"}
        </h1>
        <p className="text-sm text-zinc-500">
          {isAdmin
            ? "Use your Ajinkya fleet and operations credentials."
            : "Use your registered travel agency credentials."}
        </p>
      </div>

      {registered && !serverError ? (
        <div
          role="status"
          className="rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs leading-relaxed text-emerald-900"
        >
          <strong className="font-semibold">Application submitted.</strong> Your
          agency KYC documents are under review — sign in below to view your
          approval status.
        </div>
      ) : null}

      {serverError ? (
        <ErrorState title="Sign in failed" description={serverError} />
      ) : null}

      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <div>
          <label
            htmlFor="login-email"
            className="mb-1.5 block text-xs font-medium text-zinc-700"
          >
            {isAdmin ? "Operations Email" : "Business Email"}
          </label>
          <input
            id="login-email"
            type="email"
            autoComplete="email"
            {...form.register("email")}
            placeholder={
              isAdmin ? "ops@ajinkyatours.com" : "agency@ajinkyatours.com"
            }
            className="h-11 w-full rounded-full border border-zinc-200 bg-white px-4 text-sm text-zinc-950 placeholder:text-zinc-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900"
          />
          {form.formState.errors.email ? (
            <p className="mt-1 px-2 text-xs text-red-600">
              {form.formState.errors.email.message}
            </p>
          ) : null}
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <label
              htmlFor="login-password"
              className="block text-xs font-medium text-zinc-700"
            >
              Password
            </label>
            <button
              type="button"
              onClick={() => setShowResetHelp((prev) => !prev)}
              className="cursor-pointer text-xs font-medium text-zinc-500 transition-colors hover:text-zinc-900"
            >
              {showResetHelp ? "Hide reset help" : "Forgot password?"}
            </button>
          </div>
          <div className="relative">
            <input
              id="login-password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              {...form.register("password")}
              placeholder="Enter your password"
              className="h-11 w-full rounded-full border border-zinc-200 bg-white pr-11 pl-4 text-sm text-zinc-950 placeholder:text-zinc-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              className="absolute top-1/2 right-3 -translate-y-1/2 cursor-pointer rounded-full p-1 text-zinc-400 transition-colors hover:text-zinc-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900"
            >
              {showPassword ? (
                <EyeOff className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Eye className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
          {form.formState.errors.password ? (
            <p className="mt-1 px-2 text-xs text-red-600">
              {form.formState.errors.password.message}
            </p>
          ) : null}
        </div>

        {showResetHelp ? (
          <div className="rounded-lg border border-zinc-200 bg-zinc-50 px-3.5 py-2.5 text-xs leading-relaxed text-zinc-600">
            For credential reset, contact Ajinkya Tours Dadar office at{" "}
            <a
              href="tel:+918976777755"
              className="font-medium text-zinc-900 underline underline-offset-4"
            >
              +91 89767 77755
            </a>{" "}
            or{" "}
            <a
              href="mailto:bookings@bookashtavinayakyatra.com"
              className="font-medium text-zinc-900 underline underline-offset-4"
            >
              bookings@bookashtavinayakyatra.com
            </a>
            .
          </div>
        ) : null}

        <button
          type="submit"
          disabled={isPending}
          className="btn-shimmer group/cta inline-flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-zinc-950 px-5 text-sm font-medium text-white shadow-xs hover:bg-zinc-800 hover:shadow-[0_10px_22px_-8px_rgba(24,20,18,0.38)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900 disabled:pointer-events-none disabled:opacity-50"
        >
          <span>{isPending ? "Signing in..." : "Sign in"}</span>
          <ArrowRight
            className="h-4 w-4 transition-transform duration-200 ease-out group-hover/cta:translate-x-1"
            aria-hidden="true"
          />
        </button>
      </form>

      {isAdmin ? (
        <p className="text-center text-xs text-zinc-500">
          Partner agency login?{" "}
          <Link
            href="/login?callbackUrl=%2Fbroker"
            className="font-medium text-zinc-950 underline underline-offset-4 hover:text-zinc-600"
          >
            Agent Sign In
          </Link>
        </p>
      ) : (
        <p className="text-center text-xs text-zinc-500">
          Don&apos;t have an agency account?{" "}
          <Link
            href="/broker/register"
            className="font-medium text-zinc-950 underline underline-offset-4 hover:text-zinc-600"
          >
            Apply as a Broker
          </Link>
        </p>
      )}
    </div>
  );
}
