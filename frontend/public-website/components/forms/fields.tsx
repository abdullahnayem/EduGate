"use client";

import Link from "next/link";
import { useId, type ReactNode } from "react";
import type { FieldError, UseFormRegisterReturn } from "react-hook-form";
import { cn } from "@/lib/utils";

interface BaseProps {
  label: string;
  registration: UseFormRegisterReturn;
  error?: FieldError;
  hint?: string;
  required?: boolean;
  className?: string;
}

function Shell({ id, label, required, hint, error, className, children }: { id: string; label: string; required?: boolean; hint?: string; error?: FieldError; className?: string; children: ReactNode }) {
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold text-navy-950">
        {label}
        {required ? (
          <>
            <span aria-hidden className="ml-0.5 text-red-700">*</span>
            <span className="sr-only"> (required)</span>
          </>
        ) : (
          <span className="ml-1.5 text-xs font-normal text-slate-500">optional</span>
        )}
      </label>
      {children}
      {hint && !error && (
        <p id={`${id}-hint`} className="mt-1.5 text-sm text-slate-600">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} role="alert" className="mt-1.5 text-sm font-medium text-red-700">
          {error.message}
        </p>
      )}
    </div>
  );
}

function describedBy(id: string, hint?: string, error?: FieldError): string | undefined {
  if (error) return `${id}-error`;
  if (hint) return `${id}-hint`;
  return undefined;
}

export function TextField({ label, registration, error, hint, required, className, type = "text", placeholder, autoComplete, inputMode, min, max }: BaseProps & { type?: string; placeholder?: string; autoComplete?: string; inputMode?: "text" | "tel" | "email" | "numeric"; min?: string; max?: string }) {
  const id = useId();
  return (
    <Shell id={id} label={label} required={required} hint={hint} error={error} className={className}>
      <input
        id={id}
        type={type}
        placeholder={placeholder}
        autoComplete={autoComplete}
        inputMode={inputMode}
        min={min}
        max={max}
        aria-invalid={error ? true : undefined}
        aria-required={required || undefined}
        aria-describedby={describedBy(id, hint, error)}
        className="field-input"
        {...registration}
      />
    </Shell>
  );
}

export function SelectField({ label, registration, error, hint, required, className, options, placeholder }: BaseProps & { options: readonly { value: string; label: string }[]; placeholder?: string }) {
  const id = useId();
  return (
    <Shell id={id} label={label} required={required} hint={hint} error={error} className={className}>
      <select
        id={id}
        aria-invalid={error ? true : undefined}
        aria-required={required || undefined}
        aria-describedby={describedBy(id, hint, error)}
        className="field-input appearance-none bg-[url('data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 width=%2220%22 height=%2220%22 viewBox=%220 0 24 24%22 fill=%22none%22 stroke=%22%2310285f%22 stroke-width=%222.5%22 stroke-linecap=%22round%22 stroke-linejoin=%22round%22><path d=%22m6 9 6 6 6-6%22/></svg>')] bg-[length:1.1rem] bg-[right_0.9rem_center] bg-no-repeat pr-10"
        {...registration}
      >
        {placeholder !== undefined && <option value="">{placeholder}</option>}
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </Shell>
  );
}

export function TextAreaField({ label, registration, error, hint, required, className, rows = 4, placeholder }: BaseProps & { rows?: number; placeholder?: string }) {
  const id = useId();
  return (
    <Shell id={id} label={label} required={required} hint={hint} error={error} className={className}>
      <textarea
        id={id}
        rows={rows}
        placeholder={placeholder}
        aria-invalid={error ? true : undefined}
        aria-required={required || undefined}
        aria-describedby={describedBy(id, hint, error)}
        className="field-input resize-y"
        {...registration}
      />
    </Shell>
  );
}

export function ConsentField({ registration, error }: { registration: UseFormRegisterReturn; error?: FieldError }) {
  const id = useId();
  return (
    <div>
      <div className="flex items-start gap-3">
        <input
          id={id}
          type="checkbox"
          aria-invalid={error ? true : undefined}
          aria-required
          aria-describedby={error ? `${id}-error` : undefined}
          className="mt-1 h-5 w-5 shrink-0 rounded border-slate-400 accent-navy-900"
          {...registration}
        />
        <label htmlFor={id} className="text-sm leading-6 text-slate-700">
          I agree to EduGate International using my details to respond to this request, as described in the{" "}
          <Link href="/policy-and-conditions" target="_blank" rel="noopener noreferrer" className="font-semibold text-navy-800 underline decoration-gold-500 decoration-2 underline-offset-2">
            policy and conditions
          </Link>
          .<span aria-hidden className="ml-0.5 text-red-700">*</span>
          <span className="sr-only"> (required)</span>
        </label>
      </div>
      {error && (
        <p id={`${id}-error`} role="alert" className="mt-1.5 pl-8 text-sm font-medium text-red-700">
          {error.message}
        </p>
      )}
    </div>
  );
}

/** Visually hidden honeypot. Real users never see or reach it; bots that fill every input trip it. */
export function Honeypot({ registration }: { registration: UseFormRegisterReturn }) {
  return (
    <div aria-hidden="true" className="absolute -left-[9999px] top-auto h-px w-px overflow-hidden" style={{ clip: "rect(0 0 0 0)" }}>
      <label>
        Leave this field empty
        <input type="text" tabIndex={-1} autoComplete="off" {...registration} />
      </label>
    </div>
  );
}

export function FormAlert({ message, items }: { message: string | null; items?: string[] }) {
  if (!message) return null;
  return (
    <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900">
      <p className="font-semibold">{message}</p>
      {items && items.length > 0 && (
        <ul className={cn("mt-1 list-disc pl-5")}>
          {items.map((t, i) => (
            <li key={i}>{t}</li>
          ))}
        </ul>
      )}
    </div>
  );
}
