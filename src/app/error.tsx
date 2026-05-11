"use client";

import Link from "next/link";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & {
    digest?: string;
  };
  reset: () => void;
}) {
  return (
    <main className="mx-auto flex min-h-[70vh] max-w-2xl flex-col items-center justify-center px-6 py-16 text-center">
      <p className="text-sm font-semibold uppercase tracking-wide text-gray-500">
        Something went wrong
      </p>

      <h1 className="mt-4 text-4xl font-bold tracking-tight">
        We could not load this page.
      </h1>

      <p className="mt-4 text-lg text-gray-600">
        Please try again. If the problem continues, contact the SkillBridge
        team.
      </p>

      {process.env.NODE_ENV === "development" ? (
        <pre className="mt-6 max-w-full overflow-auto rounded-lg border bg-gray-50 p-4 text-left text-xs text-gray-700">
          {error.message}
        </pre>
      ) : null}

      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <button
          type="button"
          onClick={reset}
          className="rounded-md bg-black px-5 py-3 text-sm font-medium text-white hover:bg-gray-800"
        >
          Try again
        </button>

        <Link
          href="/"
          className="rounded-md border px-5 py-3 text-sm font-medium hover:bg-gray-50"
        >
          Back home
        </Link>
      </div>
    </main>
  );
}