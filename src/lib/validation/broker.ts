import { z } from "zod";
import { indianPhoneSchema } from "./booking";

export const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

export const gstNumberSchema = z
  .string()
  .trim()
  .toUpperCase()
  .regex(
    /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/,
    "Enter a valid 15-character GSTIN (e.g. 27AABCA4921K1Z5)",
  );

export const panNumberSchema = z
  .string()
  .trim()
  .toUpperCase()
  .regex(
    /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/,
    "Enter a valid 10-character PAN (e.g. AABCA4921K)",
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
  gstNumber: gstNumberSchema,
  panNumber: panNumberSchema,
  address: z
    .string()
    .trim()
    .min(10, "Enter complete registered office address")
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

