"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { requireAdmin } from "@/lib/auth";
import { sendTutoringSessionScheduledEmails } from "@/lib/operations-email";
import { createSupabaseAdminClient } from "@/lib/supabase";

const SESSION_STATUSES = ["scheduled", "completed", "cancelled", "no_show"] as const;

type SessionStatus = (typeof SESSION_STATUSES)[number];

function getString(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

function isSessionStatus(value: string): value is SessionStatus {
  return SESSION_STATUSES.includes(value as SessionStatus);
}

function parseDateTime(value: string, label: string) {
  if (!value) {
    throw new Error(`${label} is required.`);
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    throw new Error(`${label} is not a valid date/time.`);
  }

  return date;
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

function getCategoryName(value: any) {
  const category = value?.service_categories;

  if (Array.isArray(category)) {
    return category[0]?.name ?? null;
  }

  return category?.name ?? null;
}

function revalidateTutoringSessionPaths(tutoringRequestId: string) {
  revalidatePath("/admin");
  revalidatePath("/admin/tutoring-requests");
  revalidatePath(`/admin/tutoring-requests/${tutoringRequestId}`);
  revalidatePath("/dashboard");
  revalidatePath(`/dashboard/tutoring-requests/${tutoringRequestId}`);
  revalidatePath("/team");
  revalidatePath("/team/assignments");
}

export async function createTutoringSession(formData: FormData) {
  await requireAdmin();

  const tutoringRequestId = getString(formData, "tutoringRequestId");
  const providerId = getString(formData, "providerId");
  const startsAtRaw = getString(formData, "startsAt");
  const endsAtRaw = getString(formData, "endsAt");
  const meetingLink = getString(formData, "meetingLink");
  const sessionNotes = getString(formData, "sessionNotes");

  if (!tutoringRequestId) {
    throw new Error("Missing tutoring request ID.");
  }

  if (!providerId) {
    throw new Error("Choose a provider for the session.");
  }

  const startsAt = parseDateTime(startsAtRaw, "Start time");
  const endsAt = parseDateTime(endsAtRaw, "End time");

  if (endsAt <= startsAt) {
    throw new Error("End time must be after start time.");
  }

  const supabase = createSupabaseAdminClient();

  const { data: request, error: requestError } = await supabase
    .from("tutoring_requests")
    .select(
      `
      id,
      contact_name,
      contact_email,
      service_categories (
        name
      )
    `
    )
    .eq("id", tutoringRequestId)
    .maybeSingle();

  if (requestError) {
    throw new Error(requestError.message);
  }

  if (!request) {
    throw new Error("Tutoring request not found.");
  }

  const { data: provider, error: providerError } = await supabase
    .from("provider_profiles")
    .select(
      `
      id,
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

  const { error } = await supabase.from("sessions").insert({
    tutoring_request_id: tutoringRequestId,
    provider_id: providerId,
    starts_at: startsAt.toISOString(),
    ends_at: endsAt.toISOString(),
    meeting_link: meetingLink || null,
    session_notes: sessionNotes || null,
    status: "scheduled",
  });

  if (error) {
    throw new Error(error.message);
  }

  const { error: requestUpdateError } = await supabase
    .from("tutoring_requests")
    .update({
      status: "confirmed",
    })
    .eq("id", tutoringRequestId);

  if (requestUpdateError) {
    throw new Error(requestUpdateError.message);
  }

  await sendTutoringSessionScheduledEmails({
    clientName: request.contact_name,
    clientEmail: request.contact_email,
    providerName: getProviderName(provider),
    providerEmail: getProviderEmail(provider),
    title: `${getCategoryName(request) || "Tutoring"} session`,
    startsAt: startsAt.toISOString(),
    endsAt: endsAt.toISOString(),
    meetingLink: meetingLink || null,
    sessionNotes: sessionNotes || null,
  });

  revalidateTutoringSessionPaths(tutoringRequestId);

  redirect(`/admin/tutoring-requests/${tutoringRequestId}?session_created=1`);
}

export async function updateTutoringSessionStatus(formData: FormData) {
  await requireAdmin();

  const tutoringRequestId = getString(formData, "tutoringRequestId");
  const sessionId = getString(formData, "sessionId");
  const status = getString(formData, "status");
  const meetingLink = getString(formData, "meetingLink");
  const sessionNotes = getString(formData, "sessionNotes");

  if (!tutoringRequestId) {
    throw new Error("Missing tutoring request ID.");
  }

  if (!sessionId) {
    throw new Error("Missing session ID.");
  }

  if (!isSessionStatus(status)) {
    throw new Error("Invalid session status.");
  }

  const supabase = createSupabaseAdminClient();

  const { error } = await supabase
    .from("sessions")
    .update({
      status,
      meeting_link: meetingLink || null,
      session_notes: sessionNotes || null,
    })
    .eq("id", sessionId)
    .eq("tutoring_request_id", tutoringRequestId);

  if (error) {
    throw new Error(error.message);
  }

  if (status === "completed") {
    const { error: requestUpdateError } = await supabase
      .from("tutoring_requests")
      .update({
        status: "completed",
      })
      .eq("id", tutoringRequestId);

    if (requestUpdateError) {
      throw new Error(requestUpdateError.message);
    }
  }

  revalidateTutoringSessionPaths(tutoringRequestId);

  redirect(`/admin/tutoring-requests/${tutoringRequestId}?session_updated=1`);
}