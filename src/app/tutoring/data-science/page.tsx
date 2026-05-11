import Link from "next/link";

export default function Page() {
  return (
    <main className="mx-auto max-w-5xl px-6 py-12">
      <Link href="/" className="text-sm text-muted-foreground">
        ← Back home
      </Link>
      <section className="mt-12 max-w-3xl">
        <h1 className="text-4xl font-bold tracking-tight">Data science tutoring</h1>
        <p className="mt-4 text-lg text-muted-foreground">
          Get help with data analysis, statistics, Python, notebooks, machine learning basics, and portfolio projects.
        </p>
        <Link
          href="/request-tutoring"
          className="mt-8 inline-flex rounded-md bg-black px-5 py-3 text-sm font-medium text-white"
        >
          Request data science tutoring
        </Link>
      </section>
    </main>
  );
}
