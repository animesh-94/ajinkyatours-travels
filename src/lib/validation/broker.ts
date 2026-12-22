import { z } from "zod";
import { indianPhoneSchema } from "./booking";

export const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

export const aadhaarNumberSchema = z
  .string()
  .trim()
  .transform((val) => val.replace(/[\s-]+/g, ""))
  .refine(
    (val) => /^[2-9][0-9]{11}$/.test(val),
    "Enter a valid 12-digit Aadhaar number",
  );

export const bankIfscSchema = z
  .string()
  .trim()
  .toUpperCase()
  .regex(
    /^[A-Z]{4}0[A-Z0-9]{6}$/,
    "Enter a valid 11-character IFSC code (e.g. HDFC0001234)",
  );

export const bankAccountNumberSchema = z
  .string()
  .trim()
  .transform((val) => val.replace(/\s+/g, ""))
  .refine(
    (val) => /^[0-9]{9,18}$/.test(val),
    "Enter a valid bank account number (9 to 18 digits)",
  );

export const brokerRegisterFieldsSchema = z.object({
  agencyName: z
    .string()
    .trim()
    .min(3, "Agency name must be at least 3 characters")
    .max(120),
  contactPerson: z
    .string()
    .trim()
    .min(2, "Contact person name is required")
    .max(80),
  phone: indianPhoneSchema,
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email("Enter a valid business email address"),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(100),
  aadhaarNumber: aadhaarNumberSchema,
  bankAccountHolder: z
    .string()
    .trim()
    .min(2, "Bank account holder name is required")
    .max(120),
  bankAccountNumber: bankAccountNumberSchema,
  bankIfsc: bankIfscSchema,
  address: z
    .string()
    .trim()
    .min(10, "Enter complete office or residential address")
    .max(300),
});

export const brokerWalletTopupRequestSchema = z.object({
  amountPaise: z
    .number()
    .int()
    .min(10000, "Minimum top-up is Rs. 100")
    .max(50000000, "Maximum single top-up request is Rs. 5,00,000"),
  paymentMethod: z.enum(["UPI", "NEFT", "IMPS", "RTGS"]),
  utrReference: z
    .string()
    .trim()
    .min(6, "Enter a valid UTR / transaction reference (min 6 characters)")
    .max(64),
  note: z.string().trim().max(240).optional(),
});

export type LoginInput = z.infer<typeof loginSchema>;
export type BrokerRegisterFieldsInput = z.infer<
  typeof brokerRegisterFieldsSchema
>;
export type BrokerWalletTopupRequestInput = z.infer<
  typeof brokerWalletTopupRequestSchema
>;

