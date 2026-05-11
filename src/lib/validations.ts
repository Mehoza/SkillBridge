import { z } from "zod";

const emptyStringToUndefined = (value: unknown) => {
  if (typeof value === "string" && value.trim() === "") {
    return undefined;
  }

  return value;
};

const optionalTrimmedString = z.preprocess(
  emptyStringToUndefined,
  z.string().trim().optional()
);

const optionalMoneyAmount = z.preprocess((value) => {
  if (value === "" || value === null || typeof value === "undefined") {
    return undefined;
  }

  if (typeof value === "string") {
    return Number(value);
  }

  return value;
}, z.number().nonnegative("Amount cannot be negative.").optional());

export const tutoringRequestSchema = z.object({
  contactName: z.string().trim().min(2, "Your name is required."),
  contactEmail: z.string().trim().email("Enter a valid email address."),
  contactPhone: optionalTrimmedString,
  studentName: optionalTrimmedString,
  studentAgeBand: optionalTrimmedString,
  categoryId: z.string().uuid("Please choose a tutoring category."),
  level: optionalTrimmedString,
  learningGoal: z
    .string()
    .trim()
    .min(10, "Please explain what you need help with."),
  preferredDays: optionalTrimmedString,
  preferredTimes: optionalTrimmedString,
  budget: optionalMoneyAmount,
  currency: z.string().length(3).default("USD"),
});

export const projectRequestSchema = z
  .object({
    contactName: z.string().trim().min(2, "Your name is required."),
    contactEmail: z.string().trim().email("Enter a valid email address."),
    contactPhone: optionalTrimmedString,
    categoryId: z.string().uuid("Please choose a project category."),
    title: z.string().trim().min(3, "Project title is required."),
    description: z
      .string()
      .trim()
      .min(20, "Please describe the project in more detail."),
    budgetMin: optionalMoneyAmount,
    budgetMax: optionalMoneyAmount,
    currency: z.string().length(3).default("USD"),
    deadline: optionalTrimmedString,
    referenceLinks: optionalTrimmedString,
  })
  .superRefine((data, ctx) => {
    if (
      typeof data.budgetMin === "number" &&
      typeof data.budgetMax === "number" &&
      data.budgetMin > data.budgetMax
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Minimum budget cannot be greater than maximum budget.",
        path: ["budgetMin"],
      });
    }
  });

export type TutoringRequestInput = z.infer<typeof tutoringRequestSchema>;
export type ProjectRequestInput = z.infer<typeof projectRequestSchema>;