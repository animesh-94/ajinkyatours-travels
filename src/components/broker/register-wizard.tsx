"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Eye, EyeOff, Upload } from "lucide-react";
import { ErrorState } from "@/components/ui/error-state";
import { SITE_CONFIG } from "@/config/site";
import { brokerRegisterFieldsSchema } from "@/lib/validation/broker";
import { cn } from "@/lib/utils";

const DRAFT_STORAGE_KEY = "ajinkya_broker_register_draft_v2";

interface RegisterDraft {
  agencyName: string;
  contactPerson: string;
  phone: string;
  email: string;
  address: string;
  aadhaarNumber: string;
  bankAccountHolder: string;
  bankAccountNumber: string;
  bankIfsc: string;
}

const EMPTY_DRAFT: RegisterDraft = {
  agencyName: "",
  contactPerson: "",
  phone: "",
  email: "",
  address: "",
  aadhaarNumber: "",
  bankAccountHolder: "",
  bankAccountNumber: "",
  bankIfsc: "",
};

type KycSlotKey = "aadhaarCardFile" | "bankProofFile";

interface KycFileState {
  file: File | null;
  error: string | null;
}

function validateClientFile(file: File): string | null {
  const allowed = SITE_CONFIG.kycUpload.allowedMimeTypes as readonly string[];
  if (!allowed.includes(file.type)) {
    return "Only PDF, JPEG, or PNG files are accepted.";
  }
  if (file.size <= 0 || file.size > SITE_CONFIG.kycUpload.maxSizeBytes) {
    return "File size must be under 5 MB.";
  }
  return null;
}

export function RegisterWizard() {
  const router = useRouter();
  const [step, setStep] = React.useState<1 | 2 | 3>(1);
  const [draft, setDraft] = React.useState<RegisterDraft>(EMPTY_DRAFT);
  const [password, setPassword] = React.useState("");
  const [showPassword, setShowPassword] = React.useState(false);
  const [files, setFiles] = React.useState<Record<KycSlotKey, KycFileState>>({
    aadhaarCardFile: { file: null, error: null },
    bankProofFile: { file: null, error: null },
  });
  const [stepError, setStepError] = React.useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  React.useEffect(() => {
    try {
      const saved = window.localStorage.getItem(DRAFT_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as Partial<RegisterDraft>;
        setDraft((prev) => ({ ...prev, ...parsed }));
      }
    } catch {
      // ignore corrupted draft
    }
  }, []);

  function updateField<K extends keyof RegisterDraft>(key: K, value: string) {
    setDraft((prev) => {
      const next = { ...prev, [key]: value };
      try {
        window.localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore storage quota errors
      }
      return next;
    });
  }

  function handleFilePick(slot: KycSlotKey, picked: File | null) {
    if (!picked) return;
    const err = validateClientFile(picked);
    setFiles((prev) => ({
      ...prev,
      [slot]: { file: err ? null : picked, error: err },
    }));
  }

  function goToStep2() {
    setStepError(null);
    const partial = brokerRegisterFieldsSchema
      .pick({
        agencyName: true,
        contactPerson: true,
        phone: true,
        email: true,
        password: true,
        address: true,
      })
      .safeParse({
        agencyName: draft.agencyName,
        contactPerson: draft.contactPerson,
        phone: draft.phone,
        email: draft.email,
        password,
        address: draft.address,
      });

    if (!partial.success) {
      setStepError(partial.error.issues[0]?.message ?? "Check agency details.");
      return;
    }
    setStep(2);
  }

  function goToStep3() {
    setStepError(null);
    const partial = brokerRegisterFieldsSchema
      .pick({
        aadhaarNumber: true,
        bankAccountHolder: true,
        bankAccountNumber: true,
        bankIfsc: true,
      })
      .safeParse({
        aadhaarNumber: draft.aadhaarNumber,
        bankAccountHolder: draft.bankAccountHolder,
        bankAccountNumber: draft.bankAccountNumber,
        bankIfsc: draft.bankIfsc,
      });

    if (!partial.success) {
      setStepError(
        partial.error.issues[0]?.message ??
          "Check Aadhaar number and bank details.",
      );
      return;
    }
    setStep(3);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setStepError(null);

    const validatedFields = brokerRegisterFieldsSchema.safeParse({
      ...draft,
      password,
    });
    if (!validatedFields.success) {
      setStepError(
        validatedFields.error.issues[0]?.message ?? "Check registration fields.",
      );
      return;
    }

    if (!files.aadhaarCardFile.file) {
      setStepError("Please upload your Aadhaar Card before submitting.");
      return;
    }

    const body = new FormData();
    body.set("agencyName", validatedFields.data.agencyName);
    body.set("contactPerson", validatedFields.data.contactPerson);
    body.set("phone", validatedFields.data.phone);
    body.set("email", validatedFields.data.email);
    body.set("password", validatedFields.data.password);
    body.set("address", validatedFields.data.address);
    body.set("aadhaarNumber", validatedFields.data.aadhaarNumber);
    body.set("bankAccountHolder", validatedFields.data.bankAccountHolder);
    body.set("bankAccountNumber", validatedFields.data.bankAccountNumber);
    body.set("bankIfsc", validatedFields.data.bankIfsc);
    body.set("aadhaarCardFile", files.aadhaarCardFile.file);
    if (files.bankProofFile.file) {
      body.set("bankProofFile", files.bankProofFile.file);
    }

    setIsSubmitting(true);
    try {
      const res = await fetch("/api/broker/register", {
        method: "POST",
        body,
      });
      const json = (await res
        .json()
        .catch(() => ({}))) as { ok?: boolean; error?: string };
      if (!res.ok || !json.ok) {
        setStepError(
          json.error ??
            (res.status === 413
              ? "KYC files are too large. Ensure each file is under 5 MB."
              : "Registration failed. Please try again."),
        );
        return;
      }
      window.localStorage.removeItem(DRAFT_STORAGE_KEY);
      router.push("/login?callbackUrl=%2Fbroker&registered=1");
    } catch (err) {
      setStepError(
        err instanceof Error
          ? err.message
          : "Network error while submitting KYC. Please check your connection and retry.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  const kycSlots: { key: KycSlotKey; label: string; required: boolean }[] = [
    {
      key: "aadhaarCardFile",
      label: "Aadhaar Card (PDF, JPEG, or PNG, max 5 MB)",
      required: true,
    },
    {
      key: "bankProofFile",
      label: "Cancelled Cheque / Bank Passbook (Optional, max 5 MB)",
      required: false,
    },
  ];

  const inputClass =
    "h-11 w-full rounded-full border border-zinc-200 bg-white px-4 text-sm text-zinc-950 placeholder:text-zinc-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900";

  return (
    <div className="mx-auto w-full max-w-[440px] space-y-6">
      <div className="space-y-1.5 text-center">
        <h1 className="text-2xl font-semibold tracking-tight text-zinc-950 sm:text-[26px]">
          Apply as a Broker
        </h1>
        <p className="text-sm text-zinc-500">
          Submit your Aadhaar card and bank details for partner desk approval.
        </p>
      </div>

      {/* Stepper pills */}
      <ol className="grid grid-cols-3 gap-1.5 rounded-full border border-zinc-200 bg-zinc-100/80 p-1">
        {[
          { id: 1, title: "1. Agency" },
          { id: 2, title: "2. Bank & ID" },
          { id: 3, title: "3. Aadhaar" },
        ].map((item) => (
          <li
            key={item.id}
            className={cn(
              "rounded-full px-2.5 py-1.5 text-center text-xs font-medium transition-colors",
              step === item.id
                ? "bg-white font-semibold text-zinc-950 shadow-xs"
                : step > item.id
                  ? "text-zinc-700"
                  : "text-zinc-400",
            )}
          >
            {item.title}
          </li>
        ))}
      </ol>

      {stepError ? (
        <ErrorState title="Registration Validation" description={stepError} />
      ) : null}

      <form onSubmit={handleSubmit} className="space-y-4">
        {step === 1 ? (
          <div className="space-y-3.5">
            <div>
              <label
                htmlFor="reg-agency"
                className="mb-1.5 block text-xs font-medium text-zinc-700"
              >
                Agency / Partner Name
              </label>
              <input
                id="reg-agency"
                value={draft.agencyName}
                onChange={(e) => updateField("agencyName", e.target.value)}
                placeholder="Sahyadri Yatra Services"
                className={inputClass}
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="reg-person"
                  className="mb-1.5 block text-xs font-medium text-zinc-700"
                >
                  Contact Person
                </label>
                <input
                  id="reg-person"
                  value={draft.contactPerson}
                  onChange={(e) => updateField("contactPerson", e.target.value)}
                  placeholder="Rajesh Kulkarni"
                  className={inputClass}
                />
              </div>
              <div>
                <label
                  htmlFor="reg-phone"
                  className="mb-1.5 block text-xs font-medium text-zinc-700"
                >
                  Mobile Number
                </label>
                <input
                  id="reg-phone"
                  value={draft.phone}
                  onChange={(e) => updateField("phone", e.target.value)}
                  placeholder="9822045123"
                  className={cn(inputClass, "tabular-nums")}
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="reg-email"
                className="mb-1.5 block text-xs font-medium text-zinc-700"
              >
                Email Address
              </label>
              <input
                id="reg-email"
                type="email"
                value={draft.email}
                onChange={(e) => updateField("email", e.target.value)}
                placeholder="desk@sahyadriyatra.in"
                className={inputClass}
              />
            </div>

            <div>
              <label
                htmlFor="reg-password"
                className="mb-1.5 block text-xs font-medium text-zinc-700"
              >
                Account Password (min 8 chars)
              </label>
              <div className="relative">
                <input
                  id="reg-password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Create a strong password"
                  className={cn(inputClass, "pr-11")}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute top-1/2 right-3 -translate-y-1/2 cursor-pointer rounded-full p-1 text-zinc-400 hover:text-zinc-800"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            <div>
              <label
                htmlFor="reg-address"
                className="mb-1.5 block text-xs font-medium text-zinc-700"
              >
                Office / Full Address
              </label>
              <textarea
                id="reg-address"
                rows={2}
                value={draft.address}
                onChange={(e) => updateField("address", e.target.value)}
                className="w-full rounded-xl border border-zinc-200 bg-white px-4 py-2.5 text-sm text-zinc-950 placeholder:text-zinc-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900"
                placeholder="Shop 12, Gokhale Road North, Dadar West, Mumbai 400028"
              />
            </div>

            <button
              type="button"
              onClick={goToStep2}
              className="btn-shimmer group/cta mt-2 inline-flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-zinc-950 px-5 text-sm font-medium text-white shadow-xs hover:bg-zinc-800 hover:shadow-[0_10px_22px_-8px_rgba(24,20,18,0.38)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900"
            >
              <span>Continue to Aadhaar &amp; Bank Details</span>
              <ArrowRight
                className="h-4 w-4 transition-transform duration-200 ease-out group-hover/cta:translate-x-1"
                aria-hidden="true"
              />
            </button>
          </div>
        ) : null}

        {step === 2 ? (
          <div className="space-y-3.5">
            <div>
              <label
                htmlFor="reg-aadhaar"
                className="mb-1.5 block text-xs font-medium text-zinc-700"
              >
                Aadhaar Number (12 digits)
              </label>
              <input
                id="reg-aadhaar"
                inputMode="numeric"
                maxLength={14}
                value={draft.aadhaarNumber}
                onChange={(e) => updateField("aadhaarNumber", e.target.value)}
                placeholder="4512 8890 1234"
                className={cn(inputClass, "tabular-nums")}
              />
            </div>

            <div>
              <label
                htmlFor="reg-bank-holder"
                className="mb-1.5 block text-xs font-medium text-zinc-700"
              >
                Bank Account Holder Name
              </label>
              <input
                id="reg-bank-holder"
                value={draft.bankAccountHolder}
                onChange={(e) =>
                  updateField("bankAccountHolder", e.target.value)
                }
                placeholder="As printed on bank passbook"
                className={inputClass}
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="reg-bank-acc"
                  className="mb-1.5 block text-xs font-medium text-zinc-700"
                >
                  Bank Account Number
                </label>
                <input
                  id="reg-bank-acc"
                  inputMode="numeric"
                  value={draft.bankAccountNumber}
                  onChange={(e) =>
                    updateField("bankAccountNumber", e.target.value)
                  }
                  placeholder="50100234567890"
                  className={cn(inputClass, "tabular-nums")}
                />
              </div>
              <div>
                <label
                  htmlFor="reg-bank-ifsc"
                  className="mb-1.5 block text-xs font-medium text-zinc-700"
                >
                  IFSC Code (11 chars)
                </label>
                <input
                  id="reg-bank-ifsc"
                  maxLength={11}
                  value={draft.bankIfsc}
                  onChange={(e) =>
                    updateField("bankIfsc", e.target.value.toUpperCase())
                  }
                  placeholder="HDFC0001234"
                  className={cn(inputClass, "uppercase tabular-nums")}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-1">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="btn-tactile group/back inline-flex h-11 cursor-pointer items-center justify-center gap-1.5 rounded-full border border-zinc-200 bg-white px-4 text-sm font-medium text-zinc-700 hover:border-zinc-300 hover:bg-zinc-50"
              >
                <ArrowLeft
                  className="h-4 w-4 transition-transform duration-200 ease-out group-hover/back:-translate-x-1"
                  aria-hidden="true"
                />
                <span>Back</span>
              </button>
              <button
                type="button"
                onClick={goToStep3}
                className="btn-shimmer group/cta inline-flex h-11 cursor-pointer items-center justify-center gap-1.5 rounded-full bg-zinc-950 px-4 text-sm font-medium text-white shadow-xs hover:bg-zinc-800 hover:shadow-[0_10px_22px_-8px_rgba(24,20,18,0.38)]"
              >
                <span>Next: Upload Aadhaar</span>
                <ArrowRight
                  className="h-4 w-4 transition-transform duration-200 ease-out group-hover/cta:translate-x-1"
                  aria-hidden="true"
                />
              </button>
            </div>
          </div>
        ) : null}

        {step === 3 ? (
          <div className="space-y-3">
            {kycSlots.map((slot) => {
              const state = files[slot.key];
              return (
                <div
                  key={slot.key}
                  className="rounded-xl border border-dashed border-zinc-300 bg-zinc-50/70 p-3.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label
                      htmlFor={slot.key}
                      className="text-xs font-semibold text-zinc-800"
                    >
                      {slot.label}
                    </label>
                    {state.file ? (
                      <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold text-emerald-800">
                        Ready ({Math.ceil(state.file.size / 1024)} KB)
                      </span>
                    ) : state.error ? (
                      <span className="rounded-full bg-red-100 px-2 py-0.5 text-[10px] font-semibold text-red-800">
                        Invalid
                      </span>
                    ) : (
                      <span className="rounded-full bg-zinc-200 px-2 py-0.5 text-[10px] font-semibold text-zinc-600">
                        {slot.required ? "Required" : "Optional"}
                      </span>
                    )}
                  </div>

                  <div className="mt-2 flex items-center gap-2.5">
                    <Upload
                      className="h-4 w-4 shrink-0 text-zinc-400"
                      aria-hidden="true"
                    />
                    <input
                      id={slot.key}
                      type="file"
                      accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                      onChange={(e) =>
                        handleFilePick(slot.key, e.target.files?.[0] ?? null)
                      }
                      className="w-full cursor-pointer py-1 text-xs text-zinc-700 file:mr-2.5 file:cursor-pointer file:rounded-full file:border file:border-zinc-200 file:bg-white file:px-3 file:py-1 file:text-xs file:font-medium file:text-zinc-900 hover:file:bg-zinc-50"
                    />
                  </div>

                  {state.file ? (
                    <p className="mt-1 truncate text-[11px] text-zinc-500">
                      Selected: {state.file.name}
                    </p>
                  ) : null}
                  {state.error ? (
                    <p className="mt-1 text-xs font-medium text-red-600">
                      {state.error}
                    </p>
                  ) : null}
                </div>
              );
            })}

            <div className="grid grid-cols-2 gap-3 pt-1">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="btn-tactile group/back inline-flex h-11 cursor-pointer items-center justify-center gap-1.5 rounded-full border border-zinc-200 bg-white px-4 text-sm font-medium text-zinc-700 hover:border-zinc-300 hover:bg-zinc-50"
              >
                <ArrowLeft
                  className="h-4 w-4 transition-transform duration-200 ease-out group-hover/back:-translate-x-1"
                  aria-hidden="true"
                />
                <span>Back</span>
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="btn-shimmer group/cta inline-flex h-11 cursor-pointer items-center justify-center gap-1.5 rounded-full bg-zinc-950 px-4 text-sm font-medium text-white shadow-xs hover:bg-zinc-800 hover:shadow-[0_10px_22px_-8px_rgba(24,20,18,0.38)] disabled:pointer-events-none disabled:opacity-50"
              >
                <span>
                  {isSubmitting ? "Submitting..." : "Submit KYC"}
                </span>
                <ArrowRight
                  className="h-4 w-4 transition-transform duration-200 ease-out group-hover/cta:translate-x-1"
                  aria-hidden="true"
                />
              </button>
            </div>
          </div>
        ) : null}
      </form>

      <p className="text-center text-xs text-zinc-500">
        Already have an agency account?{" "}
        <Link
          href="/login?callbackUrl=%2Fbroker"
          className="font-medium text-zinc-950 underline underline-offset-4 hover:text-zinc-600"
        >
          Agent Sign In
        </Link>
      </p>
    </div>
  );
}
