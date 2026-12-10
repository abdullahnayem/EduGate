"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { CONSULTATION_MODES, COUNTRIES, DEGREE_LEVELS, ENGLISH_TEST_STATUSES, type Country } from "@/lib/constants";
import { consultationSchema, type ConsultationValues } from "@/lib/forms/schemas";
import { useLeadForm } from "@/lib/forms/useLeadForm";
import { cn } from "@/lib/utils";
import { ConsentField, FormAlert, Honeypot, SelectField, TextAreaField, TextField } from "./fields";
import { SuccessPanel } from "./SuccessPanel";

type Kind = "enquiry" | "consultation";

export interface LeadFormProps {
  kind: Kind;
  defaultCountry?: Country;
  universityId?: number;
  universityName?: string;
  /** Compact: only the essentials are visible; everything else sits under "More details". */
  compact?: boolean;
  id?: string;
  className?: string;
  submitLabel?: string;
}

const TIME_SLOTS = [
  { value: "Morning", label: "Morning" },
  { value: "Afternoon", label: "Afternoon" },
  { value: "Evening", label: "Evening" },
] as const;

const blankToNull = (s: string | undefined): string | null => (s && s.trim() ? s.trim() : null);

function enquiryPayload(v: ConsultationValues, startedAt: number): Record<string, unknown> {
  return {
    fullName: v.fullName.trim(),
    email: v.email.trim(),
    phone: v.phone.trim(),
    preferredCountry: v.preferredCountry,
    studyLevel: v.studyLevel,
    preferredSubject: blankToNull(v.preferredSubject),
    academicQualification: blankToNull(v.academicQualification),
    englishTestStatus: v.englishTestStatus,
    englishTestScore: blankToNull(v.englishTestScore),
    preferredIntake: blankToNull(v.preferredIntake),
    message: blankToNull(v.message),
    privacyConsent: v.privacyConsent,
    universityId: v.universityId ? Number(v.universityId) : null,
    website: v.website ?? "",
    formStartedAtMs: startedAt,
  };
}

function consultationPayload(v: ConsultationValues, startedAt: number): Record<string, unknown> {
  return {
    ...enquiryPayload(v, startedAt),
    mode: v.mode,
    preferredDate: blankToNull(v.preferredDate),
    preferredTimeSlot: blankToNull(v.preferredTimeSlot),
  };
}

const OPTIONAL_KEYS = ["preferredSubject", "academicQualification", "englishTestStatus", "englishTestScore", "preferredIntake"] as const;

export function LeadForm({ kind, defaultCountry, universityId, universityName, compact = false, id, className, submitLabel }: LeadFormProps) {
  const form = useForm<ConsultationValues>({
    resolver: zodResolver(consultationSchema),
    mode: "onTouched",
    defaultValues: {
      fullName: "",
      email: "",
      phone: "",
      preferredCountry: defaultCountry as ConsultationValues["preferredCountry"],
      studyLevel: "" as ConsultationValues["studyLevel"],
      preferredSubject: "",
      academicQualification: "",
      englishTestStatus: "NotTaken",
      englishTestScore: "",
      preferredIntake: "",
      message: "",
      privacyConsent: false,
      universityId: universityId ? String(universityId) : "",
      website: "",
      mode: "Online",
      preferredDate: "",
      preferredTimeSlot: "",
    },
  });
  const { register, handleSubmit, formState } = form;
  const { errors } = formState;
  const { state, submit } = useLeadForm<ConsultationValues>(
    kind === "consultation" ? "/consultations" : "/enquiries",
    form,
    kind === "consultation" ? consultationPayload : enquiryPayload,
  );

  const [moreOpen, setMoreOpen] = useState(false);
  const hiddenError = OPTIONAL_KEYS.some((k) => errors[k]);

  // Return focus to the confirmation so screen readers announce it.
  useEffect(() => {
    if (state.status === "success") document.getElementById(`${id ?? kind}-success`)?.focus();
  }, [state.status, id, kind]);

  if (state.status === "success" && state.result) {
    return (
      <div id={`${id ?? kind}-success`} tabIndex={-1} className={cn("outline-none", className)}>
        <SuccessPanel result={state.result} kind={kind} />
      </div>
    );
  }

  const submitting = state.status === "submitting" || formState.isSubmitting;
  const optional = (
    <div className="grid gap-5 sm:grid-cols-2">
      <TextField label="Preferred subject / course" registration={register("preferredSubject")} error={errors.preferredSubject} placeholder="e.g. Business, Computer Science" />
      <TextField label="Latest qualification" registration={register("academicQualification")} error={errors.academicQualification} placeholder="e.g. HSC, A-levels, Bachelor's" />
      <SelectField label="English test" registration={register("englishTestStatus")} error={errors.englishTestStatus} options={ENGLISH_TEST_STATUSES} />
      <TextField label="English test score" registration={register("englishTestScore")} error={errors.englishTestScore} placeholder="e.g. IELTS 6.5" />
      <TextField label="Preferred intake" registration={register("preferredIntake")} error={errors.preferredIntake} placeholder="e.g. September 2027" className="sm:col-span-2" />
    </div>
  );

  return (
    <form
      id={id}
      noValidate
      onSubmit={handleSubmit(submit)}
      aria-busy={submitting}
      className={cn("relative space-y-5", className)}
    >
      {universityName && (
        <p className="rounded-xl bg-navy-50 px-4 py-3 text-sm text-navy-900">
          Enquiring about <strong>{universityName}</strong>
          {errors.universityId?.message && <span className="block font-medium text-red-700">{errors.universityId.message}</span>}
        </p>
      )}
      <FormAlert message={state.formError} items={state.fieldSummary} />

      <div className="grid gap-5 sm:grid-cols-2">
        <TextField label="Full name" required autoComplete="name" registration={register("fullName")} error={errors.fullName} className="sm:col-span-2" />
        <TextField label="Email" required type="email" autoComplete="email" inputMode="email" registration={register("email")} error={errors.email} />
        <TextField
          label="Phone / WhatsApp"
          required
          type="tel"
          autoComplete="tel"
          inputMode="tel"
          placeholder="+880 1XXX XXXXXX"
          hint="Bangladesh numbers are fine, e.g. +880 1712 345678 or 01712 345678."
          registration={register("phone")}
          error={errors.phone}
        />
        <SelectField label="Where do you want to study?" required placeholder="Select a country" options={COUNTRIES.map((c) => ({ value: c, label: c === "UK" ? "United Kingdom" : c }))} registration={register("preferredCountry")} error={errors.preferredCountry} />
        <SelectField label="Level of study" required placeholder="Select a level" options={DEGREE_LEVELS} registration={register("studyLevel")} error={errors.studyLevel} />

        {kind === "consultation" && (
          <>
            <SelectField label="How would you like to meet?" required options={CONSULTATION_MODES} registration={register("mode")} error={errors.mode} />
            <TextField
              label="Preferred date"
              type="date"
              registration={register("preferredDate")}
              error={errors.preferredDate}
              hint="Optional. Within the next 180 days."
            />
            <SelectField label="Preferred time of day" placeholder="No preference" options={TIME_SLOTS} registration={register("preferredTimeSlot")} error={errors.preferredTimeSlot} />
          </>
        )}
      </div>

      {compact ? (
        <details
          className="group rounded-xl border border-slate-200 bg-slate-50/60 px-4 py-3"
          open={moreOpen || hiddenError}
          onToggle={(e) => setMoreOpen((e.currentTarget as HTMLDetailsElement).open)}
        >
          <summary className="cursor-pointer text-sm font-semibold text-navy-900">More details (optional)</summary>
          <div className="mt-4">{optional}</div>
        </details>
      ) : (
        optional
      )}

      <TextAreaField
        label={kind === "consultation" ? "Anything you would like us to know?" : "Your message"}
        registration={register("message")}
        error={errors.message}
        rows={compact ? 3 : 4}
        placeholder="Tell us about your plans, questions or timeline."
      />

      <ConsentField registration={register("privacyConsent")} error={errors.privacyConsent} />
      <Honeypot registration={register("website")} />
      <input type="hidden" {...register("universityId")} />

      <button
        type="submit"
        disabled={submitting}
        className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-navy-900 px-8 py-4 text-base font-semibold text-white shadow-soft transition hover:bg-navy-700 disabled:cursor-not-allowed disabled:opacity-70 sm:w-auto"
      >
        {submitting && <Loader2 aria-hidden className="h-5 w-5 animate-spin" />}
        {submitting ? "Sending…" : (submitLabel ?? (kind === "consultation" ? "Request free consultation" : "Send enquiry"))}
      </button>
      <p className="text-xs leading-5 text-slate-500">
        Sending this form does not guarantee admission, a scholarship or a visa outcome. We will use your details only to respond to your request.
      </p>
    </form>
  );
}
