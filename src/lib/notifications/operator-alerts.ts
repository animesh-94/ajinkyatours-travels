import { Resend } from "resend";
import { SITE_CONFIG } from "@/config/site";
import { type LogContext, logError, logInfo, logWarn } from "@/lib/logger";
import { isSmtpConfigured, sendRawSmtpEmail } from "./smtp-notifier";

export interface OperatorAlertInput {
  event: string;
  subject: string;
  message: string;
  err?: unknown;
  context?: LogContext;
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

/**
 * Emits a structured error/Sentry report and dispatches a direct alert email to
 * the operator (never via `notificationOutbox` so failed outbox jobs cannot loop).
 * Prefers Hostinger SMTP when configured, with Resend as fallback.
 */
export async function notifyOperatorAlert({
  event,
  subject,
  message,
  err,
  context = {},
}: OperatorAlertInput): Promise<void> {
  logError(event, err ?? new Error(message), context);

  const to =
    process.env.OPERATOR_ALERT_EMAIL?.trim() || SITE_CONFIG.supportEmail;
  const contextJson = JSON.stringify(context, null, 2);
  const fullSubject = `[ALERT · ${SITE_CONFIG.brandName}] ${subject}`;

  const text = [
    subject,
    "",
    message,
    "",
    "Context:",
    contextJson,
    "",
    `Timestamp: ${new Date().toISOString()}`,
  ].join("\n");

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 640px; margin: 0 auto; color: #1c1917;">
      <h2 style="color: #991b1b; margin-bottom: 8px;">${escapeHtml(subject)}</h2>
      <p style="margin-top: 0; line-height: 1.5;">${escapeHtml(message)}</p>
      <p style="font-size: 12px; color: #57534e; margin-bottom: 6px;">Event: <code>${escapeHtml(event)}</code></p>
      <pre style="background: #f5f5f4; padding: 12px; border-radius: 6px; font-size: 12px; overflow-x: auto;">${escapeHtml(contextJson)}</pre>
      <p style="font-size: 12px; color: #78716c;">Timestamp: ${escapeHtml(new Date().toISOString())}</p>
    </div>
  `;

  if (isSmtpConfigured()) {
    const res = await sendRawSmtpEmail({
      to,
      subject: fullSubject,
      text,
      html,
    });
    if (res.ok) {
      logInfo("operator_alert_email_sent", {
        event,
        to,
        provider: "smtp",
        ...context,
      });
    } else {
      logWarn("operator_alert_email_failed", {
        event,
        to,
        provider: "smtp",
        smtpError: res.error,
        ...context,
      });
    }
    return;
  }

  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    logWarn("operator_alert_skipped_no_email_provider", { event, ...context });
    return;
  }

  const from =
    process.env.RESEND_FROM_EMAIL ??
    `${SITE_CONFIG.brandName} Alerts <${SITE_CONFIG.supportEmail}>`;

  try {
    const resend = new Resend(apiKey);
    const { error } = await resend.emails.send({
      from,
      to,
      subject: fullSubject,
      text,
      html,
    });

    if (error) {
      logWarn("operator_alert_email_failed", {
        event,
        to,
        resendError: error.message,
        ...context,
      });
      return;
    }

    logInfo("operator_alert_email_sent", {
      event,
      to,
      provider: "resend",
      ...context,
    });
  } catch (sendErr) {
    logWarn("operator_alert_email_exception", {
      event,
      to,
      sendError: sendErr instanceof Error ? sendErr.message : "Unknown error",
      ...context,
    });
  }
}
