import Link from "next/link";
import { notFound } from "next/navigation";

import { ensureCurrentUserProfile } from "@/lib/auth";
import { createSupabaseAdminClient } from "@/lib/supabase";

export const dynamic = "force-dynamic";

type PageProps = {
  params: Promise<{
    id: string;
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

type TutoringRequest = {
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
  budget: number | string | null;
  currency: string;
  status: string;
  created_at: string;
  updated_at: string;
  service_categories: ServiceCategory;
};

const statusMessages: Record<string, string> = {
  new: "Your request has been received and is waiting for review.",
  reviewing:
    "Our team is reviewing your request and checking the best tutor fit.",
  assigned: "A tutor has been identified internally for this request.",
  quoted: "A quote or next-step proposal is being prepared.",
  payment_pending: "Payment is pending before the session can be confirmed.",
  confirmed: "Your tutoring request has been confirmed.",
  in_progress: "Tutoring support is currently in progress.",
  delivered: "Tutoring support has been delivered.",
  completed: "This tutoring request has been completed.",
  cancelled: "This tutoring request was cancelled.",
  refunded: "This tutoring request was refunded.",
  disputed: "This tutoring request is under review due to a dispute.",
};

function getCategoryName(request: TutoringRequest) {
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

function getProviderName(session: any) {
  const provider = Array.isArray(session.provider_profiles)
    ? session.provider_profiles[0]
    : session.provider_profiles;

  const profile = getProfile(provider);

  return (
    profile?.full_name ||
    profile?.email ||
    provider?.headline ||
    "Assigned provider"
  );
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

function formatStatus(status: string) {
  return status.replaceAll("_", " ");
}

function formatBudget(request: TutoringRequest) {
  if (request.budget === null || typeof request.budget === "undefined") {
    return "Not provided";
  }

  return `${request.currency} ${request.budget}`;
}

function statusBadgeClass(status: string) {
  if (status === "new") {
    return "bg-blue-50 text-blue-700";
  }

  if (status === "confirmed" || status === "completed") {
    return "bg-green-50 text-green-700";
  }

  if (status === "payment_pending" || status === "quoted") {
    return "bg-amber-50 text-amber-700";
  }

  if (status === "cancelled" || status === "refunded" || status === "disputed") {
    return "bg-red-50 text-red-700";
  }

  return "bg-gray-100 text-gray-700";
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

export default async function DashboardTutoringRequestDetailPage({
  params,
}: PageProps) {
  const { id } = await params;
  const profile = await ensureCurrentUserProfile();

  if (!profile.email) {
    throw new Error("Your account does not have an email address.");
  }

  const supabase = createSupabaseAdminClient();

  const { data, error } = await supabase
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

  const request = data as unknown as TutoringRequest;

  const { data: sessionsData, error: sessionsError } = await supabase
    .from("sessions")
    .select(
      `
      id,
      starts_at,
      ends_at,
      meeting_link,
      status,
      session_notes,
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
    .eq("tutoring_request_id", request.id)
    .order("starts_at", { ascending: true });

  if (sessionsError) {
    throw new Error(sessionsError.message);
  }

  const sessions = sessionsData ?? [];

  const statusMessage =
    statusMessages[request.status] ||
    "Your request status has been updated by our team.";

  return (
    <main className="mx-auto max-w-6xl px-6 py-10">
      <div className="mb-8">
        <Link href="/dashboard" className="text-sm text-gray-600 hover:text-black">
          ← Back to dashboard
        </Link>

        <div className="mt-6 flex flex-col justify-between gap-4 md:flex-row md:items-start">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wide text-gray-500">
              Tutoring request
            </p>

            <h1 className="mt-3 text-3xl font-bold tracking-tight">
              {getCategoryName(request)}
            </h1>

            <p className="mt-2 text-gray-600">
              Submitted {formatDate(request.created_at)}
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
      </div>

      <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
        <div className="space-y-8">
          <section className="rounded-2xl border bg-white p-6 shadow-sm">
            <h2 className="text-xl font-semibold">Request details</h2>

            <div className="mt-4">
              <DetailRow label="Category" value={getCategoryName(request)} />
              <DetailRow label="Learning goal" value={request.learning_goal} />
              <DetailRow label="Current level" value={request.level} />
              <DetailRow label="Student name" value={request.student_name} />
              <DetailRow
                label="Student age / grade"
                value={request.student_age_band}
              />
              <DetailRow label="Preferred days" value={request.preferred_days} />
              <DetailRow
                label="Preferred times"
                value={request.preferred_times}
              />
              <DetailRow label="Budget" value={formatBudget(request)} />
              <DetailRow label="Contact name" value={request.contact_name} />
              <DetailRow label="Email" value={request.contact_email} />
              <DetailRow label="Phone" value={request.contact_phone} />
              <DetailRow
                label="Last updated"
                value={formatDate(request.updated_at)}
              />
            </div>
          </section>

          <section className="rounded-2xl border bg-white p-6 shadow-sm">
            <h2 className="text-xl font-semibold">Scheduled sessions</h2>

            <p className="mt-2 text-sm text-gray-600">
              Tutoring sessions created by the SkillBridge team will appear
              here.
            </p>

            {sessions.length === 0 ? (
              <div className="mt-5 rounded-lg border bg-gray-50 p-5 text-sm text-gray-600">
                No tutoring sessions have been scheduled yet.
              </div>
            ) : (
              <div className="mt-5 space-y-4">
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
                            {getProviderName(session)}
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
                            className="mt-3 inline-block rounded-md bg-black px-4 py-2 text-sm font-medium text-white hover:bg-gray-800"
                          >
                            Open meeting link
                          </a>
                        ) : (
                          <p className="mt-2 text-sm text-gray-500">
                            Meeting link will be added by the team.
                          </p>
                        )}

                        {session.session_notes ? (
                          <p className="mt-4 whitespace-pre-wrap text-sm text-gray-600">
                            {session.session_notes}
                          </p>
                        ) : null}
                      </div>
                    </div>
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
              Our team will contact you by email or phone when there is an
              update.
            </p>

            <Link
              href="/request-tutoring"
              className="mt-5 inline-block rounded-md border px-4 py-2 text-sm font-medium hover:bg-gray-50"
            >
              Submit another request
            </Link>
          </div>
        </aside>
      </div>
    </main>
  );
}