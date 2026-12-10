"use client";

import { useId } from "react";
import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes, Ref } from "react";
import { cn } from "./cn";

interface FieldShell {
  label?: string;
  hint?: ReactNode;
  error?: string;
  required?: boolean;
  /** extra classes for the wrapper */
  wrapperClassName?: string;
}

const controlBase =
  "block w-full rounded-md border bg-white px-3 text-sm text-ink placeholder:text-slate-400 transition-colors focus-visible:outline-2 focus-visible:outline-navy-700 focus-visible:outline-offset-0 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500";
const controlState = (error?: string) => (error ? "border-red-500 bg-red-50/40" : "border-navy-200 hover:border-navy-600/60");

export function FormField({ label, hint, error, required, htmlFor, children, className }: FieldShell & { htmlFor: string; children: ReactNode; className?: string }) {
  return (
    <div className={cn("min-w-0", className)}>
      {label && (
        <label htmlFor={htmlFor} className="mb-1 flex items-center gap-1 text-[13px] font-medium text-navy-900">
          {label}
          {required && <span className="text-red-600" aria-hidden="true">*</span>}
          {required && <span className="sr-only">(required)</span>}
        </label>
      )}
      {children}
      {hint && !error && <p id={`${htmlFor}-hint`} className="mt-1 text-xs text-slate-500">{hint}</p>}
      {error && <p id={`${htmlFor}-error`} role="alert" className="mt-1 text-xs font-medium text-red-700">{error}</p>}
    </div>
  );
}

function describedBy(id: string, error?: string, hint?: ReactNode) {
  return error ? `${id}-error` : hint ? `${id}-hint` : undefined;
}

export interface InputProps extends InputHTMLAttributes<HTMLInputElement>, FieldShell { ref?: Ref<HTMLInputElement> }
export function Input({ label, hint, error, required, wrapperClassName, className, id, ref, ...rest }: InputProps) {
  const auto = useId();
  const fid = id ?? auto;
  return (
    <FormField label={label} hint={hint} error={error} required={required} htmlFor={fid} className={wrapperClassName}>
      <input id={fid} ref={ref} required={required} aria-invalid={error ? true : undefined} aria-describedby={describedBy(fid, error, hint)}
        className={cn(controlBase, "h-9", controlState(error), className)} {...rest} />
    </FormField>
  );
}

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement>, FieldShell { ref?: Ref<HTMLTextAreaElement> }
export function Textarea({ label, hint, error, required, wrapperClassName, className, id, rows = 4, ref, ...rest }: TextareaProps) {
  const auto = useId();
  const fid = id ?? auto;
  return (
    <FormField label={label} hint={hint} error={error} required={required} htmlFor={fid} className={wrapperClassName}>
      <textarea id={fid} ref={ref} rows={rows} required={required} aria-invalid={error ? true : undefined} aria-describedby={describedBy(fid, error, hint)}
        className={cn(controlBase, "py-2 leading-relaxed", controlState(error), className)} {...rest} />
    </FormField>
  );
}

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement>, FieldShell { ref?: Ref<HTMLSelectElement> }
export function Select({ label, hint, error, required, wrapperClassName, className, id, ref, children, ...rest }: SelectProps) {
  const auto = useId();
  const fid = id ?? auto;
  return (
    <FormField label={label} hint={hint} error={error} required={required} htmlFor={fid} className={wrapperClassName}>
      <select id={fid} ref={ref} required={required} aria-invalid={error ? true : undefined} aria-describedby={describedBy(fid, error, hint)}
        className={cn(controlBase, "h-9 pr-8", controlState(error), className)} {...rest}>
        {children}
      </select>
    </FormField>
  );
}

export interface CheckboxProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "type"> { label: ReactNode; hint?: ReactNode; error?: string; ref?: Ref<HTMLInputElement>; wrapperClassName?: string }
export function Checkbox({ label, hint, error, className, wrapperClassName, id, ref, ...rest }: CheckboxProps) {
  const auto = useId();
  const fid = id ?? auto;
  return (
    <div className={wrapperClassName}>
      <label htmlFor={fid} className={cn("flex cursor-pointer items-start gap-2.5 text-sm text-ink", rest.disabled && "cursor-not-allowed opacity-60")}>
        <input id={fid} ref={ref} type="checkbox" aria-invalid={error ? true : undefined} aria-describedby={describedBy(fid, error, hint)}
          className={cn("mt-0.5 h-4 w-4 shrink-0 rounded border-navy-200 accent-navy-900", className)} {...rest} />
        <span>
          <span className="font-medium">{label}</span>
          {hint && <span id={`${fid}-hint`} className="mt-0.5 block text-xs font-normal text-slate-500">{hint}</span>}
        </span>
      </label>
      {error && <p id={`${fid}-error`} role="alert" className="mt-1 text-xs font-medium text-red-700">{error}</p>}
    </div>
  );
}

/** Toggle switch (a styled checkbox with role=switch). */
export function Switch({ checked, onChange, label, disabled, id }: { checked: boolean; onChange: (v: boolean) => void; label: string; disabled?: boolean; id?: string }) {
  return (
    <button type="button" role="switch" id={id} aria-checked={checked} aria-label={label} disabled={disabled} onClick={() => onChange(!checked)}
      className={cn("relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors disabled:cursor-not-allowed disabled:opacity-50", checked ? "bg-navy-900" : "bg-slate-300")}>
      <span className={cn("inline-block h-4 w-4 rounded-full bg-white shadow transition-transform", checked ? "translate-x-[18px]" : "translate-x-0.5")} />
    </button>
  );
}

export function FormSection({ title, description, children, className }: { title: string; description?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <fieldset className={cn("rounded-lg border border-navy-100 bg-white p-4 sm:p-5", className)}>
      <legend className="px-1 text-sm font-semibold text-navy-900">{title}</legend>
      {description && <p className="-mt-1 mb-3 text-xs text-slate-500">{description}</p>}
      <div className="grid gap-4">{children}</div>
    </fieldset>
  );
}
