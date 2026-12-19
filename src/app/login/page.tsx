import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, Phone } from "lucide-react";
import { LoginForm } from "@/components/auth/login-form";
import { YatraLoginShowcase } from "@/components/auth/yatra-ascii-bus";
import { auth } from "@/lib/auth";

export const dynamic = "force-dynamic";

function sanitizeCallbackUrl(raw: unknown): string | undefined {
  if (typeof raw !== "string") return undefined;
  const trimmed = raw.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//") || trimmed.includes("\\")) {
    return undefined;
  }
  return trimmed;
}

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const session = await auth();
  if (session?.user) {
    redirect(session.user.role === "ADMIN" ? "/admin" : "/broker");
  }

  const raw = await searchParams;
  const callbackUrl = sanitizeCallbackUrl(raw.callbackUrl);
  const registered = raw.registered === "1";
  const isAdmin = Boolean(callbackUrl?.startsWith("/admin"));

  return (
    <section className="grid min-h-[calc(100vh-6.6rem)] bg-white lg:grid-cols-2">
      {/* Left interactive borderless MeshGradient + full-width running ASCII canvas */}
      <div className="p-3 sm:p-4">
        <YatraLoginShowcase
          topSlot={
            <div className="flex items-center gap-2.5">
              <span
                aria-hidden="true"
                className="inline-flex h-6 w-6 items-center justify-center rounded-sm bg-[#ff8a4c] text-xs font-bold text-[#141129]"
              >
                *
              </span>
              <span className="text-base font-semibold tracking-tight text-white">
                Ajinkya Tour &amp; Travels
              </span>
            </div>
          }
          bottomSlot={
            <div className="max-w-md space-y-2">
              <h2 className="text-2xl font-semibold leading-tight tracking-tight text-white sm:text-3xl">
                {isAdmin
                  ? "Fleet dispatch and KYC command console."
                  : "Yatra dispatch built for travel partners."}
              </h2>
              <p className="text-xs leading-relaxed text-white/75 sm:text-sm">
                {isAdmin
                  ? "Approve agency applications, configure dynamic surges, and track every Ashtavinayak departure live."
                  : "Manage seat allocations, partner commission bookings, and all eight Ashtavinayak departures from your agency desk."}
              </p>
            </div>
          }
        />
      </div>

      {/* Right clean white sign-in column */}
      <div className="flex flex-col bg-white px-6 py-6 text-zinc-950 sm:px-10 sm:py-8">
        <div className="flex items-center justify-between gap-4 text-xs text-zinc-500">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 font-medium text-zinc-600 no-underline transition-colors hover:text-zinc-950"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back to home</span>
          </Link>

          <Link
            href="/contact"
            className="inline-flex items-center gap-1.5 font-medium text-zinc-600 no-underline transition-colors hover:text-zinc-950"
          >
            <Phone className="h-3.5 w-3.5" aria-hidden="true" />
            <span>+91 89767 77755</span>
          </Link>
        </div>

        <div className="my-auto py-8">
          <LoginForm
            callbackUrl={callbackUrl}
            mode={isAdmin ? "ADMIN" : "BROKER"}
            registered={registered}
          />
        </div>
      </div>
    </section>
  );
}
