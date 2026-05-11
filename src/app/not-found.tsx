import Link from "next/link";

export default function NotFoundPage() {
  return (
    <main className="mx-auto flex min-h-[70vh] max-w-2xl flex-col items-center justify-center px-6 py-16 text-center">
      <p className="text-sm font-semibold uppercase tracking-wide text-gray-500">
        404
      </p>

      <h1 className="mt-4 text-4xl font-bold tracking-tight">
        Page not found.
      </h1>

      <p className="mt-4 text-lg text-gray-600">
        The page you are looking for does not exist or may have been moved.
      </p>

      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link
          href="/"
          className="rounded-md bg-black px-5 py-3 text-sm font-medium text-white hover:bg-gray-800"
        >
          Back home
        </Link>

        <Link
          href="/contact"
          className="rounded-md border px-5 py-3 text-sm font-medium hover:bg-gray-50"
        >
          Contact support
        </Link>
      </div>
    </main>
  );
}