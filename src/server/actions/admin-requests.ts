"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { requireAdmin } from "@/lib/auth";
import { sendStatusUpdateEmail } from "@/lib/email";
import { createSupabaseAdminClient } from "@/lib/supabase";

const REQUEST_STATUSES = [
  "new",
  "reviewing",
  "assigned",
  "quoted",
  "payment_pending",
  "confirmed",
  "in_progress",
  "delivered",
  "completed",
  "cancelled",
  "refunded",
  "disputed",
] as const;

type RequestStatus = (typeof REQUEST_STATUSES)[number];

const tutoringStatusMessages: Record<RequestStatus, string> = {
  new: "Your tutoring request has been received and is waiting for review.",
  reviewing:
    "Our team is reviewing your tutoring request and checking the best available tutor fit.",
  assigned: "A tutor has been identified internally for your tutoring request.",
  quoted: "A quote or next-step proposal is being prepared for your tutoring request.",
  payment_pending:
    "Payment is pending before your tutoring session can be confirmed.",
  confirmed: "Your tutoring request has been confirmed.",
  in_progress: "Your tutoring support is currently in progress.",
  delivered: "Your tutoring support has been delivered.",
  completed: "Your tutoring request has been completed.",
  cancelled: "Your tutoring request has been cancelled.",
  refunded: "Your tutoring request has been refunded.",
  disputed: "Your tutoring request is under review due to a dispute.",
};

const projectStatusMessages: Record<RequestStatus, string> = {
  new: "Your project request has been received and is waiting for review.",
  reviewing:
    "Our team is reviewing your project scope, timeline, and best available team fit.",
  assigned: "A freelancer has been identified internally for your project.",
  quoted: "A quote or proposal is being prepared for your project.",
  payment_pending:
    "Payment is pending before your project can begin or continue.",
  confirmed: "Your project request has been confirmed.",
  in_progress: "Your project is currently in progress.",
  delivered: "Your project has been delivered and is awaiting final review.",
  completed: "Your project request has been completed.",
  cancelled: "Your project request has been cancelled.",
  refunded: "Your project request has been refunded.",
  disputed: "Your project request is under review due to a dispute.",
};

function getString(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

function getBoolean(formData: FormData, key: string) {
  const value = formData.get(key);
  return value === "on" || value === "true" || value === "1";
}

function isRequestStatus(value: string): value is RequestStatus {
  return REQUEST_STATUSES.includes(value as RequestStatus);
}

function getCategoryName(request: any) {
  const category = request.service_categories;

  if (Array.isArray(category)) {
    return category[0]?.name ?? null;
  }

  return category?.name ?? null;
}

export async function updateTutoringRequestStatus(formData: FormData) {
  await requireAdmin();

  const id = getString(formData, "id");
  const status = getString(formData, "status");
  const adminNotes = getString(formData, "adminNotes");
  const notifyClient = getBoolean(formData, "notifyClient");

  if (!id) {
    throw new Error("Missing request ID.");
  }

  if (!isRequestStatus(status)) {
    throw new Error("Invalid request status.");
  }

  const supabase = createSupabaseAdminClient();

  const { data: request, error: fetchError } = await supabase
    .from("tutoring_requests")
    .select(
      `
      id,
      contact_name,
      contact_email,
      status,
      service_categories (
        name
      )
    `
    )
    .eq("id", id)
    .maybeSingle();

  if (fetchError) {
    throw new Error(fetchError.message);
  }

  if (!request) {
    throw new Error("Tutoring request not found.");
  }

  const { error } = await supabase
    .from("tutoring_requests")
    .update({
      status,
      admin_notes: adminNotes || null,
    })
    .eq("id", id);

  if (error) {
    throw new Error(error.message);
  }

  if (notifyClient && request.contact_email) {
    await sendStatusUpdateEmail({
      contactName: request.contact_name,
      contactEmail: request.contact_email,
      requestType: "Tutoring request",
      title: getCategoryName(request) || "Tutoring request",
      status,
      statusMessage: tutoringStatusMessages[status],
      dashboardPath: `/dashboard/tutoring-requests/${id}`,
    });
  }

  revalidatePath(`/admin/tutoring-requests/${id}`);
  revalidatePath("/admin/tutoring-requests");
  revalidatePath("/admin");
  revalidatePath(`/dashboard/tutoring-requests/${id}`);
  revalidatePath("/dashboard");

  redirect(`/admin/tutoring-requests/${id}?updated=1`);
}

export async function updateProjectRequestStatus(formData: FormData) {
  await requireAdmin();

  const id = getString(formData, "id");
  const status = getString(formData, "status");
  const adminNotes = getString(formData, "adminNotes");
  const notifyClient = getBoolean(formData, "notifyClient");

  if (!id) {
    throw new Error("Missing request ID.");
  }

  if (!isRequestStatus(status)) {
    throw new Error("Invalid request status.");
  }

  const supabase = createSupabaseAdminClient();

  const { data: request, error: fetchError } = await supabase
    .from("project_requests")
    .select(
      `
      id,
      contact_name,
      contact_email,
      title,
      status,
      service_categories (
        name
      )
    `
    )
    .eq("id", id)
    .maybeSingle();

  if (fetchError) {
    throw new Error(fetchError.message);
  }

  if (!request) {
    throw new Error("Project request not found.");
  }

  const { error } = await supabase
    .from("project_requests")
    .update({
      status,
      admin_notes: adminNotes || null,
    })
    .eq("id", id);

  if (error) {
    throw new Error(error.message);
  }

  if (notifyClient && request.contact_email) {
    await sendStatusUpdateEmail({
      contactName: request.contact_name,
      contactEmail: request.contact_email,
      requestType: "Project request",
      title: request.title || getCategoryName(request) || "Project request",
      status,
      statusMessage: projectStatusMessages[status],
      dashboardPath: `/dashboard/project-requests/${id}`,
    });
  }

  revalidatePath(`/admin/project-requests/${id}`);
  revalidatePath("/admin/project-requests");
  revalidatePath("/admin");
  revalidatePath(`/dashboard/project-requests/${id}`);
  revalidatePath("/dashboard");

  redirect(`/admin/project-requests/${id}?updated=1`);
}