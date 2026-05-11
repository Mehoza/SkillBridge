import { randomUUID } from "crypto";

const MINIMUM_FORM_TIME_MS = 2000;
const MAXIMUM_FORM_TIME_MS = 24 * 60 * 60 * 1000;

export function createPublicFormSecurityFields() {
  return {
    submissionToken: randomUUID(),
    formStartedAt: String(Date.now()),
  };
}

export function getFormString(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

export function isLikelySpamSubmission(formData: FormData) {
  const honeypot = getFormString(formData, "companyWebsite");

  if (honeypot) {
    return true;
  }

  const formStartedAt = Number(getFormString(formData, "formStartedAt"));

  if (!Number.isFinite(formStartedAt)) {
    return true;
  }

  const formAge = Date.now() - formStartedAt;

  if (formAge < MINIMUM_FORM_TIME_MS) {
    return true;
  }

  if (formAge > MAXIMUM_FORM_TIME_MS) {
    return true;
  }

  return false;
}

export function isDuplicateSubmissionError(error: {
  code?: string;
  message?: string;
}) {
  return (
    error.code === "23505" &&
    Boolean(error.message?.includes("submission_token"))
  );
}