export interface GatewayOrderRequest {
  amountPaise: number;
  receipt: string;
  notes?: Record<string, string>;
}

export interface GatewayOrderResult {
  gatewayName: string;
  orderId: string;
  amountPaise: number;
  currency: string;
  publicKeyId: string;
}

export interface GatewaySignaturePayload {
  orderId: string;
  paymentId: string;
  signature: string;
}

export interface GatewayRefundRequest {
  paymentId: string;
  amountPaise: number;
  receipt: string;
  notes?: Record<string, string>;
}

export interface GatewayRefundResult {
  refundId: string;
  status: "pending" | "processed" | "failed";
}

export interface PaymentGateway {
  readonly name: string;
  createOrder(input: GatewayOrderRequest): Promise<GatewayOrderResult>;
  verifyCheckoutSignature(payload: GatewaySignaturePayload): boolean;
  verifyWebhookSignature(rawBody: string, signature: string): boolean;
  initiateRefund(input: GatewayRefundRequest): Promise<GatewayRefundResult>;
}

