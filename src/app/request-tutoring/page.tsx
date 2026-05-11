import Link from "next/link";

import { createPublicFormSecurityFields } from "@/lib/form-security";
import { createSupabaseAdminClient } from "@/lib/supabase";
import { createTutoringRequest } from "@/server/actions/tutoring-requests";

export const dynamic = "force-dynamic";

export default async function RequestTutoringPage() {
  const security = createPublicFormSecurityFields();
  const supabase = createSupabaseAdminClient();

  const { data: categories, error } = await supabase
    .from("service_categories")
    .select("id, name, description")
    .eq("type", "tutoring")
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
          Tutoring request
        </p>

        <h1 className="mt-3 text-4xl font-bold tracking-tight">
          Tell us what you want to learn.
        </h1>

        <p className="mt-4 text-lg text-gray-600">
          Submit your request and our team will match you with the best
          available tutor based on subject, level, schedule, and learning goal.
        </p>
      </div>

      <form
        action={createTutoringRequest}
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

        <div className="grid gap-6 md:grid-cols-2">
          <div>
            <label
              htmlFor="studentName"
              className="block text-sm font-medium text-gray-900"
            >
              Student name
            </label>

            <input
              id="studentName"
              name="studentName"
              type="text"
              className="mt-2 w-full rounded-md border px-3 py-2 outline-none focus:ring-2 focus:ring-black"
              placeholder="Leave blank if this is for you"
            />
          </div>

          <div>
            <label
              htmlFor="studentAgeBand"
              className="block text-sm font-medium text-gray-900"
            >
              Student age / grade
            </label>

            <input
              id="studentAgeBand"
              name="studentAgeBand"
              type="text"
              className="mt-2 w-full rounded-md border px-3 py-2 outline-none focus:ring-2 focus:ring-black"
              placeholder="Adult, Grade 10, 14 years old, etc."
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="categoryId"
            className="block text-sm font-medium text-gray-900"
          >
            Tutoring category *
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
            htmlFor="level"
            className="block text-sm font-medium text-gray-900"
          >
            Current level
          </label>

          <select
            id="level"
            name="level"
            className="mt-2 w-full rounded-md border px-3 py-2 outline-none focus:ring-2 focus:ring-black"
            defaultValue=""
          >
            <option value="">Not sure</option>
            <option value="beginner">Beginner</option>
            <option value="intermediate">Intermediate</option>
            <option value="advanced">Advanced</option>
            <option value="school_support">School support</option>
          </select>
        </div>

        <div>
          <label
            htmlFor="learningGoal"
            className="block text-sm font-medium text-gray-900"
          >
            What do you need help with? *
          </label>

          <textarea
            id="learningGoal"
            name="learningGoal"
            required
            minLength={10}
            rows={6}
            className="mt-2 w-full rounded-md border px-3 py-2 outline-none focus:ring-2 focus:ring-black"
            placeholder="Example: I want to learn Photoshop for social media designs, or I need help understanding Python basics."
          />
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          <div>
            <label
              htmlFor="preferredDays"
              className="block text-sm font-medium text-gray-900"
            >
              Preferred days
            </label>

            <input
              id="preferredDays"
              name="preferredDays"
              type="text"
              className="mt-2 w-full rounded-md border px-3 py-2 outline-none focus:ring-2 focus:ring-black"
              placeholder="Weekdays, weekends, Mondays..."
            />
          </div>

          <div>
            <label
              htmlFor="preferredTimes"
              className="block text-sm font-medium text-gray-900"
            >
              Preferred times
            </label>

            <input
              id="preferredTimes"
              name="preferredTimes"
              type="text"
              className="mt-2 w-full rounded-md border px-3 py-2 outline-none focus:ring-2 focus:ring-black"
              placeholder="Evenings, mornings, after school..."
            />
          </div>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          <div>
            <label
              htmlFor="budget"
              className="block text-sm font-medium text-gray-900"
            >
              Budget per session
            </label>

            <input
              id="budget"
              name="budget"
              type="number"
              min="0"
              step="1"
              className="mt-2 w-full rounded-md border px-3 py-2 outline-none focus:ring-2 focus:ring-black"
              placeholder="30"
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

        <button
          type="submit"
          className="w-full rounded-md bg-black px-5 py-3 font-medium text-white hover:bg-gray-800"
        >
          Submit tutoring request
        </button>
      </form>
    </main>
  );
}