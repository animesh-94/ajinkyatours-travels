import * as Sentry from "@sentry/nextjs";

export type LogLevel = "info" | "warn" | "error";

export interface LogContext {
  route?: string;
  pnr?: string;
  tripId?: string;
  holdToken?: string;
  orderId?: string;
  paymentId?: string;
  refundId?: string;
  channel?: string;
  durationMs?: number;
  [key: string]: unknown;
}

function serializeError(err: unknown): {
  message: string;
  stack?: string;
  name?: string;
} {
  if (err instanceof Error) {
    return {
      name: err.name,
      message: err.message,
      stack: err.stack,
    };
  }
  return {
    message: typeof err === "string" ? err : "Unknown error",
  };
}

function emit(
  level: LogLevel,
  event: string,
  context: LogContext = {},
  err?: unknown,
) {
  const payload = {
    timestamp: new Date().toISOString(),
    level,
    service: "ajinkya-tours",
    event,
    ...context,
    ...(err !== undefined ? { error: serializeError(err) } : {}),
  };

  const line = JSON.stringify(payload);
  if (level === "error") {
    console.error(line);
  } else if (level === "warn") {
    console.warn(line);
  } else {
    process.stdout.write(`${line}\n`);
  }
}

export function logInfo(event: string, context?: LogContext) {
  emit("info", event, context);
}

export function logWarn(event: string, context?: LogContext) {
  emit("warn", event, context);
}

export function logError(
  event: string,
  err: unknown,
  context: LogContext = {},
) {
  emit("error", event, context, err);

  Sentry.withScope((scope) => {
    scope.setTag("event", event);
    if (context.route) scope.setTag("route", context.route);
    if (context.pnr) scope.setTag("pnr", context.pnr);
    if (context.tripId) scope.setTag("tripId", context.tripId);
    if (context.orderId) scope.setTag("orderId", context.orderId);
    if (context.refundId) scope.setTag("refundId", context.refundId);
    scope.setContext("details", context);

    if (err instanceof Error) {
      Sentry.captureException(err);
    } else {
      Sentry.captureMessage(`${event}: ${serializeError(err).message}`, "error");
    }
  });
}

export async function pingHeartbeat(
  heartbeatUrl: string | undefined,
  status: "ok" | "fail",
) {
  if (!heartbeatUrl) return;
  const target =
    status === "fail"
      ? `${heartbeatUrl.replace(/\/+$/, "")}/fail`
      : heartbeatUrl;

  try {
    await fetch(target, {
      method: "GET",
      signal: AbortSignal.timeout(3000),
      cache: "no-store",
    });
  } catch (err) {
    emit("warn", "cron_heartbeat_failed", { target }, err);
  }
}

