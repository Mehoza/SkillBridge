import Link from "next/link";

import { createPublicFormSecurityFields } from "@/lib/form-security";
import { createSupabaseAdminClient } from "@/lib/supabase";
import { createProjectRequest } from "@/server/actions/project-requests";

export const dynamic = "force-dynamic";

export default async function RequestProjectPage() {
  const security = createPublicFormSecurityFields();
  const supabase = createSupabaseAdminClient();

  const { data: categories, error } = await supabase
    .from("service_categories")
    .select("id, name, description")
    .eq("type", "project")
    .eq("is_active", true)
    .order("name", { ascending: true });

  if (error) {
    throw new Error(error.message);
  }

  return (
    <main className="mx-auto max-w-3xl px-6 py-12">
      <div className="mb-8">
        <Link href="/" className="text-sm text-gray-600 hover:text-black">
          ← Back home
        </Link>

        <p className="mt-8 text-sm font-semibold uppercase tracking-wide text-gray-500">
          Project request
        </p>

        <h1 className="mt-3 text-4xl font-bold tracking-tight">
          Tell us what you need built or completed.
        </h1>

        <p className="mt-4 text-lg text-gray-600">
          Submit your project details and our team will review the scope, match
          the right expert, and contact you with next steps.
        </p>
      </div>

      <form
        action={createProjectRequest}
        className="space-y-6 rounded-2xl border bg-white p-6 shadow-sm"
      >
        <input
          type="hidden"
          name="submissionToken"
          value={security.submissionToken}
        />

        <input
          type="hidden"
          name="formStartedAt"
          value={security.formStartedAt}
        />

        <div className="hidden" aria-hidden="true">
          <label htmlFor="companyWebsite">Company website</label>
          <input
            id="companyWebsite"
            name="companyWebsite"
            type="text"
            tabIndex={-1}
            autoComplete="off"
          />
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          <div>
            <label
              htmlFor="contactName"
              className="block text-sm font-medium text-gray-900"
            >
              Your name *
            </label>

            <input
              id="contactName"
              name="contactName"
              type="text"
              required
              className="mt-2 w-full rounded-md border px-3 py-2 outline-none focus:ring-2 focus:ring-black"
              placeholder="Jane Doe"
            />
          </div>

          <div>
            <label
              htmlFor="contactEmail"
              className="block text-sm font-medium text-gray-900"
            >
              Email *
            </label>

            <input
              id="contactEmail"
              name="contactEmail"
              type="email"
              required
              className="mt-2 w-full rounded-md border px-3 py-2 outline-none focus:ring-2 focus:ring-black"
              placeholder="jane@example.com"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="contactPhone"
            className="block text-sm font-medium text-gray-900"
          >
            Phone / WhatsApp
          </label>

          <input
            id="contactPhone"
            name="contactPhone"
            type="text"
            className="mt-2 w-full rounded-md border px-3 py-2 outline-none focus:ring-2 focus:ring-black"
            placeholder="+1 555 000 0000"
          />
        </div>

        <div>
          <label
            htmlFor="categoryId"
            className="block text-sm font-medium text-gray-900"
          >
            Project category *
          </label>

          <select
            id="categoryId"
            name="categoryId"
            required
            className="mt-2 w-full rounded-md border px-3 py-2 outline-none focus:ring-2 focus:ring-black"
            defaultValue=""
          >
            <option value="" disabled>
              Choose a category
            </option>

            {categories?.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="title"
            className="block text-sm font-medium text-gray-900"
          >
            Project title *
          </label>

          <input
            id="title"
            name="title"
            type="text"
            required
            minLength={3}
            className="mt-2 w-full rounded-md border px-3 py-2 outline-none focus:ring-2 focus:ring-black"
            placeholder="Example: Build a landing page for my business"
          />
        </div>

        <div>
          <label
            htmlFor="description"
            className="block text-sm font-medium text-gray-900"
          >
            Project description *
          </label>

          <textarea
            id="description"
            name="description"
            required
            minLength={20}
            rows={7}
            className="mt-2 w-full rounded-md border px-3 py-2 outline-none focus:ring-2 focus:ring-black"
            placeholder="Describe what you need, what the final result should look like, any tools you prefer, and what deadline you have."
          />
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          <div>
            <label
              htmlFor="budgetMin"
              className="block text-sm font-medium text-gray-900"
            >
              Minimum budget
            </label>

            <input
              id="budgetMin"
              name="budgetMin"
              type="number"
              min="0"
              step="1"
              className="mt-2 w-full rounded-md border px-3 py-2 outline-none focus:ring-2 focus:ring-black"
              placeholder="100"
            />
          </div>

          <div>
            <label
              htmlFor="budgetMax"
              className="block text-sm font-medium text-gray-900"
            >
              Maximum budget
            </label>

            <input
              id="budgetMax"
              name="budgetMax"
              type="number"
              min="0"
              step="1"
              className="mt-2 w-full rounded-md border px-3 py-2 outline-none focus:ring-2 focus:ring-black"
              placeholder="500"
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
              className="mt-2 w-full rounded-md border px-3 py-2 outline-none focus:ring-2 focus:ring-black"
              defaultValue="USD"
            >
              <option value="USD">USD</option>
              <option value="CAD">CAD</option>
              <option value="GBP">GBP</option>
              <option value="EUR">EUR</option>
              <option value="MAD">MAD</option>
            </select>
          </div>
        </div>

        <div>
          <label
            htmlFor="deadline"
            className="block text-sm font-medium text-gray-900"
          >
            Preferred deadline
          </label>

          <input
            id="deadline"
            name="deadline"
            type="date"
            className="mt-2 w-full rounded-md border px-3 py-2 outline-none focus:ring-2 focus:ring-black"
          />
        </div>

        <div>
          <label
            htmlFor="referenceLinks"
            className="block text-sm font-medium text-gray-900"
          >
            Reference links
          </label>

          <textarea
            id="referenceLinks"
            name="referenceLinks"
            rows={4}
            className="mt-2 w-full rounded-md border px-3 py-2 outline-none focus:ring-2 focus:ring-black"
            placeholder="Paste links to examples, Google Drive files, websites, designs, videos, or references. One per line."
          />
        </div>

        <button
          type="submit"
          className="w-full rounded-md bg-black px-5 py-3 font-medium text-white hover:bg-gray-800"
        >
          Submit project request
        </button>
      </form>
    </main>
  );
}