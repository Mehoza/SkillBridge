import "server-only";

import { sendTransactionalEmail } from "@/lib/resend";

type TutoringRequestEmailInput = {
  contactName: string;
  contactEmail: string;
  contactPhone?: string | null;
  studentName?: string | null;
  studentAgeBand?: string | null;
  categoryName?: string | null;
  level?: string | null;
  learningGoal: string;
  preferredDays?: string | null;
  preferredTimes?: string | null;
  budget?: number | null;
  currency: string;
};

type ProjectRequestEmailInput = {
  contactName: string;
  contactEmail: string;
  contactPhone?: string | null;
  categoryName?: string | null;
  title: string;
  description: string;
  budgetMin?: number | null;
  budgetMax?: number | null;
  currency: string;
  deadline?: string | null;
  referenceLinks?: string[];
};

type PaymentLinkEmailInput = {
  contactName: string;
  contactEmail: string;
  title: string;
  description: string;
  amount: number;
  currency: string;
  checkoutUrl: string;
};

type StatusUpdateEmailInput = {
  contactName: string;
  contactEmail: string;
  requestType: "Tutoring request" | "Project request";
  title: string;
  status: string;
  statusMessage: string;
  dashboardPath: string;
};

function getAppUrl() {
  return process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
}

function getAdminNotificationEmails() {
  return (process.env.ADMIN_NOTIFICATION_EMAIL || "")
    .split(",")
    .map((email) => email.trim())
    .filter(Boolean);
}

function escapeHtml(value: string | number | null | undefined) {
  if (value === null || typeof value === "undefined") {
    return "";
  }

  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function withLineBreaks(value: string | null | undefined) {
  return escapeHtml(value).replace(/\r?\n/g, "<br />");
}

function row(label: string, value: string | number | null | undefined) {
  if (value === null || typeof value === "undefined" || value === "") {
    return "";
  }

  return `
    <tr>
      <td style="padding: 8px 0; color: #64748b; width: 160px; vertical-align: top; font-size: 14px;">
        ${escapeHtml(label)}
      </td>
      <td style="padding: 8px 0; color: #0f172a; vertical-align: top; font-size: 14px;">
        ${escapeHtml(value)}
      </td>
    </tr>
  `;
}

function renderShell(title: string, body: string) {
  return `
    <!doctype html>
    <html>
      <body style="margin: 0; padding: 0; background: #f8fafc; font-family: Arial, sans-serif;">
        <table role="presentation" width="100%" style="background: #f8fafc; padding: 32px 16px;">
          <tr>
            <td align="center">
              <table role="presentation" width="100%" style="max-width: 640px; background: #ffffff; border-radius: 18px; padding: 32px; border: 1px solid #e2e8f0;">
                <tr>
                  <td>
                    <p style="margin: 0 0 12px; color: #2563eb; font-size: 13px; text-transform: uppercase; letter-spacing: 0.08em; font-weight: 700;">
                      SkillBridge
                    </p>

                    <h1 style="margin: 0 0 20px; color: #0f172a; font-size: 28px; line-height: 1.2;">
                      ${escapeHtml(title)}
                    </h1>

                    ${body}

                    <p style="margin-top: 32px; color: #94a3b8; font-size: 13px; line-height: 1.6;">
                      This is an automated email from SkillBridge.
                    </p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </body>
    </html>
  `;
}

function formatBudget(amount: number | null | undefined, currency: string) {
  if (typeof amount !== "number") {
    return null;
  }

  return `${currency} ${amount}`;
}

function formatProjectBudget(input: ProjectRequestEmailInput) {
  const hasMin = typeof input.budgetMin === "number";
  const hasMax = typeof input.budgetMax === "number";

  if (hasMin && hasMax) {
    return `${input.currency} ${input.budgetMin} - ${input.budgetMax}`;
  }

  if (hasMin) {
    return `From ${input.currency} ${input.budgetMin}`;
  }

  if (hasMax) {
    return `Up to ${input.currency} ${input.budgetMax}`;
  }

  return "Not provided";
}

function formatStatus(status: string) {
  return status.replaceAll("_", " ");
}

export async function sendTutoringRequestNotifications(
  input: TutoringRequestEmailInput
) {
  const appUrl = getAppUrl();
  const adminEmails = getAdminNotificationEmails();
  const categoryName = input.categoryName || "Tutoring";
  const budget = formatBudget(input.budget, input.currency);

  const clientHtml = renderShell(
    "We received your tutoring request.",
    `
      <p style="margin: 0 0 20px; color: #334155; font-size: 16px; line-height: 1.6;">
        Hi ${escapeHtml(input.contactName)}, thanks for submitting your tutoring request.
        Our team will review your learning goal and match you with the right available tutor.
      </p>

      <table role="presentation" width="100%" style="border-top: 1px solid #e2e8f0; border-bottom: 1px solid #e2e8f0; padding: 12px 0;">
        ${row("Category", categoryName)}
        ${row("Level", input.level)}
        ${row("Preferred days", input.preferredDays)}
        ${row("Preferred times", input.preferredTimes)}
        ${row("Budget", budget)}
      </table>

      <p style="margin: 20px 0 0; color: #334155; font-size: 16px; line-height: 1.6;">
        <strong>Your goal:</strong><br />
        ${withLineBreaks(input.learningGoal)}
      </p>
    `
  );

  const adminHtml = renderShell(
    "New tutoring request received.",
    `
      <p style="margin: 0 0 20px; color: #334155; font-size: 16px; line-height: 1.6;">
        A new tutoring request was submitted. Review it in the admin dashboard.
      </p>

      <table role="presentation" width="100%" style="border-top: 1px solid #e2e8f0; border-bottom: 1px solid #e2e8f0; padding: 12px 0;">
        ${row("Client", input.contactName)}
        ${row("Email", input.contactEmail)}
        ${row("Phone", input.contactPhone)}
        ${row("Student", input.studentName)}
        ${row("Age / grade", input.studentAgeBand)}
        ${row("Category", categoryName)}
        ${row("Level", input.level)}
        ${row("Preferred days", input.preferredDays)}
        ${row("Preferred times", input.preferredTimes)}
        ${row("Budget", budget)}
      </table>

      <p style="margin: 20px 0; color: #334155; font-size: 16px; line-height: 1.6;">
        <strong>Learning goal:</strong><br />
        ${withLineBreaks(input.learningGoal)}
      </p>

      <p style="margin: 24px 0 0;">
        <a href="${escapeHtml(
          `${appUrl}/admin/tutoring-requests`
        )}" style="display: inline-block; background: #0f172a; color: #ffffff; text-decoration: none; padding: 12px 16px; border-radius: 8px;">
          View tutoring requests
        </a>
      </p>
    `
  );

  const jobs = [
    sendTransactionalEmail({
      to: input.contactEmail,
      subject: "We received your tutoring request",
      html: clientHtml,
    }),
  ];

  if (adminEmails.length > 0) {
    jobs.push(
      sendTransactionalEmail({
        to: adminEmails,
        subject: `New tutoring request: ${categoryName}`,
        html: adminHtml,
      })
    );
  }

  await Promise.allSettled(jobs);
}

export async function sendProjectRequestNotifications(
  input: ProjectRequestEmailInput
) {
  const appUrl = getAppUrl();
  const adminEmails = getAdminNotificationEmails();
  const categoryName = input.categoryName || "Project";
  const budget = formatProjectBudget(input);

  const references =
    input.referenceLinks && input.referenceLinks.length > 0
      ? `
        <div style="margin-top: 20px;">
          <p style="margin: 0 0 8px; color: #334155; font-size: 16px; font-weight: bold;">
            Reference links:
          </p>
          <ul style="margin: 0; padding-left: 20px; color: #334155;">
            ${input.referenceLinks
              .map((url) => `<li>${escapeHtml(url)}</li>`)
              .join("")}
          </ul>
        </div>
      `
      : "";

  const clientHtml = renderShell(
    "We received your project request.",
    `
      <p style="margin: 0 0 20px; color: #334155; font-size: 16px; line-height: 1.6;">
        Hi ${escapeHtml(input.contactName)}, thanks for submitting your project request.
        Our team will review the scope and contact you with the next step.
      </p>

      <table role="presentation" width="100%" style="border-top: 1px solid #e2e8f0; border-bottom: 1px solid #e2e8f0; padding: 12px 0;">
        ${row("Category", categoryName)}
        ${row("Project", input.title)}
        ${row("Budget", budget)}
        ${row("Deadline", input.deadline)}
      </table>

      <p style="margin: 20px 0 0; color: #334155; font-size: 16px; line-height: 1.6;">
        <strong>Project description:</strong><br />
        ${withLineBreaks(input.description)}
      </p>
    `
  );

  const adminHtml = renderShell(
    "New project request received.",
    `
      <p style="margin: 0 0 20px; color: #334155; font-size: 16px; line-height: 1.6;">
        A new freelance project request was submitted. Review it in the admin dashboard.
      </p>

      <table role="presentation" width="100%" style="border-top: 1px solid #e2e8f0; border-bottom: 1px solid #e2e8f0; padding: 12px 0;">
        ${row("Client", input.contactName)}
        ${row("Email", input.contactEmail)}
        ${row("Phone", input.contactPhone)}
        ${row("Category", categoryName)}
        ${row("Project", input.title)}
        ${row("Budget", budget)}
        ${row("Deadline", input.deadline)}
      </table>

      <p style="margin: 20px 0; color: #334155; font-size: 16px; line-height: 1.6;">
        <strong>Project description:</strong><br />
        ${withLineBreaks(input.description)}
      </p>

      ${references}

      <p style="margin: 24px 0 0;">
        <a href="${escapeHtml(
          `${appUrl}/admin/project-requests`
        )}" style="display: inline-block; background: #0f172a; color: #ffffff; text-decoration: none; padding: 12px 16px; border-radius: 8px;">
          View project requests
        </a>
      </p>
    `
  );

  const jobs = [
    sendTransactionalEmail({
      to: input.contactEmail,
      subject: "We received your project request",
      html: clientHtml,
    }),
  ];

  if (adminEmails.length > 0) {
    jobs.push(
      sendTransactionalEmail({
        to: adminEmails,
        subject: `New project request: ${input.title}`,
        html: adminHtml,
      })
    );
  }

  await Promise.allSettled(jobs);
}

export async function sendPaymentLinkEmail(input: PaymentLinkEmailInput) {
  const html = renderShell(
    "Your payment link is ready.",
    `
      <p style="margin: 0 0 20px; color: #334155; font-size: 16px; line-height: 1.6;">
        Hi ${escapeHtml(input.contactName)}, your SkillBridge payment link is ready.
      </p>

      <table role="presentation" width="100%" style="border-top: 1px solid #e2e8f0; border-bottom: 1px solid #e2e8f0; padding: 12px 0;">
        ${row("Service", input.title)}
        ${row("Amount", `${input.currency} ${input.amount}`)}
      </table>

      <p style="margin: 20px 0; color: #334155; font-size: 16px; line-height: 1.6;">
        ${escapeHtml(input.description)}
      </p>

      <p style="margin: 24px 0 0;">
        <a href="${escapeHtml(
          input.checkoutUrl
        )}" style="display: inline-block; background: #0f172a; color: #ffffff; text-decoration: none; padding: 12px 16px; border-radius: 8px;">
          Pay securely
        </a>
      </p>

      <p style="margin: 20px 0 0; color: #64748b; font-size: 13px; line-height: 1.6;">
        If the button does not work, copy and paste this link into your browser:<br />
        ${escapeHtml(input.checkoutUrl)}
      </p>
    `
  );

  await sendTransactionalEmail({
    to: input.contactEmail,
    subject: `Payment link: ${input.title}`,
    html,
  });
}

export async function sendStatusUpdateEmail(input: StatusUpdateEmailInput) {
  const appUrl = getAppUrl();
  const dashboardUrl = `${appUrl}${input.dashboardPath}`;

  const html = renderShell(
    "Your request status was updated.",
    `
      <p style="margin: 0 0 20px; color: #334155; font-size: 16px; line-height: 1.6;">
        Hi ${escapeHtml(input.contactName)}, we updated the status of your SkillBridge request.
      </p>

      <table role="presentation" width="100%" style="border-top: 1px solid #e2e8f0; border-bottom: 1px solid #e2e8f0; padding: 12px 0;">
        ${row("Request type", input.requestType)}
        ${row("Request", input.title)}
        ${row("New status", formatStatus(input.status))}
      </table>

      <p style="margin: 20px 0; color: #334155; font-size: 16px; line-height: 1.6;">
        ${escapeHtml(input.statusMessage)}
      </p>

      <p style="margin: 24px 0 0;">
        <a href="${escapeHtml(
          dashboardUrl
        )}" style="display: inline-block; background: #0f172a; color: #ffffff; text-decoration: none; padding: 12px 16px; border-radius: 8px;">
          View request
        </a>
      </p>
    `
  );

  await sendTransactionalEmail({
    to: input.contactEmail,
    subject: `SkillBridge update: ${formatStatus(input.status)}`,
    html,
  });
}