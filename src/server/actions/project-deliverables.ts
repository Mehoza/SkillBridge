"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import {
  ensureCurrentUserProfile,
  requireAdmin,
  requireProviderOrAdmin,
} from "@/lib/auth";
import { createSupabaseAdminClient } from "@/lib/supabase";

const DELIVERABLE_STATUSES = [
  "submitted",
  "approved",
  "revision_requested",
] as const;

type DeliverableStatus = (typeof DELIVERABLE_STATUSES)[number];

function getString(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

function parseLinks(value: string) {
  if (!value) {
    return [];
  }

  return value
    .split(/\r?\n|,/)
    .map((item) => item.trim())
    .filter(Boolean);
}

function isDeliverableStatus(value: string): value is DeliverableStatus {
  return DELIVERABLE_STATUSES.includes(value as DeliverableStatus);
}

function getProjectStatusForDeliverableStatus(status: DeliverableStatus) {
  if (status === "approved") {
    return "completed";
  }

  if (status === "revision_requested") {
    return "in_progress";
  }

  return "delivered";
}

async function getCurrentProviderId() {
  const profile = await ensureCurrentUserProfile();
  const supabase = createSupabaseAdminClient();

  const { data: provider, error } = await supabase
    .from("provider_profiles")
    .select("id")
    .eq("profile_id", profile.id)
    .maybeSingle();

  if (error) {
    throw new Error(error.message);
  }

  return provider?.id ?? null;
}

async function getActiveAssignmentForProvider({
  projectRequestId,
  providerId,
}: {
  projectRequestId: string;
  providerId: string;
}) {
  const supabase = createSupabaseAdminClient();

  const { data, error } = await supabase
    .from("assignments")
    .select("id")
    .eq("request_type", "project")
    .eq("project_request_id", projectRequestId)
    .eq("provider_id", providerId)
    .neq("status", "cancelled")
    .maybeSingle();

  if (error) {
    throw new Error(error.message);
  }

  return data;
}

async function getProjectRequest(projectRequestId: string) {
  const supabase = createSupabaseAdminClient();

  const { data, error } = await supabase
    .from("project_requests")
    .select("id, contact_email, title")
    .eq("id", projectRequestId)
    .maybeSingle();

  if (error) {
    throw new Error(error.message);
  }

  return data;
}

function revalidateProjectDeliveryPaths(projectRequestId: string) {
  revalidatePath("/admin");
  revalidatePath("/admin/project-requests");
  revalidatePath(`/admin/project-requests/${projectRequestId}`);
  revalidatePath("/dashboard");
  revalidatePath(`/dashboard/project-requests/${projectRequestId}`);
  revalidatePath("/team");
  revalidatePath("/team/assignments");
}

export async function createProjectDeliverable(formData: FormData) {
  await requireProviderOrAdmin();

  const profile = await ensureCurrentUserProfile();

  const projectRequestId = getString(formData, "projectRequestId");
  const providerIdFromForm = getString(formData, "providerId");
  const message = getString(formData, "message");
  const fileUrls = parseLinks(getString(formData, "fileUrls"));

  if (!projectRequestId) {
    throw new Error("Missing project request ID.");
  }

  if (!message && fileUrls.length === 0) {
    throw new Error("Add a message or at least one deliverable link.");
  }

  const projectRequest = await getProjectRequest(projectRequestId);

  if (!projectRequest) {
    throw new Error("Project request not found.");
  }

  const supabase = createSupabaseAdminClient();

  let providerId: string | null = null;

  if (profile.role === "admin") {
    providerId = providerIdFromForm || null;
  } else {
    providerId = await getCurrentProviderId();

    if (!providerId) {
      throw new Error("Provider profile not found.");
    }

    const assignment = await getActiveAssignmentForProvider({
      projectRequestId,
      providerId,
    });

    if (!assignment) {
      throw new Error("You are not assigned to this project.");
    }
  }

  const { error } = await supabase.from("project_deliverables").insert({
    project_request_id: projectRequestId,
    provider_id: providerId,
    message: message || null,
    file_urls: fileUrls,
    status: "submitted",
  });

  if (error) {
    throw new Error(error.message);
  }

  const { error: requestUpdateError } = await supabase
    .from("project_requests")
    .update({
      status: "delivered",
    })
    .eq("id", projectRequestId);

  if (requestUpdateError) {
    throw new Error(requestUpdateError.message);
  }

  revalidateProjectDeliveryPaths(projectRequestId);

  if (profile.role === "admin") {
    redirect(`/admin/project-requests/${projectRequestId}?deliverable_created=1`);
  }

  redirect("/team/assignments?deliverable_created=1");
}

export async function updateProjectDeliverableStatus(formData: FormData) {
  await requireAdmin();

  const projectRequestId = getString(formData, "projectRequestId");
  const deliverableId = getString(formData, "deliverableId");
  const status = getString(formData, "status");
  const adminNotes = getString(formData, "adminNotes");

  if (!projectRequestId) {
    throw new Error("Missing project request ID.");
  }

  if (!deliverableId) {
    throw new Error("Missing deliverable ID.");
  }

  if (!isDeliverableStatus(status)) {
    throw new Error("Invalid deliverable status.");
  }

  const supabase = createSupabaseAdminClient();

  const { error } = await supabase
    .from("project_deliverables")
    .update({
      status,
      admin_notes: adminNotes || null,
    })
    .eq("id", deliverableId)
    .eq("project_request_id", projectRequestId);

  if (error) {
    throw new Error(error.message);
  }

  const { error: requestUpdateError } = await supabase
    .from("project_requests")
    .update({
      status: getProjectStatusForDeliverableStatus(status),
    })
    .eq("id", projectRequestId);

  if (requestUpdateError) {
    throw new Error(requestUpdateError.message);
  }

  revalidateProjectDeliveryPaths(projectRequestId);

  redirect(`/admin/project-requests/${projectRequestId}?deliverable_updated=1`);
}