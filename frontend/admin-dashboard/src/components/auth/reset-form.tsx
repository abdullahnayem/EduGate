"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/form";
import { ApiError, errorMessage, resetPassword } from "@/lib/api";
import { AuthCard } from "./auth-card";

// Mirrors the server policy (ASP.NET Identity): 12+ chars, upper, lower, digit, symbol, 5+ distinct characters.
const schema = z.object({
  newPassword: z.string()
    .min(12, "Use at least 12 characters.")
    .max(200, "Use at most 200 characters.")
    .regex(/[a-z]/, "Include a lowercase letter.")
    .regex(/[A-Z]/, "Include an uppercase letter.")
    .regex(/[0-9]/, "Include a number.")
    .regex(/[^A-Za-z0-9]/, "Include a symbol such as ! or #.")
    .refine((v) => new Set(v).size >= 5, "Use at least 5 different characters."),
  confirm: z.string(),
}).refine((v) => v.newPassword === v.confirm, { path: ["confirm"], message: "Passwords do not match." });
type Values = z.infer<typeof schema>;

export function ResetForm() {
  const params = useSearchParams();
  const email = params.get("email") ?? "";
  const token = params.get("token") ?? "";
  const [done, setDone] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const { register, handleSubmit, setError, formState: { errors, isSubmitting } } = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { newPassword: "", confirm: "" } });

  if (!email || !token) {
    return (
      <AuthCard title="Reset link not valid">
        <p className="text-sm text-slate-700">This password reset link is incomplete. Request a new one and use the link from the latest email.</p>
        <Link href="/forgot-password" className="mt-4 inline-block text-sm font-semibold text-navy-700 hover:underline">Request a new link</Link>
      </AuthCard>
    );
  }

  const onSubmit = handleSubmit(async (v) => {
    setFormError(null);
    try {
      setDone(await resetPassword({ email, token, newPassword: v.newPassword }));
    } catch (e) {
      if (e instanceof ApiError && e.isValidation && e.details) {
        const msg = Object.entries(e.details).find(([k]) => k.toLowerCase().includes("password"))?.[1]?.[0];
        if (msg) { setError("newPassword", { message: msg }); return; }
      }
      setFormError(e instanceof ApiError && e.code === "invalid_token" ? "This reset link is invalid or has expired. Request a new one." : errorMessage(e));
    }
  });

  return (
    <AuthCard title="Choose a new password" subtitle={`For ${email}`}>
      {done ? (
        <div className="grid gap-4">
          <p role="status" className="rounded-md border border-green-300 bg-green-50 px-3 py-2.5 text-sm text-green-900">{done}</p>
          <Link href="/login" className="inline-flex h-9 items-center justify-center rounded-md bg-navy-900 px-4 text-sm font-medium text-white hover:bg-navy-800">Go to sign in</Link>
        </div>
      ) : (
        <form onSubmit={onSubmit} noValidate className="grid gap-4">
          {formError && (
            <div role="alert" className="rounded-md border border-red-300 bg-red-50 px-3 py-2.5 text-sm text-red-900">
              {formError} <Link href="/forgot-password" className="font-semibold underline">Request a new link</Link>
            </div>
          )}
          <Input label="New password" type="password" autoComplete="new-password" autoFocus hint="At least 12 characters with upper and lower case letters, a number and a symbol." error={errors.newPassword?.message} {...register("newPassword")} />
          <Input label="Confirm new password" type="password" autoComplete="new-password" error={errors.confirm?.message} {...register("confirm")} />
          <Button type="submit" loading={isSubmitting} className="w-full">Set new password</Button>
        </form>
      )}
    </AuthCard>
  );
}
