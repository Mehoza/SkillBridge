import Link from "next/link";

import { ensureCurrentUserProfile } from "@/lib/auth";
import { createSupabaseAdminClient } from "@/lib/supabase";
import { updateMyAssignmentStatus } from "@/server/actions/assignments";
import { createProjectDeliverable } from "@/server/actions/project-deliverables";

export const dynamic = "force-dynamic";

type PageProps = {
  searchParams?: Promise<{
    updated?: string;
    deliverable_created?: string;
  }>;
};

function getCategoryName(row: any) {
  const category = row?.service_categories;

  if (Array.isArray(category)) {
    return category[0]?.name ?? "Uncategorized";
  }

  return category?.name ?? "Uncategorized";
}

function formatStatus(status: string) {
  return status.replaceAll("_", " ");
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

function getAssignmentTitle(assignment: any) {
  if (assignment.request_type === "tutoring") {
    return getCategoryName(assignment.tutoring_requests);
  }

  return assignment.project_requests?.title || "Project request";
}

function getAssignmentDescription(assignment: any) {
  if (assignment.request_type === "tutoring") {
    return assignment.tutoring_requests?.learning_goal || "No learning goal.";
  }

  return assignment.project_requests?.description || "No project description.";
}

function getClientInfo(assignment: any) {
  const request =
    assignment.request_type === "tutoring"
      ? assignment.tutoring_requests
      : assignment.project_requests;

  if (!request) {
    return "No client information";
  }

  return `${request.contact_name || "Client"} · ${
    request.contact_email || "No email"
  }`;
}

function getProjectRequestId(assignment: any) {
  const project = assignment.project_requests;

  if (!project) {
    return null;
  }

  if (Array.isArray(project)) {
    return project[0]?.id ?? null;
  }

  return project.id ?? null;
}

function statusBadgeClass(status: string) {
  if (status === "proposed") {
    return "bg-blue-50 text-blue-700";
  }

  if (status === "accepted" || status === "confirmed") {
    return "bg-green-50 text-green-700";
  }

  if (status === "completed") {
    return "bg-purple-50 text-purple-700";
  }

  if (status === "cancelled") {
    return "bg-red-50 text-red-700";
  }

  return "bg-gray-100 text-gray-700";
}

export default async function TeamAssignmentsPage({
  searchParams,
}: PageProps) {
  const query = searchParams ? await searchParams : {};
  const profile = await ensureCurrentUserProfile();
  const supabase = createSupabaseAdminClient();

  const { data: provider, error: providerError } = await supabase
    .from("provider_profiles")
    .select("id")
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
            Assignments appear after an admin creates a provider profile using
            your account email.
          </p>

          <div className="mt-4 rounded-lg bg-gray-50 px-4 py-3 font-medium text-gray-900">
            {profile.email}
          </div>
        </section>
      </main>
    );
  }

  const { data, error } = await supabase
    .from("assignments")
    .select(
      `
      id,
      request_type,
      status,
      internal_notes,
      created_at,
      updated_at,
      tutoring_requests (
        id,
        contact_name,
        contact_email,
        learning_goal,
        preferred_days,
        preferred_times,
        status,
        service_categories (
          name
        )
      ),
      project_requests (
        id,
        contact_name,
        contact_email,
        title,
        description,
        deadline,
        status,
        service_categories (
          name
        )
      )
    `
    )
    .eq("provider_id", provider.id)
    .neq("status", "cancelled")
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error(error.message);
  }

  const assignments = data ?? [];

  return (
    <main className="mx-auto max-w-6xl px-6 py-10">
      <div className="mb-8">
        <Link href="/team" className="text-sm text-gray-600 hover:text-black">
          ← Back to team area
        </Link>

        <p className="mt-8 text-sm font-semibold uppercase tracking-wide text-gray-500">
          Team assignments
        </p>

        <h1 className="mt-3 text-3xl font-bold tracking-tight">
          Assigned work
        </h1>

        <p className="mt-2 text-gray-600">
          View tutoring and project requests assigned to you.
        </p>

        {query.updated === "1" ? (
          <div className="mt-6 rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">
            Assignment updated successfully.
          </div>
        ) : null}

        {query.deliverable_created === "1" ? (
          <div className="mt-6 rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">
            Project deliverable submitted successfully.
          </div>
        ) : null}
      </div>

      {assignments.length === 0 ? (
        <section className="rounded-2xl border bg-white p-8 text-gray-600 shadow-sm">
          No active assignments yet.
        </section>
      ) : (
        <section className="grid gap-4">
          {assignments.map((assignment: any) => {
            const projectRequestId =
              assignment.request_type === "project"
                ? getProjectRequestId(assignment)
                : null;

            return (
              <article
                key={assignment.id}
                className="rounded-2xl border bg-white p-5 shadow-sm"
              >
                <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-start">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-medium capitalize ${statusBadgeClass(
                          assignment.status
                        )}`}
                      >
                        {formatStatus(assignment.status)}
                      </span>

                      <span className="rounded-full bg-gray-100 px-3 py-1 text-xs font-medium capitalize text-gray-700">
                        {assignment.request_type}
                      </span>
                    </div>

                    <h2 className="mt-3 text-xl font-semibold">
                      {getAssignmentTitle(assignment)}
                    </h2>

                    <p className="mt-2 max-w-4xl whitespace-pre-wrap text-gray-700">
                      {getAssignmentDescription(assignment)}
                    </p>

                    <div className="mt-4 text-sm text-gray-600">
                      Client: {getClientInfo(assignment)}
                    </div>

                    {assignment.internal_notes ? (
                      <div className="mt-4 rounded-lg bg-gray-50 p-4 text-sm text-gray-700">
                        <div className="font-medium text-gray-900">
                          Internal assignment notes
                        </div>

                        <p className="mt-2 whitespace-pre-wrap">
                          {assignment.internal_notes}
                        </p>
                      </div>
                    ) : null}

                    <div className="mt-4 text-sm text-gray-500">
                      Assigned {formatDate(assignment.created_at)}
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-wrap gap-2">
                    {assignment.status === "proposed" ? (
                      <form action={updateMyAssignmentStatus}>
                        <input
                          type="hidden"
                          name="assignmentId"
                          value={assignment.id}
                        />
                        <input type="hidden" name="status" value="accepted" />

                        <button
                          type="submit"
                          className="rounded-md bg-black px-4 py-2 text-sm font-medium text-white hover:bg-gray-800"
                        >
                          Accept
                        </button>
                      </form>
                    ) : null}

                    {assignment.status !== "completed" ? (
                      <form action={updateMyAssignmentStatus}>
                        <input
                          type="hidden"
                          name="assignmentId"
                          value={assignment.id}
                        />
                        <input type="hidden" name="status" value="completed" />

                        <button
                          type="submit"
                          className="rounded-md border px-4 py-2 text-sm font-medium hover:bg-gray-50"
                        >
                          Mark completed
                        </button>
                      </form>
                    ) : null}
                  </div>
                </div>

                {assignment.request_type === "project" && projectRequestId ? (
                  <form
                    action={createProjectDeliverable}
                    className="mt-6 rounded-xl border bg-gray-50 p-4"
                  >
                    <input
                      type="hidden"
                      name="projectRequestId"
                      value={projectRequestId}
                    />

                    <h3 className="font-semibold">Submit project deliverable</h3>

                    <p className="mt-1 text-sm text-gray-600">
                      Add delivery notes and links for admin/client review.
                    </p>

                    <div className="mt-4">
                      <label className="block text-sm font-medium text-gray-900">
                        Delivery message
                      </label>

                      <textarea
                        name="message"
                        rows={4}
                        className="mt-2 w-full rounded-md border px-3 py-2 outline-none focus:ring-2 focus:ring-black"
                        placeholder="Explain what was delivered and what the client should review."
                      />
                    </div>

                    <div className="mt-4">
                      <label className="block text-sm font-medium text-gray-900">
                        Deliverable links
                      </label>

                      <textarea
                        name="fileUrls"
                        rows={4}
                        className="mt-2 w-full rounded-md border px-3 py-2 outline-none focus:ring-2 focus:ring-black"
                        placeholder="Paste Google Drive, Figma, GitHub, website, video, or file links. One per line."
                      />
                    </div>

                    <button
                      type="submit"
                      className="mt-4 rounded-md bg-black px-4 py-2 text-sm font-medium text-white hover:bg-gray-800"
                    >
                      Submit deliverable
                    </button>
                  </form>
                ) : null}
              </article>
            );
          })}
        </section>
      )}
    </main>
  );
}