"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import {
  ensureCurrentUserProfile,
  requireAdmin,
  requireProviderOrAdmin,
} from "@/lib/auth";
import { sendAssignmentCreatedEmail } from "@/lib/operations-email";
import { createSupabaseAdminClient } from "@/lib/supabase";

const REQUEST_TYPES = ["tutoring", "project"] as const;
const ASSIGNMENT_STATUSES = [
  "proposed",
  "accepted",
  "confirmed",
  "completed",
  "cancelled",
] as const;

type RequestType = (typeof REQUEST_TYPES)[number];
type AssignmentStatus = (typeof ASSIGNMENT_STATUSES)[number];

function getString(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

function isRequestType(value: string): value is RequestType {
  return REQUEST_TYPES.includes(value as RequestType);
}

function isAssignmentStatus(value: string): value is AssignmentStatus {
  return ASSIGNMENT_STATUSES.includes(value as AssignmentStatus);
}

function getRequestTable(requestType: RequestType) {
  return requestType === "tutoring" ? "tutoring_requests" : "project_requests";
}

function getAdminRedirectPath(requestType: RequestType, requestId: string) {
  return requestType === "tutoring"
    ? `/admin/tutoring-requests/${requestId}`
    : `/admin/project-requests/${requestId}`;
}

function getRequestUpdateStatus(assignmentStatus: AssignmentStatus) {
  if (assignmentStatus === "completed") {
    return "completed";
  }

  if (assignmentStatus === "cancelled") {
    return "reviewing";
  }

  return "assigned";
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
    "Provider"
  );
}

function getProviderEmail(provider: any) {
  const profile = getProfile(provider);

  return profile?.email || null;
}

function getCategoryName(value: any) {
  const category = value?.service_categories;

  if (Array.isArray(category)) {
    return category[0]?.name ?? null;
  }

  return category?.name ?? null;
}

async function getExistingActiveAssignment({
  requestType,
  requestId,
}: {
  requestType: RequestType;
  requestId: string;
}) {
  const supabase = createSupabaseAdminClient();

  let query = supabase
    .from("assignments")
    .select("id")
    .eq("request_type", requestType)
    .neq("status", "cancelled")
    .limit(1);

  if (requestType === "tutoring") {
    query = query.eq("tutoring_request_id", requestId);
  } else {
    query = query.eq("project_request_id", requestId);
  }

  const { data, error } = await query;

  if (error) {
    throw new Error(error.message);
  }

  return data?.[0]?.id ?? null;
}

async function getRequestDetails({
  requestType,
  requestId,
}: {
  requestType: RequestType;
  requestId: string;
}) {
  const supabase = createSupabaseAdminClient();

  if (requestType === "tutoring") {
    const { data, error } = await supabase
      .from("tutoring_requests")
      .select(
        `
        id,
        learning_goal,
        service_categories (
          name
        )
      `
      )
      .eq("id", requestId)
      .maybeSingle();

    if (error) {
      throw new Error(error.message);
    }

    if (!data) {
      throw new Error("Tutoring request not found.");
    }

    return {
      title: `${getCategoryName(data) || "Tutoring"} tutoring`,
      description: data.learning_goal || "No learning goal provided.",
    };
  }

  const { data, error } = await supabase
    .from("project_requests")
    .select("id, title, description")
    .eq("id", requestId)
    .maybeSingle();

  if (error) {
    throw new Error(error.message);
  }

  if (!data) {
    throw new Error("Project request not found.");
  }

  return {
    title: data.title || "Project request",
    description: data.description || "No project description provided.",
  };
}

function revalidateAssignmentPaths(requestType: RequestType, requestId: string) {
  revalidatePath("/admin");
  revalidatePath("/team");
  revalidatePath("/team/assignments");
  revalidatePath("/admin/tutoring-requests");
  revalidatePath("/admin/project-requests");
  revalidatePath(getAdminRedirectPath(requestType, requestId));

  if (requestType === "tutoring") {
    revalidatePath(`/dashboard/tutoring-requests/${requestId}`);
  } else {
    revalidatePath(`/dashboard/project-requests/${requestId}`);
  }

  revalidatePath("/dashboard");
}

export async function assignProviderToRequest(formData: FormData) {
  await requireAdmin();

  const adminProfile = await ensureCurrentUserProfile();

  const requestTypeRaw = getString(formData, "requestType");
  const requestId = getString(formData, "requestId");
  const providerId = getString(formData, "providerId");
  const assignmentStatusRaw = getString(formData, "assignmentStatus");
  const internalNotes = getString(formData, "internalNotes");

  if (!isRequestType(requestTypeRaw)) {
    throw new Error("Invalid request type.");
  }

  if (!requestId) {
    throw new Error("Missing request ID.");
  }

  if (!providerId) {
    throw new Error("Choose a provider.");
  }

  const assignmentStatus = isAssignmentStatus(assignmentStatusRaw)
    ? assignmentStatusRaw
    : "proposed";

  const supabase = createSupabaseAdminClient();

  const { data: provider, error: providerError } = await supabase
    .from("provider_profiles")
    .select(
      `
      id,
      is_active,
      provider_type,
      headline,
      profiles (
        full_name,
        email
      )
    `
    )
    .eq("id", providerId)
    .maybeSingle();

  if (providerError) {
    throw new Error(providerError.message);
  }

  if (!provider) {
    throw new Error("Provider not found.");
  }

  const assignmentPayload = {
    request_type: requestTypeRaw,
    tutoring_request_id: requestTypeRaw === "tutoring" ? requestId : null,
    project_request_id: requestTypeRaw === "project" ? requestId : null,
    provider_id: providerId,
    assigned_by_admin_id: adminProfile.id,
    status: assignmentStatus,
    internal_notes: internalNotes || null,
  };

  const existingAssignmentId = await getExistingActiveAssignment({
    requestType: requestTypeRaw,
    requestId,
  });

  if (existingAssignmentId) {
    const { error } = await supabase
      .from("assignments")
      .update(assignmentPayload)
      .eq("id", existingAssignmentId);

    if (error) {
      throw new Error(error.message);
    }
  } else {
    const { error } = await supabase
      .from("assignments")
      .insert(assignmentPayload);

    if (error) {
      throw new Error(error.message);
    }
  }

  const { error: requestUpdateError } = await supabase
    .from(getRequestTable(requestTypeRaw))
    .update({
      status: getRequestUpdateStatus(assignmentStatus),
    })
    .eq("id", requestId);

  if (requestUpdateError) {
    throw new Error(requestUpdateError.message);
  }

  const providerEmail = getProviderEmail(provider);

  if (providerEmail) {
    const requestDetails = await getRequestDetails({
      requestType: requestTypeRaw,
      requestId,
    });

    await sendAssignmentCreatedEmail({
      providerName: getProviderName(provider),
      providerEmail,
      requestType: requestTypeRaw,
      title: requestDetails.title,
      description: requestDetails.description,
      assignmentStatus,
      adminNotes: internalNotes || null,
    });
  }

  revalidateAssignmentPaths(requestTypeRaw, requestId);

  redirect(`${getAdminRedirectPath(requestTypeRaw, requestId)}?assigned=1`);
}

export async function cancelAssignment(formData: FormData) {
  await requireAdmin();

  const assignmentId = getString(formData, "assignmentId");
  const requestTypeRaw = getString(formData, "requestType");
  const requestId = getString(formData, "requestId");

  if (!assignmentId) {
    throw new Error("Missing assignment ID.");
  }

  if (!isRequestType(requestTypeRaw)) {
    throw new Error("Invalid request type.");
  }

  if (!requestId) {
    throw new Error("Missing request ID.");
  }

  const supabase = createSupabaseAdminClient();

  const { error } = await supabase
    .from("assignments")
    .update({
      status: "cancelled",
    })
    .eq("id", assignmentId);

  if (error) {
    throw new Error(error.message);
  }

  const { error: requestUpdateError } = await supabase
    .from(getRequestTable(requestTypeRaw))
    .update({
      status: "reviewing",
    })
    .eq("id", requestId);

  if (requestUpdateError) {
    throw new Error(requestUpdateError.message);
  }

  revalidateAssignmentPaths(requestTypeRaw, requestId);

  redirect(
    `${getAdminRedirectPath(requestTypeRaw, requestId)}?assignment_cancelled=1`
  );
}

export async function updateMyAssignmentStatus(formData: FormData) {
  await requireProviderOrAdmin();

  const profile = await ensureCurrentUserProfile();
  const assignmentId = getString(formData, "assignmentId");
  const statusRaw = getString(formData, "status");

  if (!assignmentId) {
    throw new Error("Missing assignment ID.");
  }

  if (statusRaw !== "accepted" && statusRaw !== "completed") {
    throw new Error("Invalid provider assignment status.");
  }

  const supabase = createSupabaseAdminClient();

  const { data: provider, error: providerError } = await supabase
    .from("provider_profiles")
    .select("id")
    .eq("profile_id", profile.id)
    .maybeSingle();

  if (providerError) {
    throw new Error(providerError.message);
  }

  if (!provider) {
    throw new Error("Provider profile not found.");
  }

  const { data: assignment, error: assignmentError } = await supabase
    .from("assignments")
    .select("id, request_type, tutoring_request_id, project_request_id")
    .eq("id", assignmentId)
    .eq("provider_id", provider.id)
    .maybeSingle();

  if (assignmentError) {
    throw new Error(assignmentError.message);
  }

  if (!assignment) {
    throw new Error("Assignment not found.");
  }

  const { error } = await supabase
    .from("assignments")
    .update({
      status: statusRaw,
    })
    .eq("id", assignmentId)
    .eq("provider_id", provider.id);

  if (error) {
    throw new Error(error.message);
  }

  const requestType = assignment.request_type as RequestType;
  const requestId =
    requestType === "tutoring"
      ? assignment.tutoring_request_id
      : assignment.project_request_id;

  if (requestId && statusRaw === "completed") {
    const { error: requestUpdateError } = await supabase
      .from(getRequestTable(requestType))
      .update({
        status: "completed",
      })
      .eq("id", requestId);

    if (requestUpdateError) {
      throw new Error(requestUpdateError.message);
    }

    revalidateAssignmentPaths(requestType, requestId);
  }

  revalidatePath("/team");
  revalidatePath("/team/assignments");

  redirect("/team/assignments?updated=1");
}