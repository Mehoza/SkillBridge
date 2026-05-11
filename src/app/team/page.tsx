import Link from "next/link";

import { ensureCurrentUserProfile } from "@/lib/auth";
import { createSupabaseAdminClient } from "@/lib/supabase";

export const dynamic = "force-dynamic";

function formatProviderType(value: string | null | undefined) {
  if (!value) {
    return "Provider";
  }

  if (value === "both") {
    return "Tutor + Freelancer";
  }

  return value.charAt(0).toUpperCase() + value.slice(1);
}

export default async function TeamPage() {
  const profile = await ensureCurrentUserProfile();
  const supabase = createSupabaseAdminClient();

  const { data: provider, error: providerError } = await supabase
    .from("provider_profiles")
    .select(
      `
      id,
      provider_type,
      headline,
      bio,
      skills,
      languages,
      timezone,
      hourly_rate,
      currency,
      is_active
    `
    )
    .eq("profile_id", profile.id)
    .maybeSingle();

  if (providerError) {
    throw new Error(providerError.message);
  }

  let availabilityCount = 0;

  if (provider) {
    const { count, error: availabilityError } = await supabase
      .from("provider_availability")
      .select("id", {
        count: "exact",
        head: true,
      })
      .eq("provider_id", provider.id)
      .eq("is_active", true);

    if (availabilityError) {
      throw new Error(availabilityError.message);
    }

    availabilityCount = count ?? 0;
  }

  return (
    <main className="mx-auto max-w-6xl px-6 py-10">
      <div className="mb-10">
        <Link href="/dashboard" className="text-sm text-gray-600 hover:text-black">
          ← Back to dashboard
        </Link>

        <p className="mt-8 text-sm font-semibold uppercase tracking-wide text-gray-500">
          Team area
        </p>

        <h1 className="mt-3 text-3xl font-bold tracking-tight">
          Welcome, {profile.full_name || "team member"}.
        </h1>

        <p className="mt-2 text-gray-600">
          Manage your internal team profile and availability.
        </p>
      </div>

      {!provider ? (
        <section className="rounded-2xl border bg-white p-8 shadow-sm">
          <h2 className="text-xl font-semibold">No provider profile linked</h2>

          <p className="mt-3 max-w-2xl text-gray-600">
            Your account is allowed to access the team area, but no provider
            profile is linked to your email yet. An admin should add a provider
            profile using this email:
          </p>

          <div className="mt-4 rounded-lg bg-gray-50 px-4 py-3 font-medium text-gray-900">
            {profile.email}
          </div>

          {profile.role === "admin" ? (
            <Link
              href="/admin/providers/new"
              className="mt-5 inline-block rounded-md bg-black px-4 py-2 text-sm font-medium text-white hover:bg-gray-800"
            >
              Add provider profile
            </Link>
          ) : null}
        </section>
      ) : (
        <>
          <section className="grid gap-6 md:grid-cols-3">
            <div className="rounded-2xl border bg-white p-6 shadow-sm">
              <div className="text-sm font-medium text-gray-500">Profile</div>

              <h2 className="mt-3 text-xl font-semibold">
                {formatProviderType(provider.provider_type)}
              </h2>

              <p className="mt-2 text-sm text-gray-600">
                {provider.headline || "No headline added yet."}
              </p>
            </div>

            <div className="rounded-2xl border bg-white p-6 shadow-sm">
              <div className="text-sm font-medium text-gray-500">
                Active availability
              </div>

              <div className="mt-3 text-4xl font-bold">{availabilityCount}</div>

              <p className="mt-2 text-sm text-gray-600">
                Active weekly availability slots.
              </p>
            </div>

            <div className="rounded-2xl border bg-white p-6 shadow-sm">
              <div className="text-sm font-medium text-gray-500">Status</div>

              <div
                className={`mt-3 inline-flex rounded-full px-3 py-1 text-sm font-medium ${
                  provider.is_active
                    ? "bg-green-50 text-green-700"
                    : "bg-gray-100 text-gray-600"
                }`}
              >
                {provider.is_active ? "Active" : "Inactive"}
              </div>

              <p className="mt-3 text-sm text-gray-600">
                Admin controls whether providers are available for assignment.
              </p>
            </div>
          </section>

          <section className="mt-8 rounded-2xl border bg-white p-6 shadow-sm">
            <h2 className="text-xl font-semibold">Provider summary</h2>

            <div className="mt-5 grid gap-6 md:grid-cols-2">
              <div>
                <div className="text-sm font-medium text-gray-500">Email</div>
                <div className="mt-1 text-gray-900">{profile.email}</div>
              </div>

              <div>
                <div className="text-sm font-medium text-gray-500">
                  Timezone
                </div>
                <div className="mt-1 text-gray-900">
                  {provider.timezone || profile.timezone || "UTC"}
                </div>
              </div>

              <div>
                <div className="text-sm font-medium text-gray-500">Skills</div>
                <div className="mt-1 text-gray-900">
                  {provider.skills && provider.skills.length > 0
                    ? provider.skills.join(", ")
                    : "No skills added yet."}
                </div>
              </div>

              <div>
                <div className="text-sm font-medium text-gray-500">
                  Languages
                </div>
                <div className="mt-1 text-gray-900">
                  {provider.languages && provider.languages.length > 0
                    ? provider.languages.join(", ")
                    : "No languages added yet."}
                </div>
              </div>
            </div>

            {provider.bio ? (
              <div className="mt-6">
                <div className="text-sm font-medium text-gray-500">Bio</div>
                <p className="mt-1 max-w-3xl whitespace-pre-wrap text-gray-700">
                  {provider.bio}
                </p>
              </div>
            ) : null}

            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                href="/team/availability"
                className="rounded-md bg-black px-4 py-2 text-sm font-medium text-white hover:bg-gray-800"
              >
                Manage availability
              </Link>

              <Link
                href="/team/assignments"
                className="rounded-md border px-4 py-2 text-sm font-medium hover:bg-gray-50"
              >
                Assignments later
              </Link>
            </div>
          </section>
        </>
      )}
    </main>
  );
}