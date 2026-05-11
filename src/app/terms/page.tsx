export const metadata = {
  title: "Terms of Service | SkillBridge",
};

export default function TermsPage() {
  return (
    <main className="mx-auto max-w-4xl px-6 py-14">
      <p className="text-sm font-semibold uppercase tracking-wide text-gray-500">
        Terms
      </p>

      <h1 className="mt-4 text-4xl font-bold tracking-tight">
        Terms of Service
      </h1>

      <p className="mt-6 text-gray-600">
        Last updated: May 7, 2026
      </p>

      <section className="mt-10 space-y-8 leading-7 text-gray-700">
        <div>
          <h2 className="text-xl font-semibold text-gray-900">
            1. Platform purpose
          </h2>
          <p className="mt-3">
            SkillBridge provides a managed platform for tutoring and project
            support. Clients submit requests, and the team reviews and assigns
            appropriate tutors or freelancers from the internal provider network.
          </p>
        </div>

        <div>
          <h2 className="text-xl font-semibold text-gray-900">
            2. No guaranteed outcome
          </h2>
          <p className="mt-3">
            We aim to provide high-quality support, but we do not guarantee
            specific grades, employment outcomes, project results, income, or
            business performance.
          </p>
        </div>

        <div>
          <h2 className="text-xl font-semibold text-gray-900">
            3. Acceptable use
          </h2>
          <p className="mt-3">
            Users must provide accurate information, communicate respectfully,
            and use the platform for lawful learning and project purposes.
            Harassment, fraud, abuse, cheating, or misuse of services is not
            allowed.
          </p>
        </div>

        <div>
          <h2 className="text-xl font-semibold text-gray-900">
            4. Academic integrity
          </h2>
          <p className="mt-3">
            SkillBridge supports tutoring, explanation, feedback, and skill
            development. We do not support cheating, impersonation, exam
            completion, plagiarism, or submitting work as a student’s own when it
            was completed by someone else.
          </p>
        </div>

        <div>
          <h2 className="text-xl font-semibold text-gray-900">
            5. Payments and cancellations
          </h2>
          <p className="mt-3">
            Payment, cancellation, refund, and delivery terms may depend on the
            specific tutoring session or project agreement. These details should
            be confirmed before work begins.
          </p>
        </div>

        <div>
          <h2 className="text-xl font-semibold text-gray-900">
            6. Contact
          </h2>
          <p className="mt-3">
            Questions about these terms can be sent to support@yourdomain.com.
          </p>
        </div>
      </section>

      <div className="mt-10 rounded-2xl border bg-amber-50 p-5 text-sm leading-6 text-amber-900">
        These are starter terms for MVP use. Before public launch, review them
        with a qualified legal professional for your location, services, and
        target users.
      </div>
    </main>
  );
}