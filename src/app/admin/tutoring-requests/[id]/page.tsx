import Link from "next/link";
import { notFound } from "next/navigation";

import { createSupabaseAdminClient } from "@/lib/supabase";
import {
  assignProviderToRequest,
  cancelAssignment,
} from "@/server/actions/assignments";
import { updateTutoringRequestStatus } from "@/server/actions/admin-requests";
import {
  createTutoringSession,
  updateTutoringSessionStatus,
} from "@/server/actions/sessions";

export const dynamic = "force-dynamic";

type PageProps = {
  params: Promise<{
    id: string;
  }>;
  searchParams?: Promise<{
    updated?: string;
    assigned?: string;
    assignment_cancelled?: string;
    session_created?: string;
    session_updated?: string;
  }>;
};

const REQUEST_STATUSES = [
  "new",
  "reviewing",
  "assigned",
  "quoted",
  "payment_pending",
  "confirmed",
  "in_progress",
  "delivered",
  "completed",
  "cancelled",
  "refunded",
  "disputed",
];

const ASSIGNMENT_STATUSES = [
  "proposed",
  "accepted",
  "confirmed",
  "completed",
  "cancelled",
];

const SESSION_STATUSES = ["scheduled", "completed", "cancelled", "no_show"];

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

function formatStatus(status: string) {
  return status.replaceAll("_", " ");
}

function getCategoryName(request: any) {
  const category = request.service_categories;

  if (Array.isArray(category)) {
    return category[0]?.name ?? "Uncategorized";
  }

  return category?.name ?? "Uncategorized";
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
    "Unnamed provider"
  );
}

function formatProviderType(value: string | null | undefined) {
  if (!value) {
    return "Provider";
  }

  if (value === "both") {
    return "Tutor + Freelancer";
  }

  return value.charAt(0).toUpperCase() + value.slice(1);
}

function getSessionProviderName(session: any) {
  const provider = session.provider_profiles;

  if (Array.isArray(provider)) {
    return getProviderName(provider[0]);
  }

  return getProviderName(provider);
}

function sessionStatusClass(status: string) {
  if (status === "scheduled") {
    return "bg-blue-50 text-blue-700";
  }

  if (status === "completed") {
    return "bg-green-50 text-green-700";
  }

  if (status === "cancelled" || status === "no_show") {
    return "bg-red-50 text-red-700";
  }

  return "bg-gray-100 text-gray-700";
}

function DetailRow({
  label,
  value,
}: {
  label: string;
  value: string | number | null | undefined;
}) {
  if (value === null || typeof value === "undefined" || value === "") {
    return null;
  }

  return (
    <div className="border-b py-4">
      <div className="text-sm font-medium text-gray-500">{label}</div>
      <div className="mt-1 whitespace-pre-wrap text-gray-900">{value}</div>
    </div>
  );
}

export default async function AdminTutoringRequestDetailPage({
  params,
  searchParams,
}: PageProps) {
  const { id } = await params;
  const query = searchParams ? await searchParams : {};
  const supabase = createSupabaseAdminClient();

  const { data: request, error } = await supabase
    .from("tutoring_requests")
    .select(
      `
      id,
      contact_name,
      contact_email,
      contact_phone,
      student_name,
      student_age_band,
      level,
      learning_goal,
      preferred_days,
      preferred_times,
      budget,
      currency,
      status,
      admin_notes,
      created_at,
      updated_at,
      service_categories (
        name
      )
    `
    )
    .eq("id", id)
    .maybeSingle();

  if (error) {
    throw new Error(error.message);
  }

  if (!request) {
    notFound();
  }

  const { data: providersData, error: providersError } = await supabase
    .from("provider_profiles")
    .select(
      `
      id,
      provider_type,
      headline,
      skills,
      is_active,
      profiles (
        full_name,
        email
      )
    `
    )
    .eq("is_active", true)
    .in("provider_type", ["tutor", "both"])
    .order("created_at", { ascending: false });

  if (providersError) {
    throw new Error(providersError.message);
  }

  const providers = providersData ?? [];

  const { data: assignmentsData, error: assignmentsError } = await supabase
    .from("assignments")
    .select(
      `
      id,
      provider_id,
      status,
      internal_notes,
      created_at,
      provider_profiles (
        id,
        provider_type,
        headline,
        profiles (
          full_name,
          email
        )
      )
    `
    )
    .eq("request_type", "tutoring")
    .eq("tutoring_request_id", id)
    .neq("status", "cancelled")
    .order("created_at", { ascending: false })
    .limit(5);

  if (assignmentsError) {
    throw new Error(assignmentsError.message);
  }

  const assignments = assignmentsData ?? [];
  const currentAssignment = assignments[0] ?? null;

  const { data: sessionsData, error: sessionsError } = await supabase
    .from("sessions")
    .select(
      `
      id,
      provider_id,
      starts_at,
      ends_at,
      meeting_link,
      status,
      session_notes,
      created_at,
      provider_profiles (
        id,
        provider_type,
        headline,
        profiles (
          full_name,
          email
        )
      )
    `
    )
    .eq("tutoring_request_id", id)
    .order("starts_at", { ascending: true });

  if (sessionsError) {
    throw new Error(sessionsError.message);
  }

  const sessions = sessionsData ?? [];

  return (
    <main className="mx-auto max-w-6xl px-6 py-10">
      <div className="mb-8">
        <Link
          href="/admin/tutoring-requests"
          className="text-sm text-gray-600 hover:text-black"
        >
          ← Back to tutoring requests
        </Link>

        <div className="mt-6 flex flex-col justify-between gap-4 md:flex-row md:items-start">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wide text-gray-500">
              Tutoring request
            </p>

            <h1 className="mt-3 text-3xl font-bold tracking-tight">
              {request.contact_name}
            </h1>

            <p className="mt-2 text-gray-600">
              {getCategoryName(request)} · submitted{" "}
              {formatDate(request.created_at)}
            </p>
          </div>

          <span className="rounded-full bg-gray-100 px-4 py-2 text-sm font-medium capitalize text-gray-700">
            {formatStatus(request.status)}
          </span>
        </div>

        {query.updated === "1" ? (
          <div className="mt-6 rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">
            Request updated successfully.
          </div>
        ) : null}

        {query.assigned === "1" ? (
          <div className="mt-6 rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">
            Provider assigned successfully.
          </div>
        ) : null}

        {query.assignment_cancelled === "1" ? (
          <div className="mt-6 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
            Assignment cancelled.
          </div>
        ) : null}

        {query.session_created === "1" ? (
          <div className="mt-6 rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">
            Tutoring session created successfully.
          </div>
        ) : null}

        {query.session_updated === "1" ? (
          <div className="mt-6 rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">
            Tutoring session updated successfully.
          </div>
        ) : null}
      </div>

      <div className="grid gap-8 lg:grid-cols-[1fr_380px]">
        <div className="space-y-8">
          <section className="rounded-2xl border bg-white p-6 shadow-sm">
            <h2 className="text-xl font-semibold">Request details</h2>

            <div className="mt-4">
              <DetailRow label="Client name" value={request.contact_name} />
              <DetailRow label="Email" value={request.contact_email} />
              <DetailRow label="Phone" value={request.contact_phone} />
              <DetailRow label="Student name" value={request.student_name} />
              <DetailRow
                label="Student age / grade"
                value={request.student_age_band}
              />
              <DetailRow label="Category" value={getCategoryName(request)} />
              <DetailRow label="Level" value={request.level} />
              <DetailRow label="Learning goal" value={request.learning_goal} />
              <DetailRow label="Preferred days" value={request.preferred_days} />
              <DetailRow
                label="Preferred times"
                value={request.preferred_times}
              />
              <DetailRow
                label="Budget"
                value={
                  request.budget
                    ? `${request.currency} ${request.budget}`
                    : "Not provided"
                }
              />
              <DetailRow label="Created" value={formatDate(request.created_at)} />
              <DetailRow label="Updated" value={formatDate(request.updated_at)} />
            </div>
          </section>

          <section className="rounded-2xl border bg-white p-6 shadow-sm">
            <h2 className="text-xl font-semibold">Tutoring sessions</h2>

            <p className="mt-2 text-sm text-gray-600">
              Create and manage scheduled tutoring sessions for this request.
            </p>

            {providers.length === 0 ? (
              <div className="mt-5 rounded-lg border bg-gray-50 p-4 text-sm text-gray-600">
                No active tutoring providers found.
                <Link
                  href="/admin/providers/new"
                  className="mt-3 block font-medium text-blue-600 hover:underline"
                >
                  Add provider →
                </Link>
              </div>
            ) : (
              <form
                action={createTutoringSession}
                className="mt-6 rounded-xl border bg-gray-50 p-4"
              >
                <input
                  type="hidden"
                  name="tutoringRequestId"
                  value={request.id}
                />

                <div className="grid gap-4 md:grid-cols-2">
                  <div>
                    <label
                      htmlFor="sessionProviderId"
                      className="block text-sm font-medium text-gray-900"
                    >
                      Provider
                    </label>

                    <select
                      id="sessionProviderId"
                      name="providerId"
                      required
                      defaultValue={currentAssignment?.provider_id ?? ""}
                      className="mt-2 w-full rounded-md border px-3 py-2 outline-none focus:ring-2 focus:ring-black"
                    >
                      <option value="" disabled>
                        Choose provider
                      </option>

                      {providers.map((provider: any) => (
                        <option key={provider.id} value={provider.id}>
                          {getProviderName(provider)} ·{" "}
                          {formatProviderType(provider.provider_type)}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="meetingLink"
                      className="block text-sm font-medium text-gray-900"
                    >
                      Meeting link
                    </label>

                    <input
                      id="meetingLink"
                      name="meetingLink"
                      type="url"
                      className="mt-2 w-full rounded-md border px-3 py-2 outline-none focus:ring-2 focus:ring-black"
                      placeholder="https://meet.google.com/..."
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="startsAt"
                      className="block text-sm font-medium text-gray-900"
                    >
                      Starts at
                    </label>

                    <input
                      id="startsAt"
                      name="startsAt"
                      type="datetime-local"
                      required
                      className="mt-2 w-full rounded-md border px-3 py-2 outline-none focus:ring-2 focus:ring-black"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="endsAt"
                      className="block text-sm font-medium text-gray-900"
                    >
                      Ends at
                    </label>

                    <input
                      id="endsAt"
                      name="endsAt"
                      type="datetime-local"
                      required
                      className="mt-2 w-full rounded-md border px-3 py-2 outline-none focus:ring-2 focus:ring-black"
                    />
                  </div>
                </div>

                <div className="mt-4">
                  <label
                    htmlFor="sessionNotes"
                    className="block text-sm font-medium text-gray-900"
                  >
                    Session notes
                  </label>

                  <textarea
                    id="sessionNotes"
                    name="sessionNotes"
                    rows={3}
                    className="mt-2 w-full rounded-md border px-3 py-2 outline-none focus:ring-2 focus:ring-black"
                    placeholder="Private or operational notes about this session."
                  />
                </div>

                <button
                  type="submit"
                  className="mt-4 rounded-md bg-black px-5 py-3 text-sm font-medium text-white hover:bg-gray-800"
                >
                  Create session
                </button>
              </form>
            )}

            {sessions.length === 0 ? (
              <div className="mt-6 rounded-lg border bg-white p-5 text-sm text-gray-600">
                No sessions scheduled yet.
              </div>
            ) : (
              <div className="mt-6 space-y-4">
                {sessions.map((session: any) => (
                  <article
                    key={session.id}
                    className="rounded-xl border bg-white p-5"
                  >
                    <div className="flex flex-col justify-between gap-4 md:flex-row md:items-start">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`rounded-full px-3 py-1 text-xs font-medium capitalize ${sessionStatusClass(
                              session.status
                            )}`}
                          >
                            {formatStatus(session.status)}
                          </span>

                          <span className="rounded-full bg-gray-100 px-3 py-1 text-xs font-medium text-gray-700">
                            {getSessionProviderName(session)}
                          </span>
                        </div>

                        <h3 className="mt-3 font-semibold">
                          {formatDate(session.starts_at)} →{" "}
                          {formatDate(session.ends_at)}
                        </h3>

                        {session.meeting_link ? (
                          <a
                            href={session.meeting_link}
                            target="_blank"
                            rel="noreferrer"
                            className="mt-2 inline-block break-all text-sm text-blue-600 hover:underline"
                          >
                            {session.meeting_link}
                          </a>
                        ) : (
                          <p className="mt-2 text-sm text-gray-500">
                            No meeting link added.
                          </p>
                        )}

                        {session.session_notes ? (
                          <p className="mt-3 whitespace-pre-wrap text-sm text-gray-600">
                            {session.session_notes}
                          </p>
                        ) : null}
                      </div>
                    </div>

                    <form
                      action={updateTutoringSessionStatus}
                      className="mt-5 grid gap-4 border-t pt-5 md:grid-cols-[180px_1fr]"
                    >
                      <input
                        type="hidden"
                        name="tutoringRequestId"
                        value={request.id}
                      />
                      <input type="hidden" name="sessionId" value={session.id} />

                      <div>
                        <label className="block text-sm font-medium text-gray-900">
                          Status
                        </label>

                        <select
                          name="status"
                          defaultValue={session.status}
                          className="mt-2 w-full rounded-md border px-3 py-2 outline-none focus:ring-2 focus:ring-black"
                        >
                          {SESSION_STATUSES.map((status) => (
                            <option key={status} value={status}>
                              {formatStatus(status)}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-900">
                          Meeting link
                        </label>

                        <input
                          name="meetingLink"
                          type="url"
                          defaultValue={session.meeting_link ?? ""}
                          className="mt-2 w-full rounded-md border px-3 py-2 outline-none focus:ring-2 focus:ring-black"
                        />
                      </div>

                      <div className="md:col-span-2">
                        <label className="block text-sm font-medium text-gray-900">
                          Session notes
                        </label>

                        <textarea
                          name="sessionNotes"
                          rows={3}
                          defaultValue={session.session_notes ?? ""}
                          className="mt-2 w-full rounded-md border px-3 py-2 outline-none focus:ring-2 focus:ring-black"
                        />
                      </div>

                      <div className="md:col-span-2">
                        <button
                          type="submit"
                          className="rounded-md border px-4 py-2 text-sm font-medium hover:bg-gray-50"
                        >
                          Update session
                        </button>
                      </div>
                    </form>
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>

        <aside className="space-y-6">
          <section className="rounded-2xl border bg-white p-6 shadow-sm">
            <h2 className="text-xl font-semibold">Assignment</h2>

            {providers.length === 0 ? (
              <div className="mt-4 rounded-lg border bg-gray-50 p-4 text-sm text-gray-600">
                No active tutoring providers found.
                <Link
                  href="/admin/providers/new"
                  className="mt-3 block font-medium text-blue-600 hover:underline"
                >
                  Add provider →
                </Link>
              </div>
            ) : (
              <form action={assignProviderToRequest} className="mt-6 space-y-5">
                <input type="hidden" name="requestType" value="tutoring" />
                <input type="hidden" name="requestId" value={request.id} />

                <div>
                  <label
                    htmlFor="providerId"
                    className="block text-sm font-medium text-gray-900"
                  >
                    Provider
                  </label>

                  <select
                    id="providerId"
                    name="providerId"
                    defaultValue={currentAssignment?.provider_id ?? ""}
                    required
                    className="mt-2 w-full rounded-md border px-3 py-2 outline-none focus:ring-2 focus:ring-black"
                  >
                    <option value="" disabled>
                      Choose provider
                    </option>

                    {providers.map((provider: any) => (
                      <option key={provider.id} value={provider.id}>
                        {getProviderName(provider)} ·{" "}
                        {formatProviderType(provider.provider_type)}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="assignmentStatus"
                    className="block text-sm font-medium text-gray-900"
                  >
                    Assignment status
                  </label>

                  <select
                    id="assignmentStatus"
                    name="assignmentStatus"
                    defaultValue={currentAssignment?.status ?? "proposed"}
                    className="mt-2 w-full rounded-md border px-3 py-2 outline-none focus:ring-2 focus:ring-black"
                  >
                    {ASSIGNMENT_STATUSES.filter(
                      (status) => status !== "cancelled"
                    ).map((status) => (
                      <option key={status} value={status}>
                        {formatStatus(status)}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="assignmentInternalNotes"
                    className="block text-sm font-medium text-gray-900"
                  >
                    Assignment notes
                  </label>

                  <textarea
                    id="assignmentInternalNotes"
                    name="internalNotes"
                    rows={4}
                    defaultValue={currentAssignment?.internal_notes ?? ""}
                    className="mt-2 w-full rounded-md border px-3 py-2 outline-none focus:ring-2 focus:ring-black"
                    placeholder="Private notes for assignment context."
                  />
                </div>

                <button
                  type="submit"
                  className="w-full rounded-md bg-black px-5 py-3 font-medium text-white hover:bg-gray-800"
                >
                  Save assignment
                </button>
              </form>
            )}

            {currentAssignment ? (
              <div className="mt-5 rounded-lg border bg-gray-50 p-4 text-sm">
                <div className="font-medium text-gray-900">
                  Current assignment
                </div>

                <div className="mt-2 text-gray-700">
                  Provider:{" "}
                  {getProviderName(currentAssignment.provider_profiles)}
                </div>

                <div className="mt-1 capitalize text-gray-700">
                  Status: {formatStatus(currentAssignment.status)}
                </div>

                <form action={cancelAssignment} className="mt-4">
                  <input
                    type="hidden"
                    name="assignmentId"
                    value={currentAssignment.id}
                  />
                  <input type="hidden" name="requestType" value="tutoring" />
                  <input type="hidden" name="requestId" value={request.id} />

                  <button
                    type="submit"
                    className="rounded-md border border-red-200 px-3 py-2 text-sm font-medium text-red-700 hover:bg-red-50"
                  >
                    Cancel assignment
                  </button>
                </form>
              </div>
            ) : null}
          </section>

          <section className="rounded-2xl border bg-white p-6 shadow-sm">
            <h2 className="text-xl font-semibold">Admin controls</h2>

            <p className="mt-2 text-sm text-gray-600">
              Change request status, keep private notes, and optionally notify
              the client.
            </p>

            <form action={updateTutoringRequestStatus} className="mt-6 space-y-5">
              <input type="hidden" name="id" value={request.id} />

              <div>
                <label
                  htmlFor="status"
                  className="block text-sm font-medium text-gray-900"
                >
                  Request status
                </label>

                <select
                  id="status"
                  name="status"
                  defaultValue={request.status}
                  className="mt-2 w-full rounded-md border px-3 py-2 outline-none focus:ring-2 focus:ring-black"
                >
                  {REQUEST_STATUSES.map((status) => (
                    <option key={status} value={status}>
                      {formatStatus(status)}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="adminNotes"
                  className="block text-sm font-medium text-gray-900"
                >
                  Internal notes
                </label>

                <textarea
                  id="adminNotes"
                  name="adminNotes"
                  rows={6}
                  defaultValue={request.admin_notes ?? ""}
                  className="mt-2 w-full rounded-md border px-3 py-2 outline-none focus:ring-2 focus:ring-black"
                  placeholder="Private admin notes."
                />
              </div>

              <label className="flex items-start gap-3 rounded-lg border bg-gray-50 p-3 text-sm">
                <input
                  type="checkbox"
                  name="notifyClient"
                  defaultChecked
                  className="mt-1"
                />

                <span>
                  <span className="font-medium text-gray-900">
                    Notify client by email
                  </span>
                  <span className="mt-1 block text-gray-600">
                    Internal notes are never included.
                  </span>
                </span>
              </label>

              <button
                type="submit"
                className="w-full rounded-md bg-black px-5 py-3 font-medium text-white hover:bg-gray-800"
              >
                Save status
              </button>
            </form>
          </section>
        </aside>
      </div>
    </main>
  );
}