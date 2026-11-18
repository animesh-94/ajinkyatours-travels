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

    const order = await client.orders.create({
      amount: input.amountPaise,
      currency: "INR",
      receipt: input.receipt.slice(0, 40),
      notes: input.notes,
    });

    return {
      gatewayName: this.name,
      orderId: order.id,
      amountPaise: Number(order.amount),
      currency: order.currency,
      publicKeyId: keyId,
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

export function getPaymentGateway(): PaymentGateway {
  return new RazorpayGateway();
}

