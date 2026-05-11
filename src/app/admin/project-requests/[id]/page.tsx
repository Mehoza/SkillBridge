import Link from "next/link";
import { notFound } from "next/navigation";

import { createSupabaseAdminClient } from "@/lib/supabase";
import {
  assignProviderToRequest,
  cancelAssignment,
} from "@/server/actions/assignments";
import { updateProjectRequestStatus } from "@/server/actions/admin-requests";
import {
  createProjectDeliverable,
  updateProjectDeliverableStatus,
} from "@/server/actions/project-deliverables";

export const dynamic = "force-dynamic";

type PageProps = {
  params: Promise<{
    id: string;
  }>;
  searchParams?: Promise<{
    updated?: string;
    assigned?: string;
    assignment_cancelled?: string;
    deliverable_created?: string;
    deliverable_updated?: string;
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

const DELIVERABLE_STATUSES = [
  "submitted",
  "approved",
  "revision_requested",
];

function formatDateTime(value: string) {
  return new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

function formatDate(value: string | null) {
  if (!value) {
    return "No deadline";
  }

  return new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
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

function getDeliverableProviderName(deliverable: any) {
  const provider = Array.isArray(deliverable.provider_profiles)
    ? deliverable.provider_profiles[0]
    : deliverable.provider_profiles;

  return getProviderName(provider);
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

function formatBudget(request: any) {
  if (request.budget_min && request.budget_max) {
    return `${request.currency} ${request.budget_min} - ${request.budget_max}`;
  }

  if (request.budget_min) {
    return `From ${request.currency} ${request.budget_min}`;
  }

  if (request.budget_max) {
    return `Up to ${request.currency} ${request.budget_max}`;
  }

  return "Not provided";
}

function deliverableStatusClass(status: string) {
  if (status === "approved") {
    return "bg-green-50 text-green-700";
  }

  if (status === "revision_requested") {
    return "bg-amber-50 text-amber-700";
  }

  return "bg-blue-50 text-blue-700";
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

export default async function AdminProjectRequestDetailPage({
  params,
  searchParams,
}: PageProps) {
  const { id } = await params;
  const query = searchParams ? await searchParams : {};
  const supabase = createSupabaseAdminClient();

  const { data: request, error } = await supabase
    .from("project_requests")
    .select(
      `
      id,
      contact_name,
      contact_email,
      contact_phone,
      title,
      description,
      budget_min,
      budget_max,
      currency,
      deadline,
      file_urls,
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
    .in("provider_type", ["freelancer", "both"])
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
    .eq("request_type", "project")
    .eq("project_request_id", id)
    .neq("status", "cancelled")
    .order("created_at", { ascending: false })
    .limit(5);

  if (assignmentsError) {
    throw new Error(assignmentsError.message);
  }

  const assignments = assignmentsData ?? [];
  const currentAssignment = assignments[0] ?? null;

  const { data: deliverablesData, error: deliverablesError } = await supabase
    .from("project_deliverables")
    .select(
      `
      id,
      provider_id,
      message,
      file_urls,
      status,
      admin_notes,
      client_feedback,
      client_responded_at,
      created_at,
      updated_at,
      provider_profiles (
        id,
        headline,
        profiles (
          full_name,
          email
        )
      )
    `
    )
    .eq("project_request_id", id)
    .order("created_at", { ascending: false });

  if (deliverablesError) {
    throw new Error(deliverablesError.message);
  }

  const deliverables = deliverablesData ?? [];

  return (
    <main className="mx-auto max-w-6xl px-6 py-10">
      <div className="mb-8">
        <Link
          href="/admin/project-requests"
          className="text-sm text-gray-600 hover:text-black"
        >
          ← Back to project requests
        </Link>

        <div className="mt-6 flex flex-col justify-between gap-4 md:flex-row md:items-start">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wide text-gray-500">
              Project request
            </p>

            <h1 className="mt-3 text-3xl font-bold tracking-tight">
              {request.title}
            </h1>

            <p className="mt-2 text-gray-600">
              {getCategoryName(request)} · submitted{" "}
              {formatDateTime(request.created_at)}
            </p>
          </div>

          <span className="rounded-full bg-gray-100 px-4 py-2 text-sm font-medium capitalize text-gray-700">
            {formatStatus(request.status)}
          </span>
        </div>

        {query.updated === "1" ? (
          <div className="mt-6 rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">
            Project request updated successfully.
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

        {query.deliverable_created === "1" ? (
          <div className="mt-6 rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">
            Deliverable added successfully.
          </div>
        ) : null}

        {query.deliverable_updated === "1" ? (
          <div className="mt-6 rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">
            Deliverable status updated successfully.
          </div>
        ) : null}
      </div>

      <div className="grid gap-8 lg:grid-cols-[1fr_380px]">
        <div className="space-y-8">
          <section className="rounded-2xl border bg-white p-6 shadow-sm">
            <h2 className="text-xl font-semibold">Project details</h2>

            <div className="mt-4">
              <DetailRow label="Client name" value={request.contact_name} />
              <DetailRow label="Email" value={request.contact_email} />
              <DetailRow label="Phone" value={request.contact_phone} />
              <DetailRow label="Category" value={getCategoryName(request)} />
              <DetailRow label="Project title" value={request.title} />
              <DetailRow label="Description" value={request.description} />
              <DetailRow label="Budget" value={formatBudget(request)} />
              <DetailRow label="Deadline" value={formatDate(request.deadline)} />
              <DetailRow
                label="Created"
                value={formatDateTime(request.created_at)}
              />
              <DetailRow
                label="Updated"
                value={formatDateTime(request.updated_at)}
              />
            </div>

            {request.file_urls && request.file_urls.length > 0 ? (
              <div className="mt-8">
                <h3 className="text-lg font-semibold">Reference links</h3>

                <div className="mt-3 space-y-2">
                  {request.file_urls.map((url: string) => (
                    <a
                      key={url}
                      href={url}
                      target="_blank"
                      rel="noreferrer"
                      className="block break-all rounded-md border px-3 py-2 text-sm text-blue-600 hover:bg-gray-50 hover:underline"
                    >
                      {url}
                    </a>
                  ))}
                </div>
              </div>
            ) : null}
          </section>

          <section className="rounded-2xl border bg-white p-6 shadow-sm">
            <h2 className="text-xl font-semibold">Project deliverables</h2>

            <p className="mt-2 text-sm text-gray-600">
              Add delivery notes or links for the client to review.
            </p>

            <form
              action={createProjectDeliverable}
              className="mt-6 rounded-xl border bg-gray-50 p-4"
            >
              <input type="hidden" name="projectRequestId" value={request.id} />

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
                  className="mt-2 w-full rounded-md border px-3 py-2 outline-none focus:ring-2 focus:ring-black"
                >
                  <option value="">No provider selected</option>

                  {providers.map((provider: any) => (
                    <option key={provider.id} value={provider.id}>
                      {getProviderName(provider)} ·{" "}
                      {formatProviderType(provider.provider_type)}
                    </option>
                  ))}
                </select>
              </div>

              <div className="mt-4">
                <label
                  htmlFor="message"
                  className="block text-sm font-medium text-gray-900"
                >
                  Delivery message
                </label>

                <textarea
                  id="message"
                  name="message"
                  rows={4}
                  className="mt-2 w-full rounded-md border px-3 py-2 outline-none focus:ring-2 focus:ring-black"
                  placeholder="Explain what was delivered, what the client should review, and any notes."
                />
              </div>

              <div className="mt-4">
                <label
                  htmlFor="fileUrls"
                  className="block text-sm font-medium text-gray-900"
                >
                  Deliverable links
                </label>

                <textarea
                  id="fileUrls"
                  name="fileUrls"
                  rows={4}
                  className="mt-2 w-full rounded-md border px-3 py-2 outline-none focus:ring-2 focus:ring-black"
                  placeholder="Paste links to Google Drive, Figma, GitHub, videos, files, or final assets. One per line."
                />
              </div>

              <button
                type="submit"
                className="mt-4 rounded-md bg-black px-5 py-3 text-sm font-medium text-white hover:bg-gray-800"
              >
                Add deliverable
              </button>
            </form>

            {deliverables.length === 0 ? (
              <div className="mt-6 rounded-lg border bg-white p-5 text-sm text-gray-600">
                No deliverables submitted yet.
              </div>
            ) : (
              <div className="mt-6 space-y-4">
                {deliverables.map((deliverable: any) => (
                  <article
                    key={deliverable.id}
                    className="rounded-xl border bg-white p-5"
                  >
                    <div className="flex flex-col justify-between gap-4 md:flex-row md:items-start">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`rounded-full px-3 py-1 text-xs font-medium capitalize ${deliverableStatusClass(
                              deliverable.status
                            )}`}
                          >
                            {formatStatus(deliverable.status)}
                          </span>

                          <span className="rounded-full bg-gray-100 px-3 py-1 text-xs font-medium text-gray-700">
                            {getDeliverableProviderName(deliverable)}
                          </span>
                        </div>

                        {deliverable.message ? (
                          <p className="mt-3 whitespace-pre-wrap text-sm text-gray-700">
                            {deliverable.message}
                          </p>
                        ) : null}

                        {deliverable.file_urls &&
                        deliverable.file_urls.length > 0 ? (
                          <div className="mt-4 space-y-2">
                            {deliverable.file_urls.map((url: string) => (
                              <a
                                key={url}
                                href={url}
                                target="_blank"
                                rel="noreferrer"
                                className="block break-all rounded-md border px-3 py-2 text-sm text-blue-600 hover:bg-gray-50 hover:underline"
                              >
                                {url}
                              </a>
                            ))}
                          </div>
                        ) : null}

                        {deliverable.client_feedback ? (
                          <div className="mt-5 rounded-lg border bg-amber-50 p-4 text-sm">
                            <div className="font-medium text-amber-900">
                              Client feedback
                            </div>

                            <p className="mt-2 whitespace-pre-wrap text-amber-900">
                              {deliverable.client_feedback}
                            </p>

                            {deliverable.client_responded_at ? (
                              <div className="mt-2 text-xs text-amber-800">
                                Sent{" "}
                                {formatDateTime(deliverable.client_responded_at)}
                              </div>
                            ) : null}
                          </div>
                        ) : null}

                        <div className="mt-4 text-xs text-gray-500">
                          Submitted {formatDateTime(deliverable.created_at)}
                        </div>
                      </div>
                    </div>

                    <form
                      action={updateProjectDeliverableStatus}
                      className="mt-5 grid gap-4 border-t pt-5"
                    >
                      <input
                        type="hidden"
                        name="projectRequestId"
                        value={request.id}
                      />
                      <input
                        type="hidden"
                        name="deliverableId"
                        value={deliverable.id}
                      />

                      <div>
                        <label className="block text-sm font-medium text-gray-900">
                          Deliverable status
                        </label>

                        <select
                          name="status"
                          defaultValue={deliverable.status}
                          className="mt-2 w-full rounded-md border px-3 py-2 outline-none focus:ring-2 focus:ring-black"
                        >
                          {DELIVERABLE_STATUSES.map((status) => (
                            <option key={status} value={status}>
                              {formatStatus(status)}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-900">
                          Admin notes
                        </label>

                        <textarea
                          name="adminNotes"
                          rows={3}
                          defaultValue={deliverable.admin_notes ?? ""}
                          className="mt-2 w-full rounded-md border px-3 py-2 outline-none focus:ring-2 focus:ring-black"
                          placeholder="Private admin notes about this delivery."
                        />
                      </div>

                      <div>
                        <button
                          type="submit"
                          className="rounded-md border px-4 py-2 text-sm font-medium hover:bg-gray-50"
                        >
                          Update deliverable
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
                No active freelance providers found.
                <Link
                  href="/admin/providers/new"
                  className="mt-3 block font-medium text-blue-600 hover:underline"
                >
                  Add provider →
                </Link>
              </div>
            ) : (
              <form action={assignProviderToRequest} className="mt-6 space-y-5">
                <input type="hidden" name="requestType" value="project" />
                <input type="hidden" name="requestId" value={request.id} />

                <div>
                  <label
                    htmlFor="assignmentProviderId"
                    className="block text-sm font-medium text-gray-900"
                  >
                    Provider
                  </label>

                  <select
                    id="assignmentProviderId"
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
                  <input type="hidden" name="requestType" value="project" />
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
              Change project status, keep private notes, and optionally notify
              the client.
            </p>

            <form action={updateProjectRequestStatus} className="mt-6 space-y-5">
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