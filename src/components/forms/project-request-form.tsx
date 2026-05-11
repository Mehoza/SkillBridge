"use client";

import { useState } from "react";

const projectCategories = [
  "Graphic design",
  "Photo editing",
  "Video editing",
  "Website development",
  "AI automation",
  "Data analysis",
  "Dashboards",
];

export function ProjectRequestForm() {
  const [submitted, setSubmitted] = useState(false);

  if (submitted) {
    return (
      <div className="rounded-lg border p-6">
        <h2 className="text-xl font-semibold">Project request received</h2>
        <p className="mt-2 text-muted-foreground">
          We will review your brief, estimate the scope, and assign the right
          specialist from our team.
        </p>
      </div>
    );
  }

  return (
    <form
      className="grid gap-5 rounded-lg border p-6"
      onSubmit={(event) => {
        event.preventDefault();
        // TODO: Connect to Supabase through a server action.
        setSubmitted(true);
      }}
    >
      <div className="grid gap-2">
        <label htmlFor="name" className="text-sm font-medium">
          Your name
        </label>
        <input id="name" name="name" className="rounded-md border px-3 py-2" />
      </div>

      <div className="grid gap-2">
        <label htmlFor="email" className="text-sm font-medium">
          Email
        </label>
        <input
          id="email"
          name="email"
          type="email"
          className="rounded-md border px-3 py-2"
        />
      </div>

      <div className="grid gap-2">
        <label htmlFor="category" className="text-sm font-medium">
          Project category
        </label>
        <select id="category" name="category" className="rounded-md border px-3 py-2">
          {projectCategories.map((category) => (
            <option key={category}>{category}</option>
          ))}
        </select>
      </div>

      <div className="grid gap-2">
        <label htmlFor="title" className="text-sm font-medium">
          Project title
        </label>
        <input
          id="title"
          name="title"
          className="rounded-md border px-3 py-2"
          placeholder="Example: Build a landing page for my startup"
        />
      </div>

      <div className="grid gap-2">
        <label htmlFor="description" className="text-sm font-medium">
          Project brief
        </label>
        <textarea
          id="description"
          name="description"
          rows={6}
          className="rounded-md border px-3 py-2"
          placeholder="Describe what you need, deadline, style, files, and desired outcome."
        />
      </div>

      <div className="grid gap-2">
        <label htmlFor="budget" className="text-sm font-medium">
          Budget range
        </label>
        <input
          id="budget"
          name="budget"
          className="rounded-md border px-3 py-2"
          placeholder="Example: $100-$300"
        />
      </div>

      <button
        type="submit"
        className="rounded-md bg-black px-5 py-3 text-sm font-medium text-white"
      >
        Submit project request
      </button>
    </form>
  );
}
