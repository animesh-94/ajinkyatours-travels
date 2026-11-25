export interface GatewayRouteTransfer {
  /** Razorpay Route Linked Account ID (e.g. acc_xxxxxxxxxxxxxx) */
  account: string;
  /** Split transfer amount in paise (e.g. 50000 = ₹500) */
  amountPaise: number;
  currency?: string;
  notes?: Record<string, string>;
}

export interface GatewayOrderRequest {
  amountPaise: number;
  receipt: string;
  notes?: Record<string, string>;
  /**
   * Optional Razorpay Route transfers attached directly to the order.
   * Always settled immediately (on_hold: false) with zero settlement hold.
   */
  transfers?: GatewayRouteTransfer[];
}

export interface GatewayOrderResult {
  gatewayName: string;
  orderId: string;
  amountPaise: number;
  currency: string;
  publicKeyId: string;
  routeTransferIds?: string[];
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

