import Link from "next/link";

export default function Page() {
  return (
    <main className="mx-auto max-w-5xl px-6 py-12">
      <Link href="/" className="text-sm text-muted-foreground">
        ← Back home
      </Link>
      <section className="mt-12 max-w-3xl">
        <h1 className="text-4xl font-bold tracking-tight">Payments</h1>
        <p className="mt-4 text-lg text-muted-foreground">
          Create and track payment links, paid orders, refunds, and revenue.
        </p>
      </section>
    </main>
  );
}
