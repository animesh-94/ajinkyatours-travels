import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  computeBrokerCommission,
  computeBrokerWalletPayable,
  resolveEffectiveCommissionBps,
} from "@/lib/broker/commission";
import { validateKycFile } from "@/lib/storage/file-storage";
import { LocalFileStorage } from "@/lib/storage/local-storage";
import { sanitizeStorageKey } from "@/lib/storage/supabase-storage";
import { brokerRegisterFieldsSchema } from "@/lib/validation/broker";

describe("Phase 3 broker commission & KYC storage", () => {
  it("computes integer-paise commission and wholesale net from override or default", () => {
    expect(resolveEffectiveCommissionBps(null, 800)).toBe(800);
    expect(resolveEffectiveCommissionBps(1000, 800)).toBe(1000);

    const calc = computeBrokerCommission(300000, 800); // Rs 3,000 * 8% = Rs 240
    expect(calc.commissionPaise).toBe(24000);
    expect(calc.wholesaleNetPaise).toBe(276000);

    // Retail total Rs 3,150 (3000 + 5% GST 150) - commission Rs 240 = Rs 2,910 wallet debit
    expect(computeBrokerWalletPayable(315000, calc.commissionPaise)).toBe(291000);
  });

  it("validates GSTIN, PAN, and agency details with Zod", () => {
    const ok = brokerRegisterFieldsSchema.safeParse({
      agencyName: "Sahyadri Yatra Services",
      contactPerson: "Rajesh Kulkarni",
      phone: "9822045123",
      email: "desk@sahyadriyatra.in",
      password: "Password123",
      gstNumber: "27aabca4921k1z5",
      panNumber: "aabca4921k",
      address: "Shop 12, Tilak Road, Sadashiv Peth, Pune 411030",
    });
    expect(ok.success).toBe(true);
    if (ok.success) {
      expect(ok.data.gstNumber).toBe("27AABCA4921K1Z5");
      expect(ok.data.panNumber).toBe("AABCA4921K");
    }

    const badPan = brokerRegisterFieldsSchema.safeParse({
      agencyName: "Sahyadri Yatra",
      contactPerson: "Rajesh",
      phone: "9822045123",
      email: "desk@sahyadriyatra.in",
      password: "Password123",
      gstNumber: "27AABCA4921K1Z5",
      panNumber: "INVALID",
      address: "Shop 12, Tilak Road, Pune 411030",
    });
    expect(badPan.success).toBe(false);
  });

  it("rejects spoofed MIME types and oversized KYC uploads via magic bytes", () => {
    const pdfBytes = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d]);
    const validPdf = validateKycFile(
      { name: "pan.pdf", type: "application/pdf", size: 1024 },
      pdfBytes,
    );
    expect(validPdf.ok).toBe(true);

    const fakePdf = validateKycFile(
      { name: "fake.pdf", type: "application/pdf", size: 1024 },
      new Uint8Array([0x4d, 0x5a, 0x90, 0x00]),
    );
    expect(fakePdf.ok).toBe(false);

    const tooBig = validateKycFile(
      { name: "big.png", type: "image/png", size: 6 * 1024 * 1024 },
      new Uint8Array([0x89, 0x50, 0x4e, 0x47]),
    );
    expect(tooBig.ok).toBe(false);
  });

  it("blocks path traversal in LocalFileStorage and SupabaseFileStorage keys", async () => {
    const dir = path.join(os.tmpdir(), "ajinkya-kyc-test");
    const storage = new LocalFileStorage(dir);
    await expect(
      storage.putObject("../escape.pdf", new Uint8Array([1, 2, 3, 4]), "application/pdf"),
    ).rejects.toThrow(/Invalid storage key/);

    expect(() => sanitizeStorageKey("../escape.pdf")).toThrow(
      /Invalid storage key/,
    );
    expect(sanitizeStorageKey("broker-1/pan card.pdf")).toBe(
      "broker-1/pan%20card.pdf",
    );
  });
});

