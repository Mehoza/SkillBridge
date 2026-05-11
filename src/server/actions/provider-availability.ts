"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { ensureCurrentUserProfile, requireProviderOrAdmin } from "@/lib/auth";
import { createSupabaseAdminClient } from "@/lib/supabase";

const DAY_VALUES = ["0", "1", "2", "3", "4", "5", "6"];

function getString(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

function getBoolean(formData: FormData, key: string) {
  const value = formData.get(key);
  return value === "on" || value === "true" || value === "1";
}

function normalizeTime(value: string) {
  if (!/^\d{2}:\d{2}$/.test(value)) {
    throw new Error("Time must be in HH:MM format.");
  }

  return value;
}

function validateDay(value: string) {
  if (!DAY_VALUES.includes(value)) {
    throw new Error("Invalid day selected.");
  }

  return Number(value);
}

async function getCurrentProviderProfile() {
  await requireProviderOrAdmin();

  const profile = await ensureCurrentUserProfile();
  const supabase = createSupabaseAdminClient();

  const { data: provider, error } = await supabase
    .from("provider_profiles")
    .select("id, profile_id, timezone")
    .eq("profile_id", profile.id)
    .maybeSingle();

  if (error) {
    throw new Error(error.message);
  }

  if (!provider) {
    throw new Error(
      "Provider profile not found. Ask an admin to add your provider profile using the same email as your account."
    );
  }

  return {
    supabase,
    profile,
    provider,
  };
}

export async function createProviderAvailability(formData: FormData) {
  const { supabase, provider } = await getCurrentProviderProfile();

  const selectedDays = formData
    .getAll("dayOfWeek")
    .map((value) => (typeof value === "string" ? value.trim() : ""))
    .filter(Boolean);

  const startTime = normalizeTime(getString(formData, "startTime"));
  const endTime = normalizeTime(getString(formData, "endTime"));
  const timezone = getString(formData, "timezone") || provider.timezone || "UTC";
  const notes = getString(formData, "notes");

  if (selectedDays.length === 0) {
    throw new Error("Select at least one day.");
  }

  if (endTime <= startTime) {
    throw new Error("End time must be after start time.");
  }

  const rows = selectedDays.map((day) => ({
    provider_id: provider.id,
    day_of_week: validateDay(day),
    start_time: startTime,
    end_time: endTime,
    timezone,
    notes: notes || null,
    is_active: true,
  }));

  const { error } = await supabase.from("provider_availability").insert(rows);

  if (error) {
    throw new Error(error.message);
  }

  revalidatePath("/team");
  revalidatePath("/team/availability");

  redirect("/team/availability?created=1");
}

export async function deleteProviderAvailability(formData: FormData) {
  const { supabase, provider } = await getCurrentProviderProfile();

  const slotId = getString(formData, "slotId");

  if (!slotId) {
    throw new Error("Missing availability slot ID.");
  }

  const { error } = await supabase
    .from("provider_availability")
    .delete()
    .eq("id", slotId)
    .eq("provider_id", provider.id);

  if (error) {
    throw new Error(error.message);
  }

  revalidatePath("/team");
  revalidatePath("/team/availability");

  redirect("/team/availability?deleted=1");
}

export async function setProviderAvailabilityActive(formData: FormData) {
  const { supabase, provider } = await getCurrentProviderProfile();

  const slotId = getString(formData, "slotId");
  const isActive = getBoolean(formData, "isActive");

  if (!slotId) {
    throw new Error("Missing availability slot ID.");
  }

  const { error } = await supabase
    .from("provider_availability")
    .update({
      is_active: isActive,
    })
    .eq("id", slotId)
    .eq("provider_id", provider.id);

  if (error) {
    throw new Error(error.message);
  }

  revalidatePath("/team");
  revalidatePath("/team/availability");

  redirect("/team/availability?updated=1");
}