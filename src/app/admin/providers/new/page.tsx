import Link from "next/link";

import { createProvider } from "@/server/actions/providers";

export const dynamic = "force-dynamic";

export default function NewProviderPage() {
  return (
    <main className="mx-auto max-w-5xl px-6 py-10">
      <div className="mb-8">
        <Link href="/admin/providers" className="text-sm text-gray-600 hover:text-black">
          ← Back to providers
        </Link>

        <h1 className="mt-4 text-3xl font-bold tracking-tight">
          Add provider
        </h1>

        <p className="mt-2 text-gray-600">
          Add a tutor, freelancer, or someone who can do both.
        </p>
      </div>

      <form
        action={createProvider}
        className="rounded-2xl border bg-white p-6 shadow-sm"
      >
        <div className="grid gap-8 lg:grid-cols-2">
          <section>
            <h2 className="text-xl font-semibold">Basic information</h2>

            <div className="mt-5 space-y-5">
              <div>
                <label
                  htmlFor="fullName"
                  className="block text-sm font-medium text-gray-900"
                >
                  Full name *
                </label>

                <input
                  id="fullName"
                  name="fullName"
                  type="text"
                  required
                  className="mt-2 w-full rounded-md border px-3 py-2 outline-none focus:ring-2 focus:ring-black"
                  placeholder="Jane Doe"
                />
              </div>

              <div>
                <label
                  htmlFor="email"
                  className="block text-sm font-medium text-gray-900"
                >
                  Email *
                </label>

                <input
                  id="email"
                  name="email"
                  type="email"
                  required
                  className="mt-2 w-full rounded-md border px-3 py-2 outline-none focus:ring-2 focus:ring-black"
                  placeholder="jane@example.com"
                />
              </div>

              <div>
                <label
                  htmlFor="phone"
                  className="block text-sm font-medium text-gray-900"
                >
                  Phone / WhatsApp
                </label>

                <input
                  id="phone"
                  name="phone"
                  type="text"
                  className="mt-2 w-full rounded-md border px-3 py-2 outline-none focus:ring-2 focus:ring-black"
                  placeholder="+1 555 000 0000"
                />
              </div>

              <div className="grid gap-5 md:grid-cols-2">
                <div>
                  <label
                    htmlFor="country"
                    className="block text-sm font-medium text-gray-900"
                  >
                    Country
                  </label>

                  <input
                    id="country"
                    name="country"
                    type="text"
                    className="mt-2 w-full rounded-md border px-3 py-2 outline-none focus:ring-2 focus:ring-black"
                    placeholder="Morocco, Italy, US..."
                  />
                </div>

                <div>
                  <label
                    htmlFor="timezone"
                    className="block text-sm font-medium text-gray-900"
                  >
                    Timezone
                  </label>

                  <input
                    id="timezone"
                    name="timezone"
                    type="text"
                    defaultValue="UTC"
                    className="mt-2 w-full rounded-md border px-3 py-2 outline-none focus:ring-2 focus:ring-black"
                    placeholder="UTC, Europe/Rome..."
                  />
                </div>
              </div>
            </div>
          </section>

          <section>
            <h2 className="text-xl font-semibold">Provider profile</h2>

            <div className="mt-5 space-y-5">
              <div>
                <label
                  htmlFor="providerType"
                  className="block text-sm font-medium text-gray-900"
                >
                  Provider type *
                </label>

                <select
                  id="providerType"
                  name="providerType"
                  required
                  defaultValue="both"
                  className="mt-2 w-full rounded-md border px-3 py-2 outline-none focus:ring-2 focus:ring-black"
                >
                  <option value="tutor">Tutor only</option>
                  <option value="freelancer">Freelancer only</option>
                  <option value="both">Tutor + freelancer</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="headline"
                  className="block text-sm font-medium text-gray-900"
                >
                  Headline
                </label>

                <input
                  id="headline"
                  name="headline"
                  type="text"
                  className="mt-2 w-full rounded-md border px-3 py-2 outline-none focus:ring-2 focus:ring-black"
                  placeholder="Full-stack developer and AI tutor"
                />
              </div>

              <div>
                <label
                  htmlFor="bio"
                  className="block text-sm font-medium text-gray-900"
                >
                  Bio
                </label>

                <textarea
                  id="bio"
                  name="bio"
                  rows={5}
                  className="mt-2 w-full rounded-md border px-3 py-2 outline-none focus:ring-2 focus:ring-black"
                  placeholder="Short internal/public description of what this provider can help with."
                />
              </div>
            </div>
          </section>
        </div>

        <div className="mt-8 grid gap-8 lg:grid-cols-2">
          <section>
            <h2 className="text-xl font-semibold">Skills and languages</h2>

            <div className="mt-5 space-y-5">
              <div>
                <label
                  htmlFor="skills"
                  className="block text-sm font-medium text-gray-900"
                >
                  Skills
                </label>

                <textarea
                  id="skills"
                  name="skills"
                  rows={5}
                  className="mt-2 w-full rounded-md border px-3 py-2 outline-none focus:ring-2 focus:ring-black"
                  placeholder="Photoshop, Python, React, Data analysis&#10;One per line or comma separated"
                />
              </div>

              <div>
                <label
                  htmlFor="languages"
                  className="block text-sm font-medium text-gray-900"
                >
                  Languages
                </label>

                <input
                  id="languages"
                  name="languages"
                  type="text"
                  className="mt-2 w-full rounded-md border px-3 py-2 outline-none focus:ring-2 focus:ring-black"
                  placeholder="English, French, Arabic..."
                />
              </div>
            </div>
          </section>

          <section>
            <h2 className="text-xl font-semibold">Rates and notes</h2>

            <div className="mt-5 space-y-5">
              <div className="grid gap-5 md:grid-cols-2">
                <div>
                  <label
                    htmlFor="hourlyRate"
                    className="block text-sm font-medium text-gray-900"
                  >
                    Hourly rate
                  </label>

                  <input
                    id="hourlyRate"
                    name="hourlyRate"
                    type="number"
                    min="0"
                    step="1"
                    className="mt-2 w-full rounded-md border px-3 py-2 outline-none focus:ring-2 focus:ring-black"
                    placeholder="25"
                  />
                </div>

                <div>
                  <label
                    htmlFor="currency"
                    className="block text-sm font-medium text-gray-900"
                  >
                    Currency
                  </label>

                  <select
                    id="currency"
                    name="currency"
                    defaultValue="USD"
                    className="mt-2 w-full rounded-md border px-3 py-2 outline-none focus:ring-2 focus:ring-black"
                  >
                    <option value="USD">USD</option>
                    <option value="EUR">EUR</option>
                    <option value="GBP">GBP</option>
                    <option value="CAD">CAD</option>
                    <option value="NGN">NGN</option>
                    <option value="GHS">GHS</option>
                  </select>
                </div>
              </div>

              <div>
                <label
                  htmlFor="projectRateNotes"
                  className="block text-sm font-medium text-gray-900"
                >
                  Project rate notes
                </label>

                <textarea
                  id="projectRateNotes"
                  name="projectRateNotes"
                  rows={4}
                  className="mt-2 w-full rounded-md border px-3 py-2 outline-none focus:ring-2 focus:ring-black"
                  placeholder="Example: Landing pages from $150, dashboards from $250..."
                />
              </div>

              <div>
                <label
                  htmlFor="internalNotes"
                  className="block text-sm font-medium text-gray-900"
                >
                  Internal notes
                </label>

                <textarea
                  id="internalNotes"
                  name="internalNotes"
                  rows={4}
                  className="mt-2 w-full rounded-md border px-3 py-2 outline-none focus:ring-2 focus:ring-black"
                  placeholder="Private notes visible only to admin."
                />
              </div>

              <label className="flex items-start gap-3 rounded-lg border bg-gray-50 p-3 text-sm">
                <input
                  type="checkbox"
                  name="isActive"
                  defaultChecked
                  className="mt-1"
                />

                <span>
                  <span className="font-medium text-gray-900">
                    Active provider
                  </span>
                  <span className="mt-1 block text-gray-600">
                    Active providers are available for future assignment.
                  </span>
                </span>
              </label>
            </div>
          </section>
        </div>

        <div className="mt-8 flex flex-wrap justify-end gap-3 border-t pt-6">
          <Link
            href="/admin/providers"
            className="rounded-md border px-5 py-3 font-medium hover:bg-gray-50"
          >
            Cancel
          </Link>

          <button
            type="submit"
            className="rounded-md bg-black px-5 py-3 font-medium text-white hover:bg-gray-800"
          >
            Create provider
          </button>
        </div>
      </form>
    </main>
  );
}