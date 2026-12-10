"use client";

import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { contactSchema, type ContactValues } from "@/lib/forms/schemas";
import { useLeadForm } from "@/lib/forms/useLeadForm";
import { ConsentField, FormAlert, Honeypot, TextAreaField, TextField } from "./fields";
import { SuccessPanel } from "./SuccessPanel";

const blankToNull = (s: string | undefined): string | null => (s && s.trim() ? s.trim() : null);

function contactPayload(v: ContactValues, startedAt: number): Record<string, unknown> {
  return {
    name: v.name.trim(),
    email: v.email.trim(),
    phone: blankToNull(v.phone),
    subject: blankToNull(v.subject),
    message: v.message.trim(),
    privacyConsent: v.privacyConsent,
    website: v.website ?? "",
    formStartedAtMs: startedAt,
  };
}

export function ContactForm() {
  const form = useForm<ContactValues>({
    resolver: zodResolver(contactSchema),
    mode: "onTouched",
    defaultValues: { name: "", email: "", phone: "", subject: "", message: "", privacyConsent: false, website: "" },
  });
  const { register, handleSubmit, formState } = form;
  const { errors } = formState;
  const { state, submit } = useLeadForm<ContactValues>("/contact", form, contactPayload);

  useEffect(() => {
    if (state.status === "success") document.getElementById("contact-success")?.focus();
  }, [state.status]);

  if (state.status === "success" && state.result) {
    return (
      <div id="contact-success" tabIndex={-1} className="outline-none">
        <SuccessPanel result={state.result} kind="message" />
      </div>
    );
  }
  const submitting = state.status === "submitting" || formState.isSubmitting;

  return (
    <form noValidate onSubmit={handleSubmit(submit)} aria-busy={submitting} className="relative space-y-5">
      <FormAlert message={state.formError} items={state.fieldSummary} />
      <div className="grid gap-5 sm:grid-cols-2">
        <TextField label="Full name" required autoComplete="name" registration={register("name")} error={errors.name} className="sm:col-span-2" />
        <TextField label="Email" required type="email" autoComplete="email" inputMode="email" registration={register("email")} error={errors.email} />
        <TextField label="Phone / WhatsApp" type="tel" autoComplete="tel" inputMode="tel" placeholder="+880 1XXX XXXXXX" registration={register("phone")} error={errors.phone} />
        <TextField label="Subject" registration={register("subject")} error={errors.subject} className="sm:col-span-2" />
      </div>
      <TextAreaField label="Message" required rows={6} registration={register("message")} error={errors.message} placeholder="How can we help?" />
      <ConsentField registration={register("privacyConsent")} error={errors.privacyConsent} />
      <Honeypot registration={register("website")} />
      <button
        type="submit"
        disabled={submitting}
        className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-navy-900 px-8 py-4 text-base font-semibold text-white shadow-soft transition hover:bg-navy-700 disabled:cursor-not-allowed disabled:opacity-70 sm:w-auto"
      >
        {submitting && <Loader2 aria-hidden className="h-5 w-5 animate-spin" />}
        {submitting ? "Sending…" : "Send message"}
      </button>
    </form>
  );
}
