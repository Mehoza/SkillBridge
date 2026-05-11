import Link from "next/link";
import { notFound } from "next/navigation";

import { createSupabaseAdminClient } from "@/lib/supabase";
import { updateProvider } from "@/server/actions/providers";

export const dynamic = "force-dynamic";

type PageProps = {
  params: Promise<{
    id: string;
  }>;
  searchParams?: Promise<{
    created?: string;
    updated?: string;
  }>;
};

function getProfile(provider: any) {
  const profile = provider.profiles;

  if (Array.isArray(profile)) {
    return profile[0] ?? null;
  }

  return profile;
}

function listToText(value: string[] | null | undefined) {
  if (!value || value.length === 0) {
    return "";
  }

  return value.join("\n");
}

export default async function ProviderDetailPage({
  params,
  searchParams,
}: PageProps) {
  const { id } = await params;
  const query = searchParams ? await searchParams : {};

  const supabase = createSupabaseAdminClient();

  const { data: provider, error } = await supabase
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
      project_rate_notes,
      internal_notes,
      is_active,
      created_at,
      updated_at,
      profiles (
        id,
        full_name,
        email,
        phone,
        country,
        timezone
      )
    `
    )
    .eq("id", id)
    .maybeSingle();

  if (error) {
    throw new Error(error.message);
  }

  if (!provider) {
    notFound();
  }

  const profile = getProfile(provider);

  return (
    <main className="mx-auto max-w-5xl px-6 py-10">
      <div className="mb-8">
        <Link href="/admin/providers" className="text-sm text-gray-600 hover:text-black">
          ← Back to providers
        </Link>

        <div className="mt-4 flex flex-col justify-between gap-4 md:flex-row md:items-start">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">
              {profile?.full_name || "Provider"}
            </h1>

            <p className="mt-2 text-gray-600">
              Edit provider profile, skills, rates, and internal notes.
            </p>
          </div>

          <span
            className={`w-fit rounded-full px-3 py-1 text-sm font-medium ${
              provider.is_active
                ? "bg-green-50 text-green-700"
                : "bg-gray-100 text-gray-600"
            }`}
          >
            {provider.is_active ? "Active" : "Inactive"}
          </span>
        </div>

        {query.created === "1" ? (
          <div className="mt-6 rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">
            Provider created successfully.
          </div>
        ) : null}

        {query.updated === "1" ? (
          <div className="mt-6 rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">
            Provider updated successfully.
          </div>
        ) : null}
      </div>

      <form
        action={updateProvider}
        className="rounded-2xl border bg-white p-6 shadow-sm"
      >
        <input type="hidden" name="providerId" value={provider.id} />

        <div className="grid gap-8 lg:grid-cols-2">
          <section>
            <h2 className="text-xl font-semibold">Basic information</h2>

            <div className="mt-5 space-y-5">
              <div>
                <label
                  htmlFor="fullName"
                  className="block text-sm font-medium text-gray-900"
                >
                  Full name *
                </label>

                <input
                  id="fullName"
                  name="fullName"
                  type="text"
                  required
                  defaultValue={profile?.full_name ?? ""}
                  className="mt-2 w-full rounded-md border px-3 py-2 outline-none focus:ring-2 focus:ring-black"
                />
              </div>

              <div>
                <label
                  htmlFor="email"
                  className="block text-sm font-medium text-gray-900"
                >
                  Email *
                </label>

                <input
                  id="email"
                  name="email"
                  type="email"
                  required
                  defaultValue={profile?.email ?? ""}
                  className="mt-2 w-full rounded-md border px-3 py-2 outline-none focus:ring-2 focus:ring-black"
                />
              </div>

              <div>
                <label
                  htmlFor="phone"
                  className="block text-sm font-medium text-gray-900"
                >
                  Phone / WhatsApp
                </label>

                <input
                  id="phone"
                  name="phone"
                  type="text"
                  defaultValue={profile?.phone ?? ""}
                  className="mt-2 w-full rounded-md border px-3 py-2 outline-none focus:ring-2 focus:ring-black"
                />
              </div>

              <div className="grid gap-5 md:grid-cols-2">
                <div>
                  <label
                    htmlFor="country"
                    className="block text-sm font-medium text-gray-900"
                  >
                    Country
                  </label>

                  <input
                    id="country"
                    name="country"
                    type="text"
                    defaultValue={profile?.country ?? ""}
                    className="mt-2 w-full rounded-md border px-3 py-2 outline-none focus:ring-2 focus:ring-black"
                  />
                </div>

                <div>
                  <label
                    htmlFor="timezone"
                    className="block text-sm font-medium text-gray-900"
                  >
                    Timezone
                  </label>

                  <input
                    id="timezone"
                    name="timezone"
                    type="text"
                    defaultValue={provider.timezone ?? profile?.timezone ?? "UTC"}
                    className="mt-2 w-full rounded-md border px-3 py-2 outline-none focus:ring-2 focus:ring-black"
                  />
                </div>
              </div>
            </div>
          </section>

          <section>
            <h2 className="text-xl font-semibold">Provider profile</h2>

            <div className="mt-5 space-y-5">
              <div>
                <label
                  htmlFor="providerType"
                  className="block text-sm font-medium text-gray-900"
                >
                  Provider type *
                </label>

                <select
                  id="providerType"
                  name="providerType"
                  required
                  defaultValue={provider.provider_type}
                  className="mt-2 w-full rounded-md border px-3 py-2 outline-none focus:ring-2 focus:ring-black"
                >
                  <option value="tutor">Tutor only</option>
                  <option value="freelancer">Freelancer only</option>
                  <option value="both">Tutor + freelancer</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="headline"
                  className="block text-sm font-medium text-gray-900"
                >
                  Headline
                </label>

                <input
                  id="headline"
                  name="headline"
                  type="text"
                  defaultValue={provider.headline ?? ""}
                  className="mt-2 w-full rounded-md border px-3 py-2 outline-none focus:ring-2 focus:ring-black"
                />
              </div>

              <div>
                <label
                  htmlFor="bio"
                  className="block text-sm font-medium text-gray-900"
                >
                  Bio
                </label>

                <textarea
                  id="bio"
                  name="bio"
                  rows={5}
                  defaultValue={provider.bio ?? ""}
                  className="mt-2 w-full rounded-md border px-3 py-2 outline-none focus:ring-2 focus:ring-black"
                />
              </div>
            </div>
          </section>
        </div>

        <div className="mt-8 grid gap-8 lg:grid-cols-2">
          <section>
            <h2 className="text-xl font-semibold">Skills and languages</h2>

            <div className="mt-5 space-y-5">
              <div>
                <label
                  htmlFor="skills"
                  className="block text-sm font-medium text-gray-900"
                >
                  Skills
                </label>

                <textarea
                  id="skills"
                  name="skills"
                  rows={5}
                  defaultValue={listToText(provider.skills)}
                  className="mt-2 w-full rounded-md border px-3 py-2 outline-none focus:ring-2 focus:ring-black"
                />
              </div>

              <div>
                <label
                  htmlFor="languages"
                  className="block text-sm font-medium text-gray-900"
                >
                  Languages
                </label>

                <input
                  id="languages"
                  name="languages"
                  type="text"
                  defaultValue={listToText(provider.languages)}
                  className="mt-2 w-full rounded-md border px-3 py-2 outline-none focus:ring-2 focus:ring-black"
                />
              </div>
            </div>
          </section>

          <section>
            <h2 className="text-xl font-semibold">Rates and notes</h2>

            <div className="mt-5 space-y-5">
              <div className="grid gap-5 md:grid-cols-2">
                <div>
                  <label
                    htmlFor="hourlyRate"
                    className="block text-sm font-medium text-gray-900"
                  >
                    Hourly rate
                  </label>

                  <input
                    id="hourlyRate"
                    name="hourlyRate"
                    type="number"
                    min="0"
                    step="1"
                    defaultValue={provider.hourly_rate ?? ""}
                    className="mt-2 w-full rounded-md border px-3 py-2 outline-none focus:ring-2 focus:ring-black"
                  />
                </div>

                <div>
                  <label
                    htmlFor="currency"
                    className="block text-sm font-medium text-gray-900"
                  >
                    Currency
                  </label>

                  <select
                    id="currency"
                    name="currency"
                    defaultValue={provider.currency ?? "USD"}
                    className="mt-2 w-full rounded-md border px-3 py-2 outline-none focus:ring-2 focus:ring-black"
                  >
                    <option value="USD">USD</option>
                    <option value="EUR">EUR</option>
                    <option value="GBP">GBP</option>
                    <option value="CAD">CAD</option>
                    <option value="NGN">NGN</option>
                    <option value="GHS">GHS</option>
                  </select>
                </div>
              </div>

              <div>
                <label
                  htmlFor="projectRateNotes"
                  className="block text-sm font-medium text-gray-900"
                >
                  Project rate notes
                </label>

                <textarea
                  id="projectRateNotes"
                  name="projectRateNotes"
                  rows={4}
                  defaultValue={provider.project_rate_notes ?? ""}
                  className="mt-2 w-full rounded-md border px-3 py-2 outline-none focus:ring-2 focus:ring-black"
                />
              </div>

              <div>
                <label
                  htmlFor="internalNotes"
                  className="block text-sm font-medium text-gray-900"
                >
                  Internal notes
                </label>

                <textarea
                  id="internalNotes"
                  name="internalNotes"
                  rows={4}
                  defaultValue={provider.internal_notes ?? ""}
                  className="mt-2 w-full rounded-md border px-3 py-2 outline-none focus:ring-2 focus:ring-black"
                />
              </div>

              <label className="flex items-start gap-3 rounded-lg border bg-gray-50 p-3 text-sm">
                <input
                  type="checkbox"
                  name="isActive"
                  defaultChecked={provider.is_active}
                  className="mt-1"
                />

                <span>
                  <span className="font-medium text-gray-900">
                    Active provider
                  </span>
                  <span className="mt-1 block text-gray-600">
                    Active providers are available for future assignment.
                  </span>
                </span>
              </label>
            </div>
          </section>
        </div>

        <div className="mt-8 flex flex-wrap justify-end gap-3 border-t pt-6">
          <Link
            href="/admin/providers"
            className="rounded-md border px-5 py-3 font-medium hover:bg-gray-50"
          >
            Back
          </Link>

          <button
            type="submit"
            className="rounded-md bg-black px-5 py-3 font-medium text-white hover:bg-gray-800"
          >
            Save provider
          </button>
        </div>
      </form>
    </main>
  );
}