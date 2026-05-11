"use client";

import { useState } from "react";

const tutoringCategories = [
  "Adobe Photoshop / Illustrator",
  "Python / AI basics",
  "Data science basics",
  "Full-stack web development",
  "High school math / science",
];

export function TutoringRequestForm() {
  const [submitted, setSubmitted] = useState(false);

  if (submitted) {
    return (
      <div className="rounded-lg border p-6">
        <h2 className="text-xl font-semibold">Request received</h2>
        <p className="mt-2 text-muted-foreground">
          We will review your request and match you with the right available
          tutor.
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
          What do you need help with?
        </label>
        <select id="category" name="category" className="rounded-md border px-3 py-2">
          {tutoringCategories.map((category) => (
            <option key={category}>{category}</option>
          ))}
        </select>
      </div>

      <div className="grid gap-2">
        <label htmlFor="goal" className="text-sm font-medium">
          Learning goal
        </label>
        <textarea
          id="goal"
          name="goal"
          rows={5}
          className="rounded-md border px-3 py-2"
          placeholder="Example: I want to learn Photoshop basics for social media designs."
        />
      </div>

      <div className="grid gap-2">
        <label htmlFor="availability" className="text-sm font-medium">
          Preferred availability
        </label>
        <input
          id="availability"
          name="availability"
          className="rounded-md border px-3 py-2"
          placeholder="Example: Weekdays after 6pm"
        />
      </div>

      <button
        type="submit"
        className="rounded-md bg-black px-5 py-3 text-sm font-medium text-white"
      >
        Submit tutoring request
      </button>
    </form>
  );
}
