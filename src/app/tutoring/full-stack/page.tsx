import Link from "next/link";

export default function Page() {
  return (
    <main className="mx-auto max-w-5xl px-6 py-12">
      <Link href="/" className="text-sm text-muted-foreground">
        ← Back home
      </Link>
      <section className="mt-12 max-w-3xl">
        <h1 className="text-4xl font-bold tracking-tight">Full-stack development tutoring</h1>
        <p className="mt-4 text-lg text-muted-foreground">
          Learn frontend, backend, APIs, databases, deployment, and real-world web application development.
        </p>
        <Link
          href="/request-tutoring"
          className="mt-8 inline-flex rounded-md bg-black px-5 py-3 text-sm font-medium text-white"
        >
          Request full-stack tutoring
        </Link>
      </section>
    </main>
  );
}
