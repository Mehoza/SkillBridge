import Link from "next/link";

export default function Page() {
  return (
    <main className="mx-auto max-w-5xl px-6 py-12">
      <Link href="/" className="text-sm text-muted-foreground">
        ← Back home
      </Link>
      <section className="mt-12 max-w-3xl">
        <h1 className="text-4xl font-bold tracking-tight">My tutoring sessions</h1>
        <p className="mt-4 text-lg text-muted-foreground">
          View scheduled, completed, and cancelled tutoring sessions.
        </p>
      </section>
    </main>
  );
}
