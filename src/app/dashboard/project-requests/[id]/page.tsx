import Link from "next/link";
import { notFound } from "next/navigation";

import { ensureCurrentUserProfile } from "@/lib/auth";
import { createSupabaseAdminClient } from "@/lib/supabase";
import { reviewProjectDeliverableAsClient } from "@/server/actions/client-deliverables";

export const dynamic = "force-dynamic";

type PageProps = {
  params: Promise<{
    id: string;
  }>;
  searchParams?: Promise<{
    reviewed?: string;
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

type ProjectRequest = {
  id: string;
  contact_name: string;
  contact_email: string;
  contact_phone: string | null;
  title: string;
  description: string;
  budget_min: number | string | null;
  budget_max: number | string | null;
  currency: string;
  deadline: string | null;
  file_urls: string[] | null;
  status: string;
  created_at: string;
  updated_at: string;
  service_categories: ServiceCategory;
};

const statusMessages: Record<string, string> = {
  new: "Your project request has been received and is waiting for review.",
  reviewing:
    "Our team is reviewing the project scope, timeline, and best team fit.",
  assigned: "A freelancer has been identified internally for this project.",
  quoted: "A quote or proposal is being prepared.",
  payment_pending: "Payment is pending before the project can begin.",
  confirmed: "Your project request has been confirmed.",
  in_progress:
    "Your project is currently in progress. If you requested a revision, our team will continue working on it.",
  delivered: "A project deliverable has been submitted for your review.",
  completed: "This project request has been completed.",
  cancelled: "This project request was cancelled.",
  refunded: "This project request was refunded.",
  disputed: "This project request is under review due to a dispute.",
};

function getCategoryName(request: ProjectRequest) {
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

function getDeliverableProviderName(deliverable: any) {
  const provider = Array.isArray(deliverable.provider_profiles)
    ? deliverable.provider_profiles[0]
    : deliverable.provider_profiles;

  const profile = getProfile(provider);

  return (
    profile?.full_name ||
    profile?.email ||
    provider?.headline ||
    "Assigned provider"
  );
}

function formatDateTime(value: string) {
  return new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

function formatDeadline(value: string | null) {
  if (!value) {
    return "No deadline provided";
  }

  const parts = value.split("-");

  if (parts.length === 3) {
    const year = Number(parts[0]);
    const month = Number(parts[1]) - 1;
    const day = Number(parts[2]);

    return new Intl.DateTimeFormat("en", {
      dateStyle: "medium",
    }).format(new Date(year, month, day));
  }

  return new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
  }).format(new Date(value));
}

function formatStatus(status: string) {
  return status.replaceAll("_", " ");
}

function formatBudget(request: ProjectRequest) {
  const hasMin =
    request.budget_min !== null && typeof request.budget_min !== "undefined";

  const hasMax =
    request.budget_max !== null && typeof request.budget_max !== "undefined";

  if (hasMin && hasMax) {
    return `${request.currency} ${request.budget_min} - ${request.budget_max}`;
  }

  if (hasMin) {
    return `From ${request.currency} ${request.budget_min}`;
  }

  if (hasMax) {
    return `Up to ${request.currency} ${request.budget_max}`;
  }

  return "Not provided";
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

export default async function DashboardProjectRequestDetailPage({
  params,
  searchParams,
}: PageProps) {
  const { id } = await params;
  const query = searchParams ? await searchParams : {};
  const profile = await ensureCurrentUserProfile();

  if (!profile.email) {
    throw new Error("Your account does not have an email address.");
  }

  const supabase = createSupabaseAdminClient();

  const { data, error } = await supabase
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
      created_at,
      updated_at,
      service_categories (
        name
      )
    `
    )
    .eq("id", id)
    .eq("contact_email", profile.email)
    .maybeSingle();

  if (error) {
    throw new Error(error.message);
  }

  if (!data) {
    notFound();
  }

  const request = data as unknown as ProjectRequest;

  const { data: deliverablesData, error: deliverablesError } = await supabase
    .from("project_deliverables")
    .select(
      `
      id,
      message,
      file_urls,
      status,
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
    .eq("project_request_id", request.id)
    .order("created_at", { ascending: false });

  if (deliverablesError) {
    throw new Error(deliverablesError.message);
  }

  const deliverables = deliverablesData ?? [];

  const statusMessage =
    statusMessages[request.status] ||
    "Your project status has been updated by our team.";

  return (
    <main className="mx-auto max-w-6xl px-6 py-10">
      <div className="mb-8">
        <Link href="/dashboard" className="text-sm text-gray-600 hover:text-black">
          ← Back to dashboard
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

          <span
            className={`w-fit rounded-full px-4 py-2 text-sm font-medium capitalize ${statusBadgeClass(
              request.status
            )}`}
          >
            {formatStatus(request.status)}
          </span>
        </div>

        {query.reviewed === "1" ? (
          <div className="mt-6 rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">
            Thank you. Your deliverable review was submitted.
          </div>
        ) : null}
      </div>

      <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
        <div className="space-y-8">
          <section className="rounded-2xl border bg-white p-6 shadow-sm">
            <h2 className="text-xl font-semibold">Project details</h2>

            <div className="mt-4">
              <DetailRow label="Category" value={getCategoryName(request)} />
              <DetailRow label="Project title" value={request.title} />
              <DetailRow label="Description" value={request.description} />
              <DetailRow label="Budget" value={formatBudget(request)} />
              <DetailRow label="Deadline" value={formatDeadline(request.deadline)} />
              <DetailRow label="Contact name" value={request.contact_name} />
              <DetailRow label="Email" value={request.contact_email} />
              <DetailRow label="Phone" value={request.contact_phone} />
              <DetailRow
                label="Last updated"
                value={formatDateTime(request.updated_at)}
              />
            </div>

            {request.file_urls && request.file_urls.length > 0 ? (
              <div className="mt-8">
                <h3 className="text-lg font-semibold">Reference links</h3>

                <div className="mt-3 space-y-2">
                  {request.file_urls.map((url) => (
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
              Review submitted project links and delivery notes.
            </p>

            {deliverables.length === 0 ? (
              <div className="mt-5 rounded-lg border bg-gray-50 p-5 text-sm text-gray-600">
                No deliverables have been submitted yet.
              </div>
            ) : (
              <div className="mt-5 space-y-4">
                {deliverables.map((deliverable: any) => (
                  <article
                    key={deliverable.id}
                    className="rounded-xl border bg-white p-5"
                  >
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
                      <p className="mt-4 whitespace-pre-wrap text-sm text-gray-700">
                        {deliverable.message}
                      </p>
                    ) : null}

                    {deliverable.file_urls && deliverable.file_urls.length > 0 ? (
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

                    <div className="mt-4 text-xs text-gray-500">
                      Submitted {formatDateTime(deliverable.created_at)}
                    </div>

                    {deliverable.client_feedback ? (
                      <div className="mt-5 rounded-lg border bg-gray-50 p-4 text-sm">
                        <div className="font-medium text-gray-900">
                          Your feedback
                        </div>

                        <p className="mt-2 whitespace-pre-wrap text-gray-700">
                          {deliverable.client_feedback}
                        </p>

                        {deliverable.client_responded_at ? (
                          <div className="mt-2 text-xs text-gray-500">
                            Sent{" "}
                            {formatDateTime(deliverable.client_responded_at)}
                          </div>
                        ) : null}
                      </div>
                    ) : null}

                    {deliverable.status !== "approved" ? (
                      <form
                        action={reviewProjectDeliverableAsClient}
                        className="mt-5 border-t pt-5"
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

                        <label className="block text-sm font-medium text-gray-900">
                          Feedback
                        </label>

                        <textarea
                          name="clientFeedback"
                          rows={4}
                          className="mt-2 w-full rounded-md border px-3 py-2 outline-none focus:ring-2 focus:ring-black"
                          placeholder="Approve the delivery or explain what needs to be revised."
                          defaultValue={deliverable.client_feedback ?? ""}
                        />

                        <div className="mt-4 flex flex-wrap gap-3">
                          <button
                            type="submit"
                            name="status"
                            value="approved"
                            className="rounded-md bg-black px-4 py-2 text-sm font-medium text-white hover:bg-gray-800"
                          >
                            Approve deliverable
                          </button>

                          <button
                            type="submit"
                            name="status"
                            value="revision_requested"
                            className="rounded-md border px-4 py-2 text-sm font-medium hover:bg-gray-50"
                          >
                            Request revision
                          </button>
                        </div>
                      </form>
                    ) : null}
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>

        <aside className="space-y-6">
          <div className="rounded-2xl border bg-white p-6 shadow-sm">
            <h2 className="text-xl font-semibold">Status</h2>

            <p className="mt-3 text-gray-600">{statusMessage}</p>
          </div>

          <div className="rounded-2xl border bg-white p-6 shadow-sm">
            <h2 className="text-xl font-semibold">Next step</h2>

            <p className="mt-3 text-gray-600">
              Review deliverables when they are submitted. You can approve the
              work or request a revision.
            </p>

            <Link
              href="/request-project"
              className="mt-5 inline-block rounded-md border px-4 py-2 text-sm font-medium hover:bg-gray-50"
            >
              Submit another project
            </Link>
          </div>
        </aside>
      </div>
    </main>
  );
}