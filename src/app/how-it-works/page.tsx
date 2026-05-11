import Link from "next/link";

export const metadata = {
  title: "About | SkillBridge",
};

export default function AboutPage() {
  return (
    <main className="mx-auto max-w-5xl px-6 py-14">
      <p className="text-sm font-semibold uppercase tracking-wide text-gray-500">
        About SkillBridge
      </p>

      <h1 className="mt-4 max-w-3xl text-4xl font-bold tracking-tight">
        A managed platform for tutoring and digital project support.
      </h1>

      <p className="mt-6 max-w-3xl text-lg leading-8 text-gray-600">
        SkillBridge helps learners, parents, professionals, and clients request
        help from a trusted internal team. Instead of browsing random profiles or
        comparing bids, clients submit a request and our team matches it with the
        right available tutor or freelancer.
      </p>

      <section className="mt-12 grid gap-6 md:grid-cols-3">
        <div className="rounded-2xl border bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold">Tutoring</h2>
          <p className="mt-3 text-gray-600">
            Support for Adobe tools, coding, AI, data science, full-stack
            development, and school subjects.
          </p>
        </div>

        <div className="rounded-2xl border bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold">Projects</h2>
          <p className="mt-3 text-gray-600">
            Help with design, video editing, websites, dashboards, automation,
            data analysis, and technical work.
          </p>
        </div>

        <div className="rounded-2xl border bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold">Managed matching</h2>
          <p className="mt-3 text-gray-600">
            Requests are reviewed internally so the right person can be assigned
            based on skill, scope, and availability.
          </p>
        </div>
      </section>

      <section className="mt-12 rounded-2xl border bg-white p-8 shadow-sm">
        <h2 className="text-2xl font-bold">Our operating principle</h2>

        <p className="mt-4 max-w-3xl leading-7 text-gray-600">
          We are not building an open marketplace where clients choose from
          hundreds of unknown providers. SkillBridge is designed as a managed
          service platform: the team reviews every request and assigns the right
          expert internally.
        </p>

        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            href="/request-tutoring"
            className="rounded-md bg-black px-5 py-3 text-sm font-medium text-white hover:bg-gray-800"
          >
            Request tutoring
          </Link>

          <Link
            href="/request-project"
            className="rounded-md border px-5 py-3 text-sm font-medium hover:bg-gray-50"
          >
            Request a project
          </Link>
        </div>
      </section>
    </main>
  );
}