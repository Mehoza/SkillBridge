import Link from "next/link";

export default function ProjectRequestSuccessPage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-2xl flex-col items-center justify-center px-6 py-12 text-center">
      <p className="text-sm font-semibold uppercase tracking-wide text-gray-500">
        Project request received
      </p>

      <h1 className="mt-4 text-4xl font-bold tracking-tight">
        We received your project request.
      </h1>

      <p className="mt-4 text-lg text-gray-600">
        Our team will review your project, check who is best available, and
        contact you with the next step.
      </p>

      <div className="mt-8 flex gap-3">
        <Link
          href="/"
          className="rounded-md bg-black px-5 py-3 font-medium text-white hover:bg-gray-800"
        >
          Back home
        </Link>

        <Link
          href="/request-tutoring"
          className="rounded-md border px-5 py-3 font-medium hover:bg-gray-50"
        >
          Request tutoring
        </Link>
      </div>
    </main>
  );
}