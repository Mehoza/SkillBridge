"use server";

import { redirect } from "next/navigation";

import { sendTutoringRequestNotifications } from "@/lib/email";
import {
  getFormString,
  isDuplicateSubmissionError,
  isLikelySpamSubmission,
} from "@/lib/form-security";
import { createSupabaseAdminClient } from "@/lib/supabase";
import { tutoringRequestSchema } from "@/lib/validations";

export async function createTutoringRequest(formData: FormData) {
  if (isLikelySpamSubmission(formData)) {
    redirect("/request-tutoring/success");
  }

  const submissionToken = getFormString(formData, "submissionToken");

  if (!submissionToken) {
    throw new Error("Form expired. Please reload the page and try again.");
  }

  const rawData = {
    contactName: getFormString(formData, "contactName"),
    contactEmail: getFormString(formData, "contactEmail"),
    contactPhone: getFormString(formData, "contactPhone"),
    studentName: getFormString(formData, "studentName"),
    studentAgeBand: getFormString(formData, "studentAgeBand"),
    categoryId: getFormString(formData, "categoryId"),
    level: getFormString(formData, "level"),
    learningGoal: getFormString(formData, "learningGoal"),
    preferredDays: getFormString(formData, "preferredDays"),
    preferredTimes: getFormString(formData, "preferredTimes"),
    budget: getFormString(formData, "budget"),
    currency: getFormString(formData, "currency") || "USD",
  };

  const parsed = tutoringRequestSchema.safeParse(rawData);

  if (!parsed.success) {
    const errorMessage = parsed.error.issues
      .map((issue) => issue.message)
      .join(" ");

    throw new Error(errorMessage);
  }

  const supabase = createSupabaseAdminClient();

  const { data: category } = await supabase
    .from("service_categories")
    .select("name")
    .eq("id", parsed.data.categoryId)
    .maybeSingle();

  const { error } = await supabase.from("tutoring_requests").insert({
    submission_token: submissionToken,
    contact_name: parsed.data.contactName,
    contact_email: parsed.data.contactEmail,
    contact_phone: parsed.data.contactPhone ?? null,
    student_name: parsed.data.studentName ?? null,
    student_age_band: parsed.data.studentAgeBand ?? null,
    category_id: parsed.data.categoryId,
    level: parsed.data.level ?? null,
    learning_goal: parsed.data.learningGoal,
    preferred_days: parsed.data.preferredDays ?? null,
    preferred_times: parsed.data.preferredTimes ?? null,
    budget: parsed.data.budget ?? null,
    currency: parsed.data.currency,
    status: "new",
  });

  if (error) {
    if (isDuplicateSubmissionError(error)) {
      redirect("/request-tutoring/success");
    }

    throw new Error(error.message);
  }

  await sendTutoringRequestNotifications({
    contactName: parsed.data.contactName,
    contactEmail: parsed.data.contactEmail,
    contactPhone: parsed.data.contactPhone ?? null,
    studentName: parsed.data.studentName ?? null,
    studentAgeBand: parsed.data.studentAgeBand ?? null,
    categoryName: category?.name ?? null,
    level: parsed.data.level ?? null,
    learningGoal: parsed.data.learningGoal,
    preferredDays: parsed.data.preferredDays ?? null,
    preferredTimes: parsed.data.preferredTimes ?? null,
    budget: parsed.data.budget ?? null,
    currency: parsed.data.currency,
  });

  redirect("/request-tutoring/success");
}