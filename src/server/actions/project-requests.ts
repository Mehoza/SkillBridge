"use server";

import { redirect } from "next/navigation";

import { sendProjectRequestNotifications } from "@/lib/email";
import {
  getFormString,
  isDuplicateSubmissionError,
  isLikelySpamSubmission,
} from "@/lib/form-security";
import { createSupabaseAdminClient } from "@/lib/supabase";
import { projectRequestSchema } from "@/lib/validations";

function parseReferenceLinks(value?: string) {
  if (!value) {
    return [];
  }

  return value
    .split(/\r?\n|,/)
    .map((item) => item.trim())
    .filter(Boolean);
}

export async function createProjectRequest(formData: FormData) {
  if (isLikelySpamSubmission(formData)) {
    redirect("/request-project/success");
  }

  const submissionToken = getFormString(formData, "submissionToken");

  if (!submissionToken) {
    throw new Error("Form expired. Please reload the page and try again.");
  }

  const rawData = {
    contactName: getFormString(formData, "contactName"),
    contactEmail: getFormString(formData, "contactEmail"),
    contactPhone: getFormString(formData, "contactPhone"),
    categoryId: getFormString(formData, "categoryId"),
    title: getFormString(formData, "title"),
    description: getFormString(formData, "description"),
    budgetMin: getFormString(formData, "budgetMin"),
    budgetMax: getFormString(formData, "budgetMax"),
    currency: getFormString(formData, "currency") || "USD",
    deadline: getFormString(formData, "deadline"),
    referenceLinks: getFormString(formData, "referenceLinks"),
  };

  const parsed = projectRequestSchema.safeParse(rawData);

  if (!parsed.success) {
    const errorMessage = parsed.error.issues
      .map((issue) => issue.message)
      .join(" ");

    throw new Error(errorMessage);
  }

  const referenceLinks = parseReferenceLinks(parsed.data.referenceLinks);

  const supabase = createSupabaseAdminClient();

  const { data: category } = await supabase
    .from("service_categories")
    .select("name")
    .eq("id", parsed.data.categoryId)
    .maybeSingle();

  const { error } = await supabase.from("project_requests").insert({
    submission_token: submissionToken,
    contact_name: parsed.data.contactName,
    contact_email: parsed.data.contactEmail,
    contact_phone: parsed.data.contactPhone ?? null,
    category_id: parsed.data.categoryId,
    title: parsed.data.title,
    description: parsed.data.description,
    budget_min: parsed.data.budgetMin ?? null,
    budget_max: parsed.data.budgetMax ?? null,
    currency: parsed.data.currency,
    deadline: parsed.data.deadline ?? null,
    file_urls: referenceLinks,
    status: "new",
  });

  if (error) {
    if (isDuplicateSubmissionError(error)) {
      redirect("/request-project/success");
    }

    throw new Error(error.message);
  }

  await sendProjectRequestNotifications({
    contactName: parsed.data.contactName,
    contactEmail: parsed.data.contactEmail,
    contactPhone: parsed.data.contactPhone ?? null,
    categoryName: category?.name ?? null,
    title: parsed.data.title,
    description: parsed.data.description,
    budgetMin: parsed.data.budgetMin ?? null,
    budgetMax: parsed.data.budgetMax ?? null,
    currency: parsed.data.currency,
    deadline: parsed.data.deadline ?? null,
    referenceLinks,
  });

  redirect("/request-project/success");
}