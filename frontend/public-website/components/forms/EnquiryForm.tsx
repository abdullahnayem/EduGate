"use client";

import { LeadForm, type LeadFormProps } from "./LeadForm";

export function EnquiryForm(props: Omit<LeadFormProps, "kind">) {
  return <LeadForm kind="enquiry" {...props} />;
}

export function ConsultationForm(props: Omit<LeadFormProps, "kind">) {
  return <LeadForm kind="consultation" {...props} />;
}
