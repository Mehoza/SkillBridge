import Link from "next/link";

export const metadata = {
  title: "Contact | SkillBridge",
};

export default function ContactPage() {
  return (
    <main className="mx-auto max-w-5xl px-6 py-14">
      <p className="text-sm font-semibold uppercase tracking-wide text-gray-500">
        Contact
      </p>

      <h1 className="mt-4 max-w-3xl text-4xl font-bold tracking-tight">
        Contact the SkillBridge team.
      </h1>

      <p className="mt-6 max-w-3xl text-lg leading-8 text-gray-600">
        Use the request forms for new tutoring or project needs. For support,
        corrections, safety concerns, or account questions, contact the team
        directly.
      </p>

      <section className="mt-12 grid gap-6 md:grid-cols-3">
        <div className="rounded-2xl border bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold">Tutoring request</h2>
          <p className="mt-3 text-gray-600">
            Need learning support, school help, coding, AI, data, or Adobe
            tutoring?
          </p>
          <Link
            href="/request-tutoring"
            className="mt-5 inline-block font-medium text-blue-600 hover:underline"
          >
            Request tutoring →
          </Link>
        </div>

        <div className="rounded-2xl border bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold">Project request</h2>
          <p className="mt-3 text-gray-600">
            Need help with a website, dashboard, design, video, data, or
            automation project?
          </p>
          <Link
            href="/request-project"
            className="mt-5 inline-block font-medium text-blue-600 hover:underline"
          >
            Request a project →
          </Link>
        </div>

        <div className="rounded-2xl border bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold">Support</h2>
          <p className="mt-3 text-gray-600">
            For support or safety concerns, email the admin team.
          </p>
          <p className="mt-5 font-medium text-gray-900">
            support@yourdomain.com
          </p>
        </div>
      </section>

      <section className="mt-12 rounded-2xl border bg-white p-8 shadow-sm">
        <h2 className="text-2xl font-bold">Before launch</h2>

        <p className="mt-4 leading-7 text-gray-600">
          Replace <span className="font-medium">support@yourdomain.com</span>{" "}
          with your real support email after you connect your domain and Resend
          sender email.
        </p>
      </section>
    </main>
  );
}