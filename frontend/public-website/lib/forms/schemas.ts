import { z } from "zod";
import { COUNTRIES, DEGREE_LEVELS, ENGLISH_TEST_STATUSES, CONSULTATION_MODES } from "@/lib/constants";

// Mirrors the server FluentValidation rules in EduGate.Application/Features/Leads.
const PHONE_RX = /^\+?[0-9][0-9\s\-()]{5,19}$/;
const noControlChars = (s: string) => ![...s].some((ch) => {
  const c = ch.charCodeAt(0);
  return c < 32 || (c >= 127 && c <= 159);
});

const fullName = (msg = "Enter your full name") =>
  z.string().trim().min(2, msg).max(120, "Name must be 120 characters or fewer").refine(noControlChars, "Name contains invalid characters");
const email = z.string().trim().min(1, "Enter your email address").max(200, "Email must be 200 characters or fewer").pipe(z.email("Enter a valid email address"));
const phone = z
  .string()
  .trim()
  .min(1, "Enter your phone number")
  .regex(PHONE_RX, "Enter a valid phone number, e.g. +880 1XXX XXXXXX (digits, +, spaces and dashes; 7–20 characters)");
const optionalText = (max: number, label: string) => z.string().trim().max(max, `${label} must be ${max} characters or fewer`);
const country = z.enum(COUNTRIES, { error: "Choose UK, Australia or Japan" });
const level = z.enum(DEGREE_LEVELS.map((l) => l.value) as [string, ...string[]], { error: "Choose a study level" });
const englishStatus = z.enum(ENGLISH_TEST_STATUSES.map((s) => s.value) as [string, ...string[]], { error: "Choose an option" });
const consent = z.boolean().refine((v) => v === true, "You must accept the privacy policy to continue");

const studentFields = {
  fullName: fullName(),
  email,
  phone,
  preferredCountry: country,
  studyLevel: level,
  preferredSubject: optionalText(120, "Subject"),
  academicQualification: optionalText(200, "Qualification"),
  englishTestStatus: englishStatus,
  englishTestScore: optionalText(30, "Score"),
  preferredIntake: optionalText(60, "Intake"),
  message: optionalText(3000, "Message"),
  privacyConsent: consent,
  universityId: z.string().trim().regex(/^\d*$/, "Invalid university").optional(),
  website: z.string().optional(), // honeypot
};

export const enquirySchema = z.object(studentFields);
export type EnquiryValues = z.infer<typeof enquirySchema>;

function inRange(dateStr: string): boolean {
  const d = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(d.getTime())) return false;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const max = new Date(today);
  max.setDate(max.getDate() + 180);
  return d >= today && d <= max;
}

export const consultationSchema = z.object({
  ...studentFields,
  mode: z.enum(CONSULTATION_MODES.map((m) => m.value) as [string, ...string[]], { error: "Choose how you would like to meet" }),
  preferredDate: z
    .string()
    .trim()
    .refine((v) => v === "" || inRange(v), "Choose a date from today up to 180 days ahead")
    .optional(),
  preferredTimeSlot: optionalText(40, "Time slot"),
});
export type ConsultationValues = z.infer<typeof consultationSchema>;

export const contactSchema = z.object({
  name: fullName(),
  email,
  phone: z
    .string()
    .trim()
    .refine((v) => v === "" || PHONE_RX.test(v), "Enter a valid phone number")
    .optional(),
  subject: optionalText(150, "Subject"),
  message: z.string().trim().min(10, "Please write at least 10 characters").max(4000, "Message must be 4000 characters or fewer"),
  privacyConsent: consent,
  website: z.string().optional(),
});
export type ContactValues = z.infer<typeof contactSchema>;
