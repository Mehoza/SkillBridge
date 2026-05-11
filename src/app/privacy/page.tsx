export const metadata = {
  title: "Privacy Policy | SkillBridge",
};

export default function PrivacyPage() {
  return (
    <main className="mx-auto max-w-4xl px-6 py-14">
      <p className="text-sm font-semibold uppercase tracking-wide text-gray-500">
        Privacy Policy
      </p>

      <h1 className="mt-4 text-4xl font-bold tracking-tight">
        Privacy Policy
      </h1>

      <p className="mt-6 text-gray-600">
        Last updated: May 7, 2026
      </p>

      <section className="mt-10 space-y-8 leading-7 text-gray-700">
        <div>
          <h2 className="text-xl font-semibold text-gray-900">
            1. Information we collect
          </h2>
          <p className="mt-3">
            SkillBridge collects information submitted through request forms,
            account registration, dashboards, and communication with the team.
            This may include names, email addresses, phone numbers, learning
            goals, project descriptions, preferred schedules, budget ranges, and
            service-related notes.
          </p>
        </div>

        <div>
          <h2 className="text-xl font-semibold text-gray-900">
            2. How we use information
          </h2>
          <p className="mt-3">
            We use submitted information to review requests, match clients with
            appropriate tutors or freelancers, schedule sessions, manage project
            work, communicate updates, and improve the platform.
          </p>
        </div>

        <div>
          <h2 className="text-xl font-semibold text-gray-900">
            3. Service providers
          </h2>
          <p className="mt-3">
            We may use trusted third-party tools for authentication, database
            hosting, email delivery, analytics, deployment, and payment
            processing. These tools are used only as needed to operate the
            platform.
          </p>
        </div>

        <div>
          <h2 className="text-xl font-semibold text-gray-900">
            4. Children and students
          </h2>
          <p className="mt-3">
            When services involve minors, parents or guardians should submit and
            manage requests. We collect only the information needed to provide
            tutoring or support and avoid collecting unnecessary child data.
          </p>
        </div>

        <div>
          <h2 className="text-xl font-semibold text-gray-900">
            5. Data retention
          </h2>
          <p className="mt-3">
            We retain request, account, and operational information as needed to
            provide services, resolve issues, maintain records, and comply with
            applicable obligations.
          </p>
        </div>

        <div>
          <h2 className="text-xl font-semibold text-gray-900">
            6. Contact
          </h2>
          <p className="mt-3">
            For privacy questions or deletion requests, contact:
            support@yourdomain.com.
          </p>
        </div>
      </section>

      <div className="mt-10 rounded-2xl border bg-amber-50 p-5 text-sm leading-6 text-amber-900">
        This is a starter privacy policy for MVP use. Before public launch,
        review it with a qualified legal professional for your country, target
        market, and student/child-safety requirements.
      </div>
    </main>
  );
}