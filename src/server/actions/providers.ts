"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { requireAdmin } from "@/lib/auth";
import { createSupabaseAdminClient } from "@/lib/supabase";

const PROVIDER_TYPES = ["tutor", "freelancer", "both"] as const;

type ProviderType = (typeof PROVIDER_TYPES)[number];

function getString(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

function getBoolean(formData: FormData, key: string) {
  const value = formData.get(key);
  return value === "on" || value === "true" || value === "1";
}

function parseList(value: string) {
  return value
    .split(/\r?\n|,/)
    .map((item) => item.trim())
    .filter(Boolean);
}

function parseMoney(value: string) {
  if (!value) {
    return null;
  }

  const amount = Number(value);

  if (!Number.isFinite(amount) || amount < 0) {
    throw new Error("Hourly rate must be a valid positive number.");
  }

  return amount;
}

function isProviderType(value: string): value is ProviderType {
  return PROVIDER_TYPES.includes(value as ProviderType);
}

function validateEmail(email: string) {
  if (!email.includes("@") || !email.includes(".")) {
    throw new Error("Enter a valid email address.");
  }
}

function normalizeCurrency(currency: string) {
  const value = currency.trim().toUpperCase();

  if (value.length !== 3) {
    throw new Error("Currency must be a 3-letter code, like USD or EUR.");
  }

  return value;
}

function getProviderPayload(formData: FormData) {
  const fullName = getString(formData, "fullName");
  const email = getString(formData, "email").toLowerCase();
  const phone = getString(formData, "phone");
  const country = getString(formData, "country");
  const timezone = getString(formData, "timezone") || "UTC";

  const providerType = getString(formData, "providerType");
  const headline = getString(formData, "headline");
  const bio = getString(formData, "bio");
  const skills = parseList(getString(formData, "skills"));
  const languages = parseList(getString(formData, "languages"));
  const hourlyRate = parseMoney(getString(formData, "hourlyRate"));
  const currency = normalizeCurrency(getString(formData, "currency") || "USD");
  const projectRateNotes = getString(formData, "projectRateNotes");
  const internalNotes = getString(formData, "internalNotes");
  const isActive = getBoolean(formData, "isActive");

  if (!fullName) {
    throw new Error("Full name is required.");
  }

  if (!email) {
    throw new Error("Email is required.");
  }

  validateEmail(email);

  if (!isProviderType(providerType)) {
    throw new Error("Invalid provider type.");
  }

  return {
    profile: {
      full_name: fullName,
      email,
      phone: phone || null,
      country: country || null,
      timezone,
      role: "provider" as const,
    },
    provider: {
      provider_type: providerType,
      headline: headline || null,
      bio: bio || null,
      skills,
      languages,
      timezone,
      hourly_rate: hourlyRate,
      currency,
      project_rate_notes: projectRateNotes || null,
      internal_notes: internalNotes || null,
      is_active: isActive,
    },
  };
}

export async function createProvider(formData: FormData) {
  await requireAdmin();

  const payload = getProviderPayload(formData);
  const supabase = createSupabaseAdminClient();

  const { data: existingProfile, error: existingProfileError } = await supabase
    .from("profiles")
    .select("id")
    .eq("email", payload.profile.email)
    .maybeSingle();

  if (existingProfileError) {
    throw new Error(existingProfileError.message);
  }

  let profileId: string;

  if (existingProfile) {
    const { data: updatedProfile, error: updateProfileError } = await supabase
      .from("profiles")
      .update(payload.profile)
      .eq("id", existingProfile.id)
      .select("id")
      .single();

    if (updateProfileError) {
      throw new Error(updateProfileError.message);
    }

    profileId = updatedProfile.id;
  } else {
    const { data: newProfile, error: createProfileError } = await supabase
      .from("profiles")
      .insert(payload.profile)
      .select("id")
      .single();

    if (createProfileError) {
      throw new Error(createProfileError.message);
    }

    profileId = newProfile.id;
  }

  const { data: existingProvider, error: existingProviderError } = await supabase
    .from("provider_profiles")
    .select("id")
    .eq("profile_id", profileId)
    .maybeSingle();

  if (existingProviderError) {
    throw new Error(existingProviderError.message);
  }

  let providerId: string;

  if (existingProvider) {
    const { data: updatedProvider, error: updateProviderError } = await supabase
      .from("provider_profiles")
      .update(payload.provider)
      .eq("id", existingProvider.id)
      .select("id")
      .single();

    if (updateProviderError) {
      throw new Error(updateProviderError.message);
    }

    providerId = updatedProvider.id;
  } else {
    const { data: newProvider, error: createProviderError } = await supabase
      .from("provider_profiles")
      .insert({
        profile_id: profileId,
        ...payload.provider,
      })
      .select("id")
      .single();

    if (createProviderError) {
      throw new Error(createProviderError.message);
    }

    providerId = newProvider.id;
  }

  revalidatePath("/admin/providers");
  revalidatePath("/admin");

  redirect(`/admin/providers/${providerId}?created=1`);
}

export async function updateProvider(formData: FormData) {
  await requireAdmin();

  const providerId = getString(formData, "providerId");

  if (!providerId) {
    throw new Error("Missing provider ID.");
  }

  const payload = getProviderPayload(formData);
  const supabase = createSupabaseAdminClient();

  const { data: provider, error: providerError } = await supabase
    .from("provider_profiles")
    .select("id, profile_id")
    .eq("id", providerId)
    .maybeSingle();

  if (providerError) {
    throw new Error(providerError.message);
  }

  if (!provider) {
    throw new Error("Provider not found.");
  }

  const { error: profileUpdateError } = await supabase
    .from("profiles")
    .update(payload.profile)
    .eq("id", provider.profile_id);

  if (profileUpdateError) {
    throw new Error(profileUpdateError.message);
  }

  const { error: providerUpdateError } = await supabase
    .from("provider_profiles")
    .update(payload.provider)
    .eq("id", providerId);

  if (providerUpdateError) {
    throw new Error(providerUpdateError.message);
  }

  revalidatePath("/admin/providers");
  revalidatePath(`/admin/providers/${providerId}`);
  revalidatePath("/admin");

  redirect(`/admin/providers/${providerId}?updated=1`);
}