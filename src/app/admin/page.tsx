import Link from "next/link";

import { createSupabaseAdminClient } from "@/lib/supabase";

export const dynamic = "force-dynamic";

async function getCount(
  table: "tutoring_requests" | "project_requests" | "profiles",
  status?: string
) {
  const supabase = createSupabaseAdminClient();

  let query = supabase.from(table).select("id", {
    count: "exact",
    head: true,
  });

  if (status && table !== "profiles") {
    query = query.eq("status", status);
  }

  const { count, error } = await query;

  if (error) {
    throw new Error(error.message);
  }

  return count ?? 0;
}

export default async function AdminPage() {
  const [
    totalTutoringRequests,
    newTutoringRequests,
    totalProjectRequests,
    newProjectRequests,
    totalProfiles,
  ] = await Promise.all([
    getCount("tutoring_requests"),
    getCount("tutoring_requests", "new"),
    getCount("project_requests"),
    getCount("project_requests", "new"),
    getCount("profiles"),
  ]);

  return (
    <main className="mx-auto max-w-7xl px-6 py-10">
      <div className="mb-10">
        <Link href="/dashboard" className="text-sm text-gray-600 hover:text-black">
          ← Back to dashboard
        </Link>

        <p className="mt-8 text-sm font-semibold uppercase tracking-wide text-gray-500">
          Admin
        </p>

        <h1 className="mt-3 text-3xl font-bold tracking-tight">
          Admin dashboard
        </h1>

        <p className="mt-2 text-gray-600">
          Review incoming requests and manage the operation.
        </p>
      </div>

      <section className="grid gap-6 md:grid-cols-3">
        <div className="rounded-2xl border bg-white p-6 shadow-sm">
          <div className="text-sm font-medium text-gray-500">
            Total tutoring requests
          </div>

          <div className="mt-3 text-4xl font-bold">{totalTutoringRequests}</div>

          <div className="mt-2 text-sm text-gray-500">
            New: {newTutoringRequests}
          </div>

          <Link
            href="/admin/tutoring-requests"
            className="mt-5 inline-block rounded-md bg-black px-4 py-2 text-sm font-medium text-white hover:bg-gray-800"
          >
            View tutoring
          </Link>
        </div>

        <div className="rounded-2xl border bg-white p-6 shadow-sm">
          <div className="text-sm font-medium text-gray-500">
            Total project requests
          </div>

          <div className="mt-3 text-4xl font-bold">{totalProjectRequests}</div>

          <div className="mt-2 text-sm text-gray-500">
            New: {newProjectRequests}
          </div>

          <Link
            href="/admin/project-requests"
            className="mt-5 inline-block rounded-md bg-black px-4 py-2 text-sm font-medium text-white hover:bg-gray-800"
          >
            View projects
          </Link>
        </div>

        <div className="rounded-2xl border bg-white p-6 shadow-sm">
          <div className="text-sm font-medium text-gray-500">
            Signed-in profiles
          </div>

          <div className="mt-3 text-4xl font-bold">{totalProfiles}</div>

          <div className="mt-2 text-sm text-gray-500">
            Created from Clerk sign-ins
          </div>

          <Link
            href="/admin/providers"
            className="mt-5 inline-block rounded-md border px-4 py-2 text-sm font-medium hover:bg-gray-50"
          >
            Providers later
          </Link>
        </div>
      </section>

      <section className="mt-10 grid gap-6 md:grid-cols-2">
        <div className="rounded-2xl border bg-white p-6 shadow-sm">
          <h2 className="text-xl font-semibold">Quick actions</h2>

          <div className="mt-5 flex flex-col gap-3">
            <Link
              href="/request-tutoring"
              className="rounded-md border px-4 py-3 font-medium hover:bg-gray-50"
            >
              Submit test tutoring request
            </Link>

            <Link
              href="/request-project"
              className="rounded-md border px-4 py-3 font-medium hover:bg-gray-50"
            >
              Submit test project request
            </Link>

            <Link
              href="/admin/tutoring-requests"
              className="rounded-md border px-4 py-3 font-medium hover:bg-gray-50"
            >
              Review tutoring requests
            </Link>

            <Link
              href="/admin/project-requests"
              className="rounded-md border px-4 py-3 font-medium hover:bg-gray-50"
            >
              Review project requests
            </Link>
          </div>
        </div>

        <div className="rounded-2xl border bg-white p-6 shadow-sm">
          <h2 className="text-xl font-semibold">Coming later</h2>

          <ul className="mt-5 space-y-3 text-gray-600">
            <li>Assign team members to requests</li>
            <li>Create tutoring sessions</li>
            <li>Create project quotes</li>
            <li>Send Stripe payment links</li>
            <li>Team member availability</li>
            <li>Client request status tracking</li>
          </ul>
        </div>
      </section>
    </main>
  );
}