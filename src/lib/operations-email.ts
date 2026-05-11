import "server-only";

import { sendTransactionalEmail } from "@/lib/resend";

type AssignmentEmailInput = {
  providerName: string;
  providerEmail: string;
  requestType: "tutoring" | "project";
  title: string;
  description: string;
  assignmentStatus: string;
  adminNotes?: string | null;
};

type TutoringSessionScheduledEmailInput = {
  clientName: string;
  clientEmail: string;
  providerName?: string | null;
  providerEmail?: string | null;
  title: string;
  startsAt: string;
  endsAt: string;
  meetingLink?: string | null;
  sessionNotes?: string | null;
};

type ProjectDeliverableSubmittedEmailInput = {
  clientName: string;
  clientEmail: string;
  projectTitle: string;
  message?: string | null;
  fileUrls: string[];
};

type ClientDeliverableReviewEmailInput = {
  projectTitle: string;
  clientName: string;
  clientEmail: string;
  providerName?: string | null;
  providerEmail?: string | null;
  status: "approved" | "revision_requested";
  feedback?: string | null;
  projectRequestId: string;
};

function getAppUrl() {
  return process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
}

function getAdminEmails() {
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

function formatStatus(value: string) {
  return value.replaceAll("_", " ");
}

function formatDateTime(value: string) {
  return new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

function renderButton(label: string, href: string) {
  return `
    <p style="margin: 24px 0 0;">
      <a href="${escapeHtml(
        href
      )}" style="display: inline-block; background: #0f172a; color: #ffffff; text-decoration: none; padding: 12px 16px; border-radius: 8px; font-size: 14px; font-weight: 700;">
        ${escapeHtml(label)}
      </a>
    </p>
  `;
}

function row(label: string, value: string | number | null | undefined) {
  if (value === null || typeof value === "undefined" || value === "") {
    return "";
  }

  return `
    <tr>
      <td style="padding: 8px 0; color: #64748b; width: 150px; vertical-align: top; font-size: 14px;">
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
              <table role="presentation" width="100%" style="max-width: 660px; background: #ffffff; border-radius: 18px; padding: 32px; border: 1px solid #e2e8f0;">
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

function uniqueEmails(emails: string[]) {
  return Array.from(new Set(emails.map((email) => email.trim()).filter(Boolean)));
}

export async function sendAssignmentCreatedEmail(input: AssignmentEmailInput) {
  if (!input.providerEmail) {
    return;
  }

  const appUrl = getAppUrl();
  const teamAssignmentsUrl = `${appUrl}/team/assignments`;

  const html = renderShell(
    "New assignment",
    `
      <p style="margin: 0 0 20px; color: #334155; font-size: 16px; line-height: 1.6;">
        Hi ${escapeHtml(input.providerName)}, a new ${escapeHtml(
          input.requestType
        )} assignment has been added to your SkillBridge team area.
      </p>

      <table role="presentation" width="100%" style="border-top: 1px solid #e2e8f0; border-bottom: 1px solid #e2e8f0; padding: 12px 0;">
        ${row("Type", input.requestType)}
        ${row("Assignment", input.title)}
        ${row("Status", formatStatus(input.assignmentStatus))}
      </table>

      <p style="margin: 20px 0 0; color: #334155; font-size: 16px; line-height: 1.6;">
        <strong>Request details:</strong><br />
        ${withLineBreaks(input.description)}
      </p>

      ${
        input.adminNotes
          ? `
            <p style="margin: 20px 0 0; color: #334155; font-size: 16px; line-height: 1.6;">
              <strong>Assignment notes:</strong><br />
              ${withLineBreaks(input.adminNotes)}
            </p>
          `
          : ""
      }

      ${renderButton("Open assignments", teamAssignmentsUrl)}
    `
  );

  await sendTransactionalEmail({
    to: input.providerEmail,
    subject: `New SkillBridge assignment: ${input.title}`,
    html,
  });
}

export async function sendTutoringSessionScheduledEmails(
  input: TutoringSessionScheduledEmailInput
) {
  const appUrl = getAppUrl();
  const clientDashboardUrl = `${appUrl}/dashboard`;
  const teamAssignmentsUrl = `${appUrl}/team/assignments`;

  const sessionRows = `
    <table role="presentation" width="100%" style="border-top: 1px solid #e2e8f0; border-bottom: 1px solid #e2e8f0; padding: 12px 0;">
      ${row("Session", input.title)}
      ${row("Starts", formatDateTime(input.startsAt))}
      ${row("Ends", formatDateTime(input.endsAt))}
      ${row("Meeting link", input.meetingLink || "To be added")}
      ${row("Provider", input.providerName || "Assigned provider")}
    </table>
  `;

  const clientHtml = renderShell(
    "Your tutoring session is scheduled",
    `
      <p style="margin: 0 0 20px; color: #334155; font-size: 16px; line-height: 1.6;">
        Hi ${escapeHtml(input.clientName)}, your tutoring session has been scheduled.
      </p>

      ${sessionRows}

      ${
        input.sessionNotes
          ? `
            <p style="margin: 20px 0 0; color: #334155; font-size: 16px; line-height: 1.6;">
              <strong>Session notes:</strong><br />
              ${withLineBreaks(input.sessionNotes)}
            </p>
          `
          : ""
      }

      ${
        input.meetingLink
          ? renderButton("Open meeting link", input.meetingLink)
          : renderButton("Open dashboard", clientDashboardUrl)
      }
    `
  );

  const jobs = [
    sendTransactionalEmail({
      to: input.clientEmail,
      subject: `Tutoring session scheduled: ${input.title}`,
      html: clientHtml,
    }),
  ];

  if (input.providerEmail) {
    const providerHtml = renderShell(
      "You have a scheduled tutoring session",
      `
        <p style="margin: 0 0 20px; color: #334155; font-size: 16px; line-height: 1.6;">
          Hi ${escapeHtml(
            input.providerName || "there"
          )}, a tutoring session has been scheduled for you.
        </p>

        ${sessionRows}

        ${
          input.sessionNotes
            ? `
              <p style="margin: 20px 0 0; color: #334155; font-size: 16px; line-height: 1.6;">
                <strong>Session notes:</strong><br />
                ${withLineBreaks(input.sessionNotes)}
              </p>
            `
            : ""
        }

        ${renderButton("Open assignments", teamAssignmentsUrl)}
      `
    );

    jobs.push(
      sendTransactionalEmail({
        to: input.providerEmail,
        subject: `Tutoring session scheduled: ${input.title}`,
        html: providerHtml,
      })
    );
  }

  await Promise.allSettled(jobs);
}

export async function sendProjectDeliverableSubmittedEmail(
  input: ProjectDeliverableSubmittedEmailInput
) {
  if (!input.clientEmail) {
    return;
  }

  const appUrl = getAppUrl();
  const dashboardUrl = `${appUrl}/dashboard`;

  const links =
    input.fileUrls.length > 0
      ? `
        <div style="margin-top: 20px;">
          <p style="margin: 0 0 8px; color: #334155; font-size: 16px; font-weight: bold;">
            Deliverable links:
          </p>
          <ul style="margin: 0; padding-left: 20px; color: #334155; font-size: 15px; line-height: 1.7;">
            ${input.fileUrls
              .map((url) => `<li>${escapeHtml(url)}</li>`)
              .join("")}
          </ul>
        </div>
      `
      : "";

  const html = renderShell(
    "A project deliverable was submitted",
    `
      <p style="margin: 0 0 20px; color: #334155; font-size: 16px; line-height: 1.6;">
        Hi ${escapeHtml(input.clientName)}, a deliverable has been submitted for your project.
      </p>

      <table role="presentation" width="100%" style="border-top: 1px solid #e2e8f0; border-bottom: 1px solid #e2e8f0; padding: 12px 0;">
        ${row("Project", input.projectTitle)}
      </table>

      ${
        input.message
          ? `
            <p style="margin: 20px 0 0; color: #334155; font-size: 16px; line-height: 1.6;">
              <strong>Delivery message:</strong><br />
              ${withLineBreaks(input.message)}
            </p>
          `
          : ""
      }

      ${links}

      ${renderButton("Review deliverable", dashboardUrl)}
    `
  );

  await sendTransactionalEmail({
    to: input.clientEmail,
    subject: `Project deliverable submitted: ${input.projectTitle}`,
    html,
  });
}

export async function sendClientDeliverableReviewNotification(
  input: ClientDeliverableReviewEmailInput
) {
  const appUrl = getAppUrl();
  const adminUrl = `${appUrl}/admin/project-requests/${input.projectRequestId}`;
  const teamUrl = `${appUrl}/team/assignments`;

  const statusLabel =
    input.status === "approved" ? "approved" : "requested a revision";

  const recipients = uniqueEmails([
    ...getAdminEmails(),
    input.providerEmail || "",
  ]);

  if (recipients.length === 0) {
    return;
  }

  const html = renderShell(
    "Client reviewed a deliverable",
    `
      <p style="margin: 0 0 20px; color: #334155; font-size: 16px; line-height: 1.6;">
        ${escapeHtml(input.clientName)} has ${escapeHtml(
          statusLabel
        )} for a project deliverable.
      </p>

      <table role="presentation" width="100%" style="border-top: 1px solid #e2e8f0; border-bottom: 1px solid #e2e8f0; padding: 12px 0;">
        ${row("Project", input.projectTitle)}
        ${row("Client", input.clientName)}
        ${row("Client email", input.clientEmail)}
        ${row("Review", statusLabel)}
        ${row("Provider", input.providerName || "Assigned provider")}
      </table>

      ${
        input.feedback
          ? `
            <p style="margin: 20px 0 0; color: #334155; font-size: 16px; line-height: 1.6;">
              <strong>Client feedback:</strong><br />
              ${withLineBreaks(input.feedback)}
            </p>
          `
          : ""
      }

      ${renderButton("Open admin request", adminUrl)}
      <p style="margin: 16px 0 0; color: #64748b; font-size: 13px;">
        Provider team link: ${escapeHtml(teamUrl)}
      </p>
    `
  );

  await sendTransactionalEmail({
    to: recipients,
    subject: `Project deliverable ${statusLabel}: ${input.projectTitle}`,
    html,
  });
}