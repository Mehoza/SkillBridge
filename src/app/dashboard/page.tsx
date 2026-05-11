import Link from "next/link";

import { ensureCurrentUserProfile } from "@/lib/auth";
import { createSupabaseAdminClient } from "@/lib/supabase";

export const dynamic = "force-dynamic";

type ServiceCategory =
  | {
      name: string;
    }
  | {
      name: string;
    }[]
  | null;

type TutoringRequestRow = {
  id: string;
  learning_goal: string;
  status: string;
  created_at: string;
  service_categories: ServiceCategory;
};

type ProjectRequestRow = {
  id: string;
  title: string;
  description: string;
  status: string;
  created_at: string;
  service_categories: ServiceCategory;
};

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

function formatStatus(status: string) {
  return status.replaceAll("_", " ");
}

function getCategoryName(row: {
  service_categories: ServiceCategory;
}) {
  const category = row.service_categories;

  if (Array.isArray(category)) {
    return category[0]?.name ?? "Uncategorized";
  }

  return category?.name ?? "Uncategorized";
}

function statusBadgeClass(status: string) {
  if (status === "new") {
    return "bg-blue-50 text-blue-700";
  }

  if (
    status === "confirmed" ||
    status === "completed" ||
    status === "delivered"
  ) {
    return "bg-green-50 text-green-700";
  }

  if (status === "in_progress") {
    return "bg-purple-50 text-purple-700";
  }

  if (status === "payment_pending" || status === "quoted") {
    return "bg-amber-50 text-amber-700";
  }

  if (status === "cancelled" || status === "refunded" || status === "disputed") {
    return "bg-red-50 text-red-700";
  }

  return "bg-gray-100 text-gray-700";
}

function StatusBadge({ status }: { status: string }) {
  return (
    <span
      className={`rounded-full px-3 py-1 text-xs font-medium capitalize ${statusBadgeClass(
        status
      )}`}
    >
      {formatStatus(status)}
    </span>
  );
}

export default async function DashboardPage() {
  const profile = await ensureCurrentUserProfile();

  if (!profile.email) {
    throw new Error("Your account does not have an email address.");
  }

  const supabase = createSupabaseAdminClient();

  const { data: tutoringData, error: tutoringError } = await supabase
    .from("tutoring_requests")
    .select(
      `
      id,
      learning_goal,
      status,
      created_at,
      service_categories (
        name
      )
    `
    )
    .eq("contact_email", profile.email)
    .order("created_at", { ascending: false })
    .limit(10);

  if (tutoringError) {
    throw new Error(tutoringError.message);
  }

  const { data: projectData, error: projectError } = await supabase
    .from("project_requests")
    .select(
      `
      id,
      title,
      description,
      status,
      created_at,
      service_categories (
        name
      )
    `
    )
    .eq("contact_email", profile.email)
    .order("created_at", { ascending: false })
    .limit(10);

  if (projectError) {
    throw new Error(projectError.message);
  }

  const tutoringRequests = (tutoringData ??
    []) as unknown as TutoringRequestRow[];

  const projectRequests = (projectData ?? []) as unknown as ProjectRequestRow[];

  const tutoringCount = tutoringRequests.length;
  const projectCount = projectRequests.length;

  return (
    <main className="mx-auto max-w-7xl px-6 py-10">
      <div className="mb-10">
        <p className="text-sm font-semibold uppercase tracking-wide text-gray-500">
          Dashboard
        </p>

        <h1 className="mt-3 text-3xl font-bold tracking-tight">
          Welcome, {profile.full_name || "there"}.
        </h1>

        <p className="mt-2 text-gray-600">
          Track your tutoring and project requests from one place.
        </p>

        <div className="mt-4 flex flex-wrap gap-2 text-sm">
          <span className="rounded-full bg-gray-100 px-3 py-1 font-medium capitalize text-gray-700">
            {profile.role}
          </span>

          <span className="rounded-full bg-gray-100 px-3 py-1 text-gray-600">
            {profile.email}
          </span>
        </div>
      </div>

      {profile.role === "admin" ? (
        <section className="mb-10 rounded-2xl border bg-black p-6 text-white shadow-sm">
          <h2 className="text-xl font-semibold">Admin access enabled</h2>

          <p className="mt-2 max-w-2xl text-white/70">
            You can manage incoming requests, review details, update statuses,
            and track operations from the admin area.
          </p>

          <div className="mt-5 flex flex-wrap gap-3">
            <Link
              href="/admin"
              className="rounded-md bg-white px-4 py-2 text-sm font-medium text-black hover:bg-gray-100"
            >
              Open admin dashboard
            </Link>

            <Link
              href="/admin/tutoring-requests"
              className="rounded-md border border-white/20 px-4 py-2 text-sm font-medium text-white hover:bg-white/10"
            >
              Tutoring requests
            </Link>

            <Link
              href="/admin/project-requests"
              className="rounded-md border border-white/20 px-4 py-2 text-sm font-medium text-white hover:bg-white/10"
            >
              Project requests
            </Link>
          </div>
        </section>
      ) : null}

      {profile.role === "provider" ? (
        <section className="mb-10 rounded-2xl border bg-white p-6 shadow-sm">
          <h2 className="text-xl font-semibold">Team member area</h2>

          <p className="mt-2 max-w-2xl text-gray-600">
            Your assigned tutoring sessions and freelance projects will appear
            in the team area later.
          </p>

          <Link
            href="/team"
            className="mt-5 inline-block rounded-md bg-black px-4 py-2 text-sm font-medium text-white hover:bg-gray-800"
          >
            Open team area
          </Link>
        </section>
      ) : null}

      <section className="grid gap-6 md:grid-cols-2">
        <div className="rounded-2xl border bg-white p-6 shadow-sm">
          <div className="text-sm font-medium text-gray-500">
            Tutoring requests
          </div>

          <div className="mt-3 text-4xl font-bold">{tutoringCount}</div>

          <p className="mt-2 text-sm text-gray-600">
            Requests submitted with your account email.
          </p>

          <Link
            href="/request-tutoring"
            className="mt-5 inline-block rounded-md bg-black px-4 py-2 text-sm font-medium text-white hover:bg-gray-800"
          >
            Request tutoring
          </Link>
        </div>

        <div className="rounded-2xl border bg-white p-6 shadow-sm">
          <div className="text-sm font-medium text-gray-500">
            Project requests
          </div>

          <div className="mt-3 text-4xl font-bold">{projectCount}</div>

          <p className="mt-2 text-sm text-gray-600">
            Freelance project requests connected to your email.
          </p>

          <Link
            href="/request-project"
            className="mt-5 inline-block rounded-md bg-black px-4 py-2 text-sm font-medium text-white hover:bg-gray-800"
          >
            Request a project
          </Link>
        </div>
      </section>

      <section className="mt-12">
        <div className="mb-4 flex items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold">Your tutoring requests</h2>
            <p className="mt-1 text-sm text-gray-600">
              Latest 10 tutoring requests.
            </p>
          </div>

          <Link
            href="/request-tutoring"
            className="rounded-md border px-4 py-2 text-sm font-medium hover:bg-gray-50"
          >
            New request
          </Link>
        </div>

        {tutoringRequests.length === 0 ? (
          <div className="rounded-2xl border bg-white p-8 text-gray-600 shadow-sm">
            No tutoring requests found for {profile.email}.
          </div>
        ) : (
          <div className="space-y-4">
            {tutoringRequests.map((request) => (
              <article
                key={request.id}
                className="rounded-2xl border bg-white p-5 shadow-sm"
              >
                <div className="flex flex-col justify-between gap-4 md:flex-row md:items-start">
                  <div>
                    <div className="text-sm font-medium text-gray-500">
                      {getCategoryName(request)}
                    </div>

                    <p className="mt-2 max-w-3xl text-gray-700">
                      {request.learning_goal}
                    </p>

                    <div className="mt-3 text-sm text-gray-500">
                      Submitted {formatDate(request.created_at)}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <StatusBadge status={request.status} />

                    <Link
                      href={`/dashboard/tutoring-requests/${request.id}`}
                      className="rounded-md bg-black px-3 py-2 text-sm font-medium text-white hover:bg-gray-800"
                    >
                      View details
                    </Link>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="mt-12">
        <div className="mb-4 flex items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold">Your project requests</h2>
            <p className="mt-1 text-sm text-gray-600">
              Latest 10 project requests.
            </p>
          </div>

          <Link
            href="/request-project"
            className="rounded-md border px-4 py-2 text-sm font-medium hover:bg-gray-50"
          >
            New project
          </Link>
        </div>

        {projectRequests.length === 0 ? (
          <div className="rounded-2xl border bg-white p-8 text-gray-600 shadow-sm">
            No project requests found for {profile.email}.
          </div>
        ) : (
          <div className="space-y-4">
            {projectRequests.map((request) => (
              <article
                key={request.id}
                className="rounded-2xl border bg-white p-5 shadow-sm"
              >
                <div className="flex flex-col justify-between gap-4 md:flex-row md:items-start">
                  <div>
                    <div className="text-sm font-medium text-gray-500">
                      {getCategoryName(request)}
                    </div>

                    <h3 className="mt-1 font-semibold">{request.title}</h3>

                    <p className="mt-2 max-w-3xl text-gray-700">
                      {request.description}
                    </p>

                    <div className="mt-3 text-sm text-gray-500">
                      Submitted {formatDate(request.created_at)}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <StatusBadge status={request.status} />

                    <Link
                      href={`/dashboard/project-requests/${request.id}`}
                      className="rounded-md bg-black px-3 py-2 text-sm font-medium text-white hover:bg-gray-800"
                    >
                      View details
                    </Link>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}