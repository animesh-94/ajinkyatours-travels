import crypto from "node:crypto";
import Razorpay from "razorpay";
import type {
  GatewayOrderRequest,
  GatewayOrderResult,
  GatewayRefundRequest,
  GatewayRefundResult,
  GatewaySignaturePayload,
  PaymentGateway,
} from "./gateway";

function getRazorpayCredentials(): {
  keyId: string;
  keySecret: string;
  webhookSecret: string;
} {
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET ?? "";
  if (!keyId || !keySecret) {
    throw new Error(
      "Razorpay test credentials (RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET) are not configured",
    );
  }
  return { keyId, keySecret, webhookSecret };
}

export class RazorpayGateway implements PaymentGateway {
  readonly name = "razorpay";

  async createOrder(input: GatewayOrderRequest): Promise<GatewayOrderResult> {
    const { keyId, keySecret } = getRazorpayCredentials();
    const client = new Razorpay({
      key_id: keyId,
      key_secret: keySecret,
    });

    const hasTransfers = Array.isArray(input.transfers) && input.transfers.length > 0;

    // Razorpay Route: attach instant transfers directly on the Order with on_hold: false
    // so broker commission settles immediately on payment capture with zero money held up.
    const orderPayload = hasTransfers
      ? {
          amount: input.amountPaise,
          currency: "INR",
          receipt: input.receipt.slice(0, 40),
          notes: input.notes,
          transfers: (input.transfers ?? []).map((t) => ({
            account: t.account,
            amount: t.amountPaise,
            currency: t.currency ?? "INR",
            on_hold: false,
            notes: t.notes,
          })),
        }
      : {
          amount: input.amountPaise,
          currency: "INR",
          receipt: input.receipt.slice(0, 40),
          notes: input.notes,
        };

    const order = await client.orders.create(orderPayload);
    const orderWithTransfers = order as typeof order & {
      transfers?: Array<{ id?: string }>;
    };
    const routeTransferIds = Array.isArray(orderWithTransfers.transfers)
      ? orderWithTransfers.transfers
          .map((t) => t.id)
          .filter((id): id is string => typeof id === "string" && id.length > 0)
      : undefined;

    return {
      gatewayName: this.name,
      orderId: order.id,
      amountPaise: Number(order.amount),
      currency: order.currency,
      publicKeyId: keyId,
      routeTransferIds,
    };
  }

  verifyCheckoutSignature(payload: GatewaySignaturePayload): boolean {
    const { keySecret } = getRazorpayCredentials();
    const expected = crypto
      .createHmac("sha256", keySecret)
      .update(`${payload.orderId}|${payload.paymentId}`)
      .digest("hex");

    const actualBuf = Buffer.from(payload.signature, "utf8");
    const expectedBuf = Buffer.from(expected, "utf8");
    if (actualBuf.length !== expectedBuf.length) return false;
    return crypto.timingSafeEqual(actualBuf, expectedBuf);
  }

  verifyWebhookSignature(rawBody: string, signature: string): boolean {
    const { webhookSecret } = getRazorpayCredentials();
    if (!webhookSecret) return false;
    const expected = crypto
      .createHmac("sha256", webhookSecret)
      .update(rawBody)
      .digest("hex");

    const actualBuf = Buffer.from(signature, "utf8");
    const expectedBuf = Buffer.from(expected, "utf8");
    if (actualBuf.length !== expectedBuf.length) return false;
    return crypto.timingSafeEqual(actualBuf, expectedBuf);
  }

  async initiateRefund(
    input: GatewayRefundRequest,
  ): Promise<GatewayRefundResult> {
    const { keyId, keySecret } = getRazorpayCredentials();
    const client = new Razorpay({
      key_id: keyId,
      key_secret: keySecret,
    });

    const refund = await client.payments.refund(input.paymentId, {
      amount: input.amountPaise,
      receipt: input.receipt.slice(0, 40),
      notes: input.notes,
    });

    return {
      refundId: refund.id,
      status: refund.status,
    };
  }
}

export interface CreateLinkedAccountInput {
  agencyName: string;
  contactName: string;
  email: string;
  phone: string;
  panNumber: string;
  gstNumber?: string | null;
  referenceId: string;
  bankAccountHolder: string;
  bankAccountNumber: string;
  bankIfsc: string;
}

export interface CreateLinkedAccountResult {
  accountId: string;
  status: string;
}

/**
 * Provisions a Razorpay Route Linked Account (v2 Accounts API) for a broker so
 * fixed ₹500 commission transfers settle directly to their bank account with zero hold.
 */
export async function createRazorpayLinkedAccount(
  input: CreateLinkedAccountInput,
): Promise<CreateLinkedAccountResult> {
  const { keyId, keySecret } = getRazorpayCredentials();
  const authHeader = Buffer.from(`${keyId}:${keySecret}`, "utf8").toString(
    "base64",
  );

  const normalizedPhone = input.phone.replace(/\D/g, "").slice(-10);

  const res = await fetch("https://api.razorpay.com/v2/accounts", {
    method: "POST",
    headers: {
      Authorization: `Basic ${authHeader}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      email: input.email,
      phone: normalizedPhone,
      type: "route",
      reference_id: input.referenceId.slice(0, 40),
      legal_business_name: input.agencyName,
      business_type: "proprietorship",
      contact_name: input.contactName,
      profile: {
        category: "tours_and_travel",
        subcategory: "travel_agency",
      },
      legal_info: {
        pan: input.panNumber.toUpperCase(),
        ...(input.gstNumber ? { gst: input.gstNumber.toUpperCase() } : {}),
      },
      notes: {
        bank_account_holder: input.bankAccountHolder,
        bank_ifsc: input.bankIfsc.toUpperCase(),
      },
    }),
  });

  const data = (await res.json().catch(() => ({}))) as {
    id?: string;
    status?: string;
    error?: { description?: string; reason?: string };
  };

  if (!res.ok || !data.id) {
    throw new Error(
      data.error?.description ??
        data.error?.reason ??
        `Razorpay Route account creation failed (HTTP ${res.status}). Ensure Route is enabled on your Razorpay account.`,
    );
  }

  return {
    accountId: data.id,
    status: data.status ?? "created",
  };
}

export function getPaymentGateway(): PaymentGateway {
  return new RazorpayGateway();
}

