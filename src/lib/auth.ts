import "server-only";

import { currentUser } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";

import { createSupabaseAdminClient } from "@/lib/supabase";

export type AppRole = "client" | "parent" | "provider" | "admin";

type ClerkUser = Awaited<ReturnType<typeof currentUser>>;

export type AppProfile = {
  id: string;
  clerk_user_id: string | null;
  role: AppRole;
  full_name: string | null;
  email: string | null;
  phone: string | null;
  country: string | null;
  timezone: string | null;
};

function isAppRole(value: unknown): value is AppRole {
  return (
    value === "client" ||
    value === "parent" ||
    value === "provider" ||
    value === "admin"
  );
}

export function getUserRole(user: ClerkUser): AppRole {
  const metadata = user?.publicMetadata as {
    role?: unknown;
  };

  if (isAppRole(metadata?.role)) {
    return metadata.role;
  }

  return "client";
}

function getPrimaryEmail(user: NonNullable<ClerkUser>) {
  const primaryEmail = user.emailAddresses.find(
    (email) => email.id === user.primaryEmailAddressId
  );

  return primaryEmail?.emailAddress ?? user.emailAddresses[0]?.emailAddress;
}

function getFullName(user: NonNullable<ClerkUser>) {
  const name = [user.firstName, user.lastName].filter(Boolean).join(" ");

  return name || user.username || getPrimaryEmail(user) || "User";
}

export async function requireSignedIn() {
  const user = await currentUser();

  if (!user) {
    redirect("/sign-in");
  }

  return user;
}

export async function requireRole(allowedRoles: AppRole[]) {
  const user = await requireSignedIn();
  const role = getUserRole(user);

  if (!allowedRoles.includes(role)) {
    redirect("/dashboard");
  }

  return user;
}

export async function requireAdmin() {
  return requireRole(["admin"]);
}

export async function requireProviderOrAdmin() {
  return requireRole(["provider", "admin"]);
}

export async function ensureCurrentUserProfile(): Promise<AppProfile> {
  const user = await requireSignedIn();

  const role = getUserRole(user);
  const email = getPrimaryEmail(user);
  const fullName = getFullName(user);

  if (!email) {
    throw new Error("Your Clerk account does not have an email address.");
  }

  const supabase = createSupabaseAdminClient();

  const { data: existingByClerk, error: existingByClerkError } = await supabase
    .from("profiles")
    .select("id, clerk_user_id, role, full_name, email, phone, country, timezone")
    .eq("clerk_user_id", user.id)
    .maybeSingle();

  if (existingByClerkError) {
    throw new Error(existingByClerkError.message);
  }

  if (existingByClerk) {
    const { data, error } = await supabase
      .from("profiles")
      .update({
        role,
        full_name: fullName,
        email,
      })
      .eq("id", existingByClerk.id)
      .select(
        "id, clerk_user_id, role, full_name, email, phone, country, timezone"
      )
      .single();

    if (error) {
      throw new Error(error.message);
    }

    return data as AppProfile;
  }

  const { data: existingByEmail, error: existingByEmailError } = await supabase
    .from("profiles")
    .select("id, clerk_user_id, role, full_name, email, phone, country, timezone")
    .eq("email", email)
    .maybeSingle();

  if (existingByEmailError) {
    throw new Error(existingByEmailError.message);
  }

  if (existingByEmail) {
    const { data, error } = await supabase
      .from("profiles")
      .update({
        clerk_user_id: user.id,
        role,
        full_name: fullName,
        email,
      })
      .eq("id", existingByEmail.id)
      .select(
        "id, clerk_user_id, role, full_name, email, phone, country, timezone"
      )
      .single();

    if (error) {
      throw new Error(error.message);
    }

    return data as AppProfile;
  }

  const { data, error } = await supabase
    .from("profiles")
    .insert({
      clerk_user_id: user.id,
      role,
      full_name: fullName,
      email,
    })
    .select("id, clerk_user_id, role, full_name, email, phone, country, timezone")
    .single();

  if (error) {
    throw new Error(error.message);
  }

  return data as AppProfile;
}