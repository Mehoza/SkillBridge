import Link from "next/link";

import {
  createProviderAvailability,
  deleteProviderAvailability,
  setProviderAvailabilityActive,
} from "@/server/actions/provider-availability";
import { ensureCurrentUserProfile } from "@/lib/auth";
import { createSupabaseAdminClient } from "@/lib/supabase";

export const dynamic = "force-dynamic";

type PageProps = {
  searchParams?: Promise<{
    created?: string;
    updated?: string;
    deleted?: string;
  }>;
};

type AvailabilitySlot = {
  id: string;
  day_of_week: number;
  start_time: string;
  end_time: string;
  timezone: string;
  is_active: boolean;
  notes: string | null;
  created_at: string;
};

const days = [
  { value: "1", label: "Monday" },
  { value: "2", label: "Tuesday" },
  { value: "3", label: "Wednesday" },
  { value: "4", label: "Thursday" },
  { value: "5", label: "Friday" },
  { value: "6", label: "Saturday" },
  { value: "0", label: "Sunday" },
];

function getDayName(value: number) {
  return days.find((day) => Number(day.value) === value)?.label || "Unknown";
}

function formatTime(value: string) {
  return value.slice(0, 5);
}

function sortSlots(a: AvailabilitySlot, b: AvailabilitySlot) {
  const dayOrder = [1, 2, 3, 4, 5, 6, 0];

  const dayA = dayOrder.indexOf(a.day_of_week);
  const dayB = dayOrder.indexOf(b.day_of_week);

  if (dayA !== dayB) {
    return dayA - dayB;
  }

  return a.start_time.localeCompare(b.start_time);
}

export default async function TeamAvailabilityPage({
  searchParams,
}: PageProps) {
  const query = searchParams ? await searchParams : {};
  const profile = await ensureCurrentUserProfile();
  const supabase = createSupabaseAdminClient();

  const { data: provider, error: providerError } = await supabase
    .from("provider_profiles")
    .select(
      `
      id,
      profile_id,
      provider_type,
      headline,
      timezone,
      is_active
    `
    )
    .eq("profile_id", profile.id)
    .maybeSingle();

  if (providerError) {
    throw new Error(providerError.message);
  }

  if (!provider) {
    return (
      <main className="mx-auto max-w-4xl px-6 py-10">
        <Link href="/team" className="text-sm text-gray-600 hover:text-black">
          ← Back to team area
        </Link>

        <section className="mt-8 rounded-2xl border bg-white p-8 shadow-sm">
          <h1 className="text-2xl font-bold tracking-tight">
            No provider profile linked
          </h1>

          <p className="mt-3 text-gray-600">
            Availability can only be managed after an admin creates a provider
            profile using your account email.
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
      </main>
    );
  }

  const { data: slotsData, error: slotsError } = await supabase
    .from("provider_availability")
    .select(
      `
      id,
      day_of_week,
      start_time,
      end_time,
      timezone,
      is_active,
      notes,
      created_at
    `
    )
    .eq("provider_id", provider.id);

  if (slotsError) {
    throw new Error(slotsError.message);
  }

  const slots = ((slotsData ?? []) as AvailabilitySlot[]).sort(sortSlots);
  const activeCount = slots.filter((slot) => slot.is_active).length;

  return (
    <main className="mx-auto max-w-6xl px-6 py-10">
      <div className="mb-8">
        <Link href="/team" className="text-sm text-gray-600 hover:text-black">
          ← Back to team area
        </Link>

        <div className="mt-6 flex flex-col justify-between gap-4 md:flex-row md:items-start">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wide text-gray-500">
              Team availability
            </p>

            <h1 className="mt-3 text-3xl font-bold tracking-tight">
              Manage availability
            </h1>

            <p className="mt-2 text-gray-600">
              Add the weekly times you are normally available for tutoring or
              project work.
            </p>
          </div>

          <div className="rounded-2xl border bg-white px-5 py-4 text-sm shadow-sm">
            <div className="text-gray-500">Active slots</div>
            <div className="mt-1 text-2xl font-bold">{activeCount}</div>
          </div>
        </div>

        {query.created === "1" ? (
          <div className="mt-6 rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">
            Availability added successfully.
          </div>
        ) : null}

        {query.updated === "1" ? (
          <div className="mt-6 rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">
            Availability updated successfully.
          </div>
        ) : null}

        {query.deleted === "1" ? (
          <div className="mt-6 rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">
            Availability deleted successfully.
          </div>
        ) : null}
      </div>

      <div className="grid gap-8 lg:grid-cols-[380px_1fr]">
        <aside className="h-fit rounded-2xl border bg-white p-6 shadow-sm">
          <h2 className="text-xl font-semibold">Add availability</h2>

          <p className="mt-2 text-sm text-gray-600">
            Select one or more days and one time range.
          </p>

          <form action={createProviderAvailability} className="mt-6 space-y-5">
            <div>
              <div className="mb-2 block text-sm font-medium text-gray-900">
                Days
              </div>

              <div className="grid gap-2">
                {days.map((day) => (
                  <label
                    key={day.value}
                    className="flex items-center gap-3 rounded-md border px-3 py-2 text-sm hover:bg-gray-50"
                  >
                    <input
                      type="checkbox"
                      name="dayOfWeek"
                      value={day.value}
                    />

                    <span>{day.label}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="grid gap-5 md:grid-cols-2">
              <div>
                <label
                  htmlFor="startTime"
                  className="block text-sm font-medium text-gray-900"
                >
                  Start time
                </label>

                <input
                  id="startTime"
                  name="startTime"
                  type="time"
                  required
                  className="mt-2 w-full rounded-md border px-3 py-2 outline-none focus:ring-2 focus:ring-black"
                />
              </div>

              <div>
                <label
                  htmlFor="endTime"
                  className="block text-sm font-medium text-gray-900"
                >
                  End time
                </label>

                <input
                  id="endTime"
                  name="endTime"
                  type="time"
                  required
                  className="mt-2 w-full rounded-md border px-3 py-2 outline-none focus:ring-2 focus:ring-black"
                />
              </div>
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
                defaultValue={provider.timezone || profile.timezone || "UTC"}
                className="mt-2 w-full rounded-md border px-3 py-2 outline-none focus:ring-2 focus:ring-black"
                placeholder="UTC, Europe/Rome, Africa/Casablanca..."
              />
            </div>

            <div>
              <label
                htmlFor="notes"
                className="block text-sm font-medium text-gray-900"
              >
                Notes
              </label>

              <textarea
                id="notes"
                name="notes"
                rows={3}
                className="mt-2 w-full rounded-md border px-3 py-2 outline-none focus:ring-2 focus:ring-black"
                placeholder="Example: Prefer tutoring sessions only during this slot."
              />
            </div>

            <button
              type="submit"
              className="w-full rounded-md bg-black px-5 py-3 font-medium text-white hover:bg-gray-800"
            >
              Add availability
            </button>
          </form>
        </aside>

        <section>
          <h2 className="text-xl font-semibold">Weekly availability</h2>

          <p className="mt-2 text-sm text-gray-600">
            These are the slots currently saved for your provider profile.
          </p>

          {slots.length === 0 ? (
            <div className="mt-5 rounded-2xl border bg-white p-8 text-gray-600 shadow-sm">
              No availability slots added yet.
            </div>
          ) : (
            <div className="mt-5 grid gap-4">
              {slots.map((slot) => (
                <article
                  key={slot.id}
                  className="rounded-2xl border bg-white p-5 shadow-sm"
                >
                  <div className="flex flex-col justify-between gap-4 md:flex-row md:items-start">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-medium ${
                            slot.is_active
                              ? "bg-green-50 text-green-700"
                              : "bg-gray-100 text-gray-600"
                          }`}
                        >
                          {slot.is_active ? "Active" : "Inactive"}
                        </span>

                        <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700">
                          {getDayName(slot.day_of_week)}
                        </span>
                      </div>

                      <h3 className="mt-3 text-lg font-semibold">
                        {formatTime(slot.start_time)} – {formatTime(slot.end_time)}
                      </h3>

                      <p className="mt-1 text-sm text-gray-600">
                        Timezone: {slot.timezone}
                      </p>

                      {slot.notes ? (
                        <p className="mt-3 max-w-2xl text-sm text-gray-600">
                          {slot.notes}
                        </p>
                      ) : null}
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <form action={setProviderAvailabilityActive}>
                        <input type="hidden" name="slotId" value={slot.id} />
                        <input
                          type="hidden"
                          name="isActive"
                          value={slot.is_active ? "false" : "true"}
                        />

                        <button
                          type="submit"
                          className="rounded-md border px-3 py-2 text-sm font-medium hover:bg-gray-50"
                        >
                          {slot.is_active ? "Deactivate" : "Activate"}
                        </button>
                      </form>

                      <form action={deleteProviderAvailability}>
                        <input type="hidden" name="slotId" value={slot.id} />

                        <button
                          type="submit"
                          className="rounded-md border border-red-200 px-3 py-2 text-sm font-medium text-red-700 hover:bg-red-50"
                        >
                          Delete
                        </button>
                      </form>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}