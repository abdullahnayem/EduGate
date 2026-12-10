"use client";

import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/form";
import { errorMessage, forgotPassword } from "@/lib/api";
import { AuthCard } from "./auth-card";

const schema = z.object({ email: z.string().trim().min(1, "Enter your email address.").pipe(z.email("Enter a valid email address.")) });
type Values = z.infer<typeof schema>;

export function ForgotForm() {
  const [done, setDone] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { email: "" } });

  const onSubmit = handleSubmit(async (v) => {
    setFormError(null);
    try { setDone(await forgotPassword(v.email)); } catch (e) { setFormError(errorMessage(e)); }
  });

  return (
    <AuthCard title="Reset your password" subtitle="Enter your staff email and we will send you a reset link.">
      {done ? (
        <div className="grid gap-4">
          <p role="status" className="rounded-md border border-green-300 bg-green-50 px-3 py-2.5 text-sm text-green-900">{done}</p>
          <Link href="/login" className="text-center text-sm font-medium text-navy-700 hover:underline">Back to sign in</Link>
        </div>
      ) : (
        <form onSubmit={onSubmit} noValidate className="grid gap-4">
          {formError && <div role="alert" className="rounded-md border border-red-300 bg-red-50 px-3 py-2.5 text-sm text-red-900">{formError}</div>}
          <Input label="Email" type="email" autoComplete="email" autoFocus error={errors.email?.message} {...register("email")} />
          <Button type="submit" loading={isSubmitting} className="w-full">Send reset link</Button>
          <Link href="/login" className="text-center text-sm font-medium text-navy-700 hover:underline">Back to sign in</Link>
        </form>
      )}
    </AuthCard>
  );
}
