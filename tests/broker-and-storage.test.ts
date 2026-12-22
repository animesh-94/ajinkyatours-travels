import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  computeBrokerCommission,
  computeBrokerWalletPayable,
  generateBrokerCode5Char,
  resolveEffectiveCommissionBps,
} from "@/lib/broker/commission";
import { validateKycFile } from "@/lib/storage/file-storage";
import { LocalFileStorage } from "@/lib/storage/local-storage";
import { sanitizeStorageKey } from "@/lib/storage/supabase-storage";
import {
  provisionBrokerRouteAccountSchema,
  updateBrokerRouteAccountSchema,
} from "@/lib/validation/admin";
import { brokerRegisterFieldsSchema } from "@/lib/validation/broker";

describe("Phase 3 broker commission & KYC storage", () => {
  it("computes fixed Rs. 500 commission, wallet payable, and 5-char broker code", () => {
    expect(resolveEffectiveCommissionBps(null, 800)).toBe(800);
    expect(resolveEffectiveCommissionBps(1000, 800)).toBe(1000);

    const code = generateBrokerCode5Char();
    expect(code).toMatch(/^[A-Z0-9]{5}$/);

    const calc = computeBrokerCommission(300000, 800); // Fixed Rs 500 (50000 paise)
    expect(calc.commissionPaise).toBe(50000);
    expect(calc.wholesaleNetPaise).toBe(250000);

    // Retail total Rs 3,150 - fixed commission Rs 500 = Rs 2,650 wallet debit
    expect(computeBrokerWalletPayable(315000, calc.commissionPaise)).toBe(265000);
  });

  it("validates Aadhaar number, bank details, and agency info with Zod", () => {
    const ok = brokerRegisterFieldsSchema.safeParse({
      agencyName: "Sahyadri Yatra Services",
      contactPerson: "Rajesh Kulkarni",
      phone: "9822045123",
      email: "desk@sahyadriyatra.in",
      password: "Password123",
      aadhaarNumber: "4512 8890 1234",
      bankAccountHolder: "Sahyadri Yatra Services",
      bankAccountNumber: "50100234567890",
      bankIfsc: "hdfc0001234",
      address: "Shop 12, Gokhale Road North, Dadar West, Mumbai 400028",
    });
    expect(ok.success).toBe(true);
    if (ok.success) {
      expect(ok.data.aadhaarNumber).toBe("451288901234");
      expect(ok.data.bankIfsc).toBe("HDFC0001234");
    }

    const badAadhaar = brokerRegisterFieldsSchema.safeParse({
      agencyName: "Sahyadri Yatra",
      contactPerson: "Rajesh",
      phone: "9822045123",
      email: "desk@sahyadriyatra.in",
      password: "Password123",
      aadhaarNumber: "12345",
      bankAccountHolder: "Sahyadri Yatra",
      bankAccountNumber: "50100234567890",
      bankIfsc: "HDFC0001234",
      address: "Shop 12, Gokhale Road North, Dadar West, Mumbai 400028",
    });
    expect(badAadhaar.success).toBe(false);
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

  it("validates Razorpay Route linked account IDs and IFSC codes", () => {
    const validLink = updateBrokerRouteAccountSchema.safeParse({
      brokerId: "11111111-1111-4111-8111-111111111111",
      razorpayAccountId: "acc_N9x8K2pL4mQ1wR",
      bankAccountHolder: "Sahyadri Yatra Services",
      bankAccountNumber: "50100234567890",
      bankIfsc: "HDFC0001234",
    });
    expect(validLink.success).toBe(true);

    const invalidPrefix = updateBrokerRouteAccountSchema.safeParse({
      brokerId: "11111111-1111-4111-8111-111111111111",
      razorpayAccountId: "cust_1234567890",
    });
    expect(invalidPrefix.success).toBe(false);

    const validProvision = provisionBrokerRouteAccountSchema.safeParse({
      brokerId: "11111111-1111-4111-8111-111111111111",
      bankAccountHolder: "Sahyadri Yatra Services",
      bankAccountNumber: "50100234567890",
      bankIfsc: "SBIN0004321",
    });
    expect(validProvision.success).toBe(true);

    const badIfsc = provisionBrokerRouteAccountSchema.safeParse({
      brokerId: "11111111-1111-4111-8111-111111111111",
      bankAccountHolder: "Sahyadri Yatra Services",
      bankAccountNumber: "50100234567890",
      bankIfsc: "INVALID",
    });
    expect(badIfsc.success).toBe(false);
  });
});

