import Link from "next/link";

import { createSupabaseAdminClient } from "@/lib/supabase";

export const dynamic = "force-dynamic";

type PageProps = {
  searchParams?: Promise<{
    q?: string;
    type?: string;
    active?: string;
  }>;
};

type ProviderRow = {
  id: string;
  provider_type: string;
  headline: string | null;
  bio: string | null;
  skills: string[] | null;
  languages: string[] | null;
  timezone: string | null;
  hourly_rate: number | string | null;
  currency: string;
  is_active: boolean;
  created_at: string;
  profiles:
    | {
        id: string;
        full_name: string | null;
        email: string | null;
        phone: string | null;
        country: string | null;
      }
    | {
        id: string;
        full_name: string | null;
        email: string | null;
        phone: string | null;
        country: string | null;
      }[]
    | null;
};

function getProfile(provider: ProviderRow) {
  const profile = provider.profiles;

  if (Array.isArray(profile)) {
    return profile[0] ?? null;
  }

  return profile;
}

function sanitize(value?: string) {
  return (value ?? "").trim().toLowerCase();
}

function formatProviderType(value: string) {
  if (value === "both") {
    return "Tutor + Freelancer";
  }

  return value.charAt(0).toUpperCase() + value.slice(1);
}

function formatRate(provider: ProviderRow) {
  if (
    provider.hourly_rate === null ||
    typeof provider.hourly_rate === "undefined"
  ) {
    return "No hourly rate";
  }

  return `${provider.currency} ${provider.hourly_rate}/hr`;
}

function formatList(items: string[] | null | undefined) {
  if (!items || items.length === 0) {
    return "Not provided";
  }

  return items.join(", ");
}

function providerMatchesSearch(provider: ProviderRow, query: string) {
  if (!query) {
    return true;
  }

  const profile = getProfile(provider);

  const haystack = [
    profile?.full_name,
    profile?.email,
    profile?.phone,
    profile?.country,
    provider.provider_type,
    provider.headline,
    provider.bio,
    provider.timezone,
    ...(provider.skills ?? []),
    ...(provider.languages ?? []),
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();

  return haystack.includes(query);
}

export default async function AdminProvidersPage({ searchParams }: PageProps) {
  const params = searchParams ? await searchParams : {};

  const searchQuery = sanitize(params.q);
  const selectedType = params.type || "all";
  const selectedActive = params.active || "all";

  const supabase = createSupabaseAdminClient();

  const { data, error } = await supabase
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
      is_active,
      created_at,
      profiles (
        id,
        full_name,
        email,
        phone,
        country
      )
    `
    )
    .order("created_at", { ascending: false })
    .limit(200);

  if (error) {
    throw new Error(error.message);
  }

  let providers = (data ?? []) as unknown as ProviderRow[];

  providers = providers.filter((provider) => {
    const typeMatches =
      selectedType === "all" || provider.provider_type === selectedType;

    const activeMatches =
      selectedActive === "all" ||
      (selectedActive === "active" && provider.is_active) ||
      (selectedActive === "inactive" && !provider.is_active);

    const searchMatches = providerMatchesSearch(provider, searchQuery);

    return typeMatches && activeMatches && searchMatches;
  });

  return (
    <main className="mx-auto max-w-7xl px-6 py-10">
      <div className="mb-8 flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div>
          <Link href="/admin" className="text-sm text-gray-600 hover:text-black">
            ← Back to admin
          </Link>

          <h1 className="mt-4 text-3xl font-bold tracking-tight">
            Team providers
          </h1>

          <p className="mt-2 text-gray-600">
            Manage the tutors and freelancers available inside your team.
          </p>
        </div>

        <Link
          href="/admin/providers/new"
          className="rounded-md bg-black px-4 py-2 text-sm font-medium text-white hover:bg-gray-800"
        >
          Add provider
        </Link>
      </div>

      <form
        method="GET"
        className="mb-6 grid gap-3 rounded-2xl border bg-white p-4 shadow-sm md:grid-cols-[1fr_200px_200px_auto_auto]"
      >
        <div>
          <label
            htmlFor="q"
            className="mb-1 block text-xs font-medium uppercase tracking-wide text-gray-500"
          >
            Search
          </label>

          <input
            id="q"
            name="q"
            type="search"
            defaultValue={searchQuery}
            placeholder="Search name, email, skill, language..."
            className="w-full rounded-md border px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-black"
          />
        </div>

        <div>
          <label
            htmlFor="type"
            className="mb-1 block text-xs font-medium uppercase tracking-wide text-gray-500"
          >
            Type
          </label>

          <select
            id="type"
            name="type"
            defaultValue={selectedType}
            className="w-full rounded-md border px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-black"
          >
            <option value="all">All types</option>
            <option value="tutor">Tutor</option>
            <option value="freelancer">Freelancer</option>
            <option value="both">Tutor + Freelancer</option>
          </select>
        </div>

        <div>
          <label
            htmlFor="active"
            className="mb-1 block text-xs font-medium uppercase tracking-wide text-gray-500"
          >
            Status
          </label>

          <select
            id="active"
            name="active"
            defaultValue={selectedActive}
            className="w-full rounded-md border px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-black"
          >
            <option value="all">All statuses</option>
            <option value="active">Active only</option>
            <option value="inactive">Inactive only</option>
          </select>
        </div>

        <div className="flex items-end">
          <button
            type="submit"
            className="w-full rounded-md bg-black px-4 py-2 text-sm font-medium text-white hover:bg-gray-800"
          >
            Apply
          </button>
        </div>

        <div className="flex items-end">
          <Link
            href="/admin/providers"
            className="w-full rounded-md border px-4 py-2 text-center text-sm font-medium hover:bg-gray-50"
          >
            Reset
          </Link>
        </div>
      </form>

      <div className="mb-4 flex flex-col justify-between gap-2 text-sm text-gray-600 md:flex-row md:items-center">
        <p>
          Showing{" "}
          <span className="font-medium text-gray-900">{providers.length}</span>{" "}
          provider{providers.length === 1 ? "" : "s"}.
        </p>

        <p>Latest 200 providers shown.</p>
      </div>

      {providers.length === 0 ? (
        <div className="rounded-2xl border bg-white p-10 text-center shadow-sm">
          <h2 className="text-xl font-semibold">No providers found</h2>

          <p className="mt-2 text-gray-600">
            Add your first tutor or freelancer to start building the internal
            team directory.
          </p>

          <Link
            href="/admin/providers/new"
            className="mt-5 inline-block rounded-md bg-black px-4 py-2 text-sm font-medium text-white hover:bg-gray-800"
          >
            Add provider
          </Link>
        </div>
      ) : (
        <div className="grid gap-4">
          {providers.map((provider) => {
            const profile = getProfile(provider);

            return (
              <article
                key={provider.id}
                className="rounded-2xl border bg-white p-5 shadow-sm"
              >
                <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-start">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-medium ${
                          provider.is_active
                            ? "bg-green-50 text-green-700"
                            : "bg-gray-100 text-gray-600"
                        }`}
                      >
                        {provider.is_active ? "Active" : "Inactive"}
                      </span>

                      <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700">
                        {formatProviderType(provider.provider_type)}
                      </span>
                    </div>

                    <h2 className="mt-3 text-xl font-semibold">
                      {profile?.full_name || "Unnamed provider"}
                    </h2>

                    <p className="mt-1 text-sm text-gray-600">
                      {profile?.email || "No email"}
                      {profile?.phone ? ` · ${profile.phone}` : ""}
                    </p>

                    {provider.headline ? (
                      <p className="mt-3 font-medium text-gray-900">
                        {provider.headline}
                      </p>
                    ) : null}

                    {provider.bio ? (
                      <p className="mt-2 max-w-4xl text-sm leading-6 text-gray-600">
                        {provider.bio}
                      </p>
                    ) : null}

                    <div className="mt-4 grid gap-3 text-sm text-gray-600 md:grid-cols-3">
                      <div>
                        <span className="font-medium text-gray-900">
                          Skills:
                        </span>{" "}
                        {formatList(provider.skills)}
                      </div>

                      <div>
                        <span className="font-medium text-gray-900">
                          Languages:
                        </span>{" "}
                        {formatList(provider.languages)}
                      </div>

                      <div>
                        <span className="font-medium text-gray-900">Rate:</span>{" "}
                        {formatRate(provider)}
                      </div>
                    </div>
                  </div>

                  <div className="flex shrink-0 gap-2">
                    <Link
                      href={`/admin/providers/${provider.id}`}
                      className="rounded-md bg-black px-4 py-2 text-sm font-medium text-white hover:bg-gray-800"
                    >
                      View / edit
                    </Link>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </main>
  );
}