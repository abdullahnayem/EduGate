import Link from "next/link";
import { CheckCircle2 } from "lucide-react";
import type { SubmissionResult } from "@/lib/api/types";

/** Honest success state: confirms receipt and shows the reference number. Never claims an email/SMS was sent. */
export function SuccessPanel({ result, kind }: { result: SubmissionResult; kind: "enquiry" | "consultation" | "message" }) {
  const what = kind === "consultation" ? "consultation request" : kind === "enquiry" ? "enquiry" : "message";
  return (
    <div role="status" aria-live="polite" tabIndex={-1} className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6 sm:p-8">
      <CheckCircle2 aria-hidden className="h-10 w-10 text-emerald-700" />
      <h3 className="mt-4 font-display text-2xl text-navy-950">We have received your {what}.</h3>
      <p className="mt-2 leading-7 text-slate-700">
        A member of our team will review it and get back to you using the contact details you gave us. Please keep your reference number and quote it if you contact us.
      </p>
      <p className="mt-5 text-sm font-semibold uppercase tracking-wider text-slate-600">Your reference number</p>
      <p className="mt-1 select-all font-mono text-2xl font-bold tracking-wide text-navy-950">{result.referenceNumber}</p>
      {result.duplicate && <p className="mt-3 text-sm text-slate-700">This looks like a request we already have on file, so we have not created a second one.</p>}
      <div className="mt-6 flex flex-wrap gap-4 text-sm font-semibold">
        <Link href="/" className="text-navy-800 underline decoration-gold-500 decoration-2 underline-offset-4">Back to home</Link>
        <Link href="/universities" className="text-navy-800 underline decoration-gold-500 decoration-2 underline-offset-4">Browse universities</Link>
      </div>
    </div>
  );
}
