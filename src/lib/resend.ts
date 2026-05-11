import "server-only";

import { Resend } from "resend";

type SendTransactionalEmailInput = {
  to: string | string[];
  subject: string;
  html: string;
};

type EmailResult =
  | {
      sent: true;
      skipped: false;
      data: unknown;
    }
  | {
      sent: false;
      skipped: true;
      reason: string;
    }
  | {
      sent: false;
      skipped: false;
      error: unknown;
    };

function getRecipients(to: string | string[]) {
  const recipients = Array.isArray(to) ? to : [to];

  return recipients.map((recipient) => recipient.trim()).filter(Boolean);
}

export async function sendTransactionalEmail({
  to,
  subject,
  html,
}: SendTransactionalEmailInput): Promise<EmailResult> {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.RESEND_FROM_EMAIL;
  const recipients = getRecipients(to);

  if (!apiKey) {
    console.warn("Skipping email because RESEND_API_KEY is missing.");

    return {
      sent: false,
      skipped: true,
      reason: "Missing RESEND_API_KEY",
    };
  }

  if (!from) {
    console.warn("Skipping email because RESEND_FROM_EMAIL is missing.");

    return {
      sent: false,
      skipped: true,
      reason: "Missing RESEND_FROM_EMAIL",
    };
  }

  if (recipients.length === 0) {
    console.warn("Skipping email because there are no recipients.");

    return {
      sent: false,
      skipped: true,
      reason: "No recipients",
    };
  }

  try {
    const resend = new Resend(apiKey);

    const { data, error } = await resend.emails.send({
      from,
      to: recipients,
      subject,
      html,
    });

    if (error) {
      console.error("Resend email error:", error);

      return {
        sent: false,
        skipped: false,
        error,
      };
    }

    return {
      sent: true,
      skipped: false,
      data,
    };
  } catch (error) {
    console.error("Failed to send email:", error);

    return {
      sent: false,
      skipped: false,
      error,
    };
  }
}