import Link from "next/link";
import { notFound } from "next/navigation";

import { createSupabaseAdminClient } from "@/lib/supabase";
import { updateProjectRequestStatus } from "@/server/actions/admin-requests";

export const dynamic = "force-dynamic";

type PageProps = {
  params: Promise<{
    id: string;
  }>;
  searchParams?: Promise<{
    updated?: string;
  }>;
};

const STATUSES = [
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

function getCategoryName(request: any) {
  const category = request.service_categories;

  if (Array.isArray(category)) {
    return category[0]?.name ?? "Uncategorized";
  }

  return category?.name ?? "Uncategorized";
}

function formatStatus(status: string) {
  return status.replaceAll("_", " ");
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
      </div>

      <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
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

        <aside className="rounded-2xl border bg-white p-6 shadow-sm">
          <h2 className="text-xl font-semibold">Admin controls</h2>

          <p className="mt-2 text-sm text-gray-600">
            Change the project status, keep private notes, and optionally notify
            the client by email.
          </p>

          <form action={updateProjectRequestStatus} className="mt-6 space-y-5">
            <input type="hidden" name="id" value={request.id} />

            <div>
              <label
                htmlFor="status"
                className="block text-sm font-medium text-gray-900"
              >
                Status
              </label>

              <select
                id="status"
                name="status"
                defaultValue={request.status}
                className="mt-2 w-full rounded-md border px-3 py-2 outline-none focus:ring-2 focus:ring-black"
              >
                {STATUSES.map((status) => (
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
                rows={8}
                defaultValue={request.admin_notes ?? ""}
                className="mt-2 w-full rounded-md border px-3 py-2 outline-none focus:ring-2 focus:ring-black"
                placeholder="Example: Match with Hamza. Needs quote. Scope likely 3 days."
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
                  The client will receive a status update. Internal notes are
                  never included.
                </span>
              </span>
            </label>

            <button
              type="submit"
              className="w-full rounded-md bg-black px-5 py-3 font-medium text-white hover:bg-gray-800"
            >
              Save changes
            </button>
          </form>
        </aside>
      </div>
    </main>
  );
}