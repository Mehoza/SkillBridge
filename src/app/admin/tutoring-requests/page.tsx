import Link from "next/link";

import { createSupabaseAdminClient } from "@/lib/supabase";

export const dynamic = "force-dynamic";

type PageProps = {
  searchParams?: Promise<{
    q?: string;
    status?: string;
  }>;
};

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
  contact_name: string;
  contact_email: string;
  contact_phone: string | null;
  student_name: string | null;
  student_age_band: string | null;
  level: string | null;
  learning_goal: string;
  preferred_days: string | null;
  preferred_times: string | null;
  budget: number | null;
  currency: string;
  status: string;
  created_at: string;
  service_categories: ServiceCategory;
};

const STATUS_OPTIONS = [
  { value: "all", label: "All statuses" },
  { value: "new", label: "New" },
  { value: "reviewing", label: "Reviewing" },
  { value: "assigned", label: "Assigned" },
  { value: "quoted", label: "Quoted" },
  { value: "payment_pending", label: "Payment pending" },
  { value: "confirmed", label: "Confirmed" },
  { value: "in_progress", label: "In progress" },
  { value: "completed", label: "Completed" },
  { value: "cancelled", label: "Cancelled" },
  { value: "refunded", label: "Refunded" },
  { value: "disputed", label: "Disputed" },
];

function normalizeStatus(value?: string) {
  if (!value) {
    return "all";
  }

  const exists = STATUS_OPTIONS.some((status) => status.value === value);

  return exists ? value : "all";
}

function sanitizeSearchQuery(value?: string) {
  return (value ?? "").trim().replaceAll(",", " ").slice(0, 80);
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

function getCategoryName(request: TutoringRequestRow) {
  const category = request.service_categories;

  if (Array.isArray(category)) {
    return category[0]?.name ?? "Uncategorized";
  }

  return category?.name ?? "Uncategorized";
}

function formatStatus(status: string) {
  return status.replaceAll("_", " ");
}

function formatLevel(level: string | null) {
  if (!level) {
    return null;
  }

  return level.replaceAll("_", " ");
}

function formatBudget(request: TutoringRequestRow) {
  if (typeof request.budget === "number") {
    return `${request.currency} ${request.budget}`;
  }

  return "Not provided";
}

function statusBadgeClass(status: string) {
  if (status === "new") {
    return "bg-blue-50 text-blue-700";
  }

  if (status === "completed" || status === "confirmed") {
    return "bg-green-50 text-green-700";
  }

  if (status === "cancelled" || status === "refunded" || status === "disputed") {
    return "bg-red-50 text-red-700";
  }

  return "bg-gray-100 text-gray-700";
}

export default async function AdminTutoringRequestsPage({
  searchParams,
}: PageProps) {
  const params = searchParams ? await searchParams : {};
  const selectedStatus = normalizeStatus(params.status);
  const searchQuery = sanitizeSearchQuery(params.q);

  const supabase = createSupabaseAdminClient();

  let query = supabase.from("tutoring_requests").select(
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
    created_at,
    service_categories (
      name
    )
  `
  );

  if (selectedStatus !== "all") {
    query = query.eq("status", selectedStatus);
  }

  if (searchQuery) {
    query = query.or(
      [
        `contact_name.ilike.%${searchQuery}%`,
        `contact_email.ilike.%${searchQuery}%`,
        `contact_phone.ilike.%${searchQuery}%`,
        `student_name.ilike.%${searchQuery}%`,
        `student_age_band.ilike.%${searchQuery}%`,
        `learning_goal.ilike.%${searchQuery}%`,
        `preferred_days.ilike.%${searchQuery}%`,
        `preferred_times.ilike.%${searchQuery}%`,
      ].join(",")
    );
  }

  const { data, error } = await query
    .order("created_at", { ascending: false })
    .limit(100);

  if (error) {
    throw new Error(error.message);
  }

  const requests = (data ?? []) as unknown as TutoringRequestRow[];

  return (
    <main className="mx-auto max-w-7xl px-6 py-10">
      <div className="mb-8 flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div>
          <Link href="/admin" className="text-sm text-gray-600 hover:text-black">
            ← Back to admin
          </Link>

          <h1 className="mt-4 text-3xl font-bold tracking-tight">
            Tutoring requests
          </h1>

          <p className="mt-2 text-gray-600">
            Search, filter, review, and manage incoming tutoring requests.
          </p>
        </div>

        <Link
          href="/request-tutoring"
          className="rounded-md bg-black px-4 py-2 text-sm font-medium text-white hover:bg-gray-800"
        >
          Add test request
        </Link>
      </div>

      <form
        method="GET"
        className="mb-6 grid gap-3 rounded-2xl border bg-white p-4 shadow-sm md:grid-cols-[1fr_220px_auto_auto]"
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
            placeholder="Search name, email, phone, student, or goal..."
            className="w-full rounded-md border px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-black"
          />
        </div>

        <div>
          <label
            htmlFor="status"
            className="mb-1 block text-xs font-medium uppercase tracking-wide text-gray-500"
          >
            Status
          </label>

          <select
            id="status"
            name="status"
            defaultValue={selectedStatus}
            className="w-full rounded-md border px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-black"
          >
            {STATUS_OPTIONS.map((status) => (
              <option key={status.value} value={status.value}>
                {status.label}
              </option>
            ))}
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
            href="/admin/tutoring-requests"
            className="w-full rounded-md border px-4 py-2 text-center text-sm font-medium hover:bg-gray-50"
          >
            Reset
          </Link>
        </div>
      </form>

      <div className="mb-4 flex flex-col justify-between gap-2 text-sm text-gray-600 md:flex-row md:items-center">
        <p>
          Showing <span className="font-medium text-gray-900">{requests.length}</span>{" "}
          tutoring request{requests.length === 1 ? "" : "s"}.
        </p>

        <p>Latest 100 results shown.</p>
      </div>

      {requests.length === 0 ? (
        <div className="rounded-2xl border bg-white p-10 text-center shadow-sm">
          <h2 className="text-xl font-semibold">No tutoring requests found</h2>

          <p className="mt-2 text-gray-600">
            Try changing your search or status filter.
          </p>

          <Link
            href="/admin/tutoring-requests"
            className="mt-5 inline-block rounded-md border px-4 py-2 text-sm font-medium hover:bg-gray-50"
          >
            Clear filters
          </Link>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1250px] border-collapse text-left text-sm">
              <thead className="bg-gray-50">
                <tr className="border-b">
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold">Client</th>
                  <th className="px-4 py-3 font-semibold">Category</th>
                  <th className="px-4 py-3 font-semibold">Goal</th>
                  <th className="px-4 py-3 font-semibold">Schedule</th>
                  <th className="px-4 py-3 font-semibold">Budget</th>
                  <th className="px-4 py-3 font-semibold">Created</th>
                  <th className="px-4 py-3 font-semibold">Actions</th>
                </tr>
              </thead>

              <tbody>
                {requests.map((request) => (
                  <tr key={request.id} className="border-b align-top">
                    <td className="px-4 py-4">
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-medium capitalize ${statusBadgeClass(
                          request.status
                        )}`}
                      >
                        {formatStatus(request.status)}
                      </span>
                    </td>

                    <td className="px-4 py-4">
                      <div className="font-medium">{request.contact_name}</div>

                      <div className="mt-1 text-gray-600">
                        {request.contact_email}
                      </div>

                      {request.contact_phone ? (
                        <div className="text-gray-600">
                          {request.contact_phone}
                        </div>
                      ) : null}

                      {request.student_name ? (
                        <div className="mt-3 text-gray-600">
                          Student: {request.student_name}
                        </div>
                      ) : null}

                      {request.student_age_band ? (
                        <div className="text-gray-600">
                          Age/grade: {request.student_age_band}
                        </div>
                      ) : null}
                    </td>

                    <td className="px-4 py-4">
                      <div className="font-medium">
                        {getCategoryName(request)}
                      </div>

                      {formatLevel(request.level) ? (
                        <div className="mt-1 text-gray-600 capitalize">
                          {formatLevel(request.level)}
                        </div>
                      ) : null}
                    </td>

                    <td className="max-w-sm px-4 py-4 text-gray-700">
                      <div className="line-clamp-4 whitespace-pre-wrap">
                        {request.learning_goal}
                      </div>
                    </td>

                    <td className="px-4 py-4 text-gray-700">
                      <div>{request.preferred_days || "No days provided"}</div>

                      <div className="mt-1">
                        {request.preferred_times || "No times provided"}
                      </div>
                    </td>

                    <td className="px-4 py-4">
                      {typeof request.budget === "number" ? (
                        <span>{formatBudget(request)}</span>
                      ) : (
                        <span className="text-gray-500">Not provided</span>
                      )}
                    </td>

                    <td className="px-4 py-4 text-gray-600">
                      {formatDate(request.created_at)}
                    </td>

                    <td className="px-4 py-4">
                      <Link
                        href={`/admin/tutoring-requests/${request.id}`}
                        className="rounded-md bg-black px-3 py-2 text-sm font-medium text-white hover:bg-gray-800"
                      >
                        View
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </main>
  );
}