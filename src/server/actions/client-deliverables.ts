"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { ensureCurrentUserProfile } from "@/lib/auth";
import { sendClientDeliverableReviewNotification } from "@/lib/operations-email";
import { createSupabaseAdminClient } from "@/lib/supabase";

const CLIENT_DELIVERABLE_STATUSES = [
  "approved",
  "revision_requested",
] as const;

type ClientDeliverableStatus = (typeof CLIENT_DELIVERABLE_STATUSES)[number];

function getString(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

function isClientDeliverableStatus(
  value: string
): value is ClientDeliverableStatus {
  return CLIENT_DELIVERABLE_STATUSES.includes(
    value as ClientDeliverableStatus
  );
}

function getProjectStatusFromClientReview(status: ClientDeliverableStatus) {
  if (status === "approved") {
    return "completed";
  }

  return "in_progress";
}

function getProfile(value: any) {
  if (!value) {
    return null;
  }

  const profile = value.profiles;

  if (Array.isArray(profile)) {
    return profile[0] ?? null;
  }

  return profile;
}

function getProviderName(provider: any) {
  const profile = getProfile(provider);

  return (
    profile?.full_name ||
    profile?.email ||
    provider?.headline ||
    "Assigned provider"
  );
}

function getProviderEmail(provider: any) {
  const profile = getProfile(provider);

  return profile?.email || null;
}

function revalidateClientDeliverablePaths(projectRequestId: string) {
  revalidatePath("/dashboard");
  revalidatePath(`/dashboard/project-requests/${projectRequestId}`);
  revalidatePath("/admin");
  revalidatePath("/admin/project-requests");
  revalidatePath(`/admin/project-requests/${projectRequestId}`);
  revalidatePath("/team");
  revalidatePath("/team/assignments");
}

export async function reviewProjectDeliverableAsClient(formData: FormData) {
  const profile = await ensureCurrentUserProfile();

  if (!profile.email) {
    throw new Error("Your account does not have an email address.");
  }

  const projectRequestId = getString(formData, "projectRequestId");
  const deliverableId = getString(formData, "deliverableId");
  const status = getString(formData, "status");
  const clientFeedback = getString(formData, "clientFeedback");

  if (!projectRequestId) {
    throw new Error("Missing project request ID.");
  }

  if (!deliverableId) {
    throw new Error("Missing deliverable ID.");
  }

  if (!isClientDeliverableStatus(status)) {
    throw new Error("Invalid deliverable review status.");
  }

  if (status === "revision_requested" && clientFeedback.length < 5) {
    throw new Error("Please explain what needs to be revised.");
  }

  const supabase = createSupabaseAdminClient();

  const { data: projectRequest, error: projectRequestError } = await supabase
    .from("project_requests")
    .select("id, contact_name, contact_email, title")
    .eq("id", projectRequestId)
    .eq("contact_email", profile.email)
    .maybeSingle();

  if (projectRequestError) {
    throw new Error(projectRequestError.message);
  }

  if (!projectRequest) {
    throw new Error("Project request not found for this account.");
  }

  const { data: deliverable, error: deliverableError } = await supabase
    .from("project_deliverables")
    .select(
      `
      id,
      project_request_id,
      provider_profiles (
        id,
        headline,
        profiles (
          full_name,
          email
        )
      )
    `
    )
    .eq("id", deliverableId)
    .eq("project_request_id", projectRequestId)
    .maybeSingle();

  if (deliverableError) {
    throw new Error(deliverableError.message);
  }

  if (!deliverable) {
    throw new Error("Deliverable not found.");
  }

  const provider = Array.isArray(deliverable.provider_profiles)
    ? deliverable.provider_profiles[0]
    : deliverable.provider_profiles;

  const { error: updateDeliverableError } = await supabase
    .from("project_deliverables")
    .update({
      status,
      client_feedback: clientFeedback || null,
      client_responded_at: new Date().toISOString(),
    })
    .eq("id", deliverableId)
    .eq("project_request_id", projectRequestId);

  if (updateDeliverableError) {
    throw new Error(updateDeliverableError.message);
  }

  const { error: updateProjectError } = await supabase
    .from("project_requests")
    .update({
      status: getProjectStatusFromClientReview(status),
    })
    .eq("id", projectRequestId);

  if (updateProjectError) {
    throw new Error(updateProjectError.message);
  }

  await sendClientDeliverableReviewNotification({
    projectTitle: projectRequest.title,
    clientName: projectRequest.contact_name,
    clientEmail: projectRequest.contact_email,
    providerName: getProviderName(provider),
    providerEmail: getProviderEmail(provider),
    status,
    feedback: clientFeedback || null,
    projectRequestId,
  });

  revalidateClientDeliverablePaths(projectRequestId);

  redirect(`/dashboard/project-requests/${projectRequestId}?reviewed=1`);
}