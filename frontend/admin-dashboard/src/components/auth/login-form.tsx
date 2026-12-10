"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useAuth } from "@/components/auth-provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/form";
import { ApiError, errorMessage } from "@/lib/api";
import { permissionForPath, safeNext } from "@/lib/nav";
import { AuthCard } from "./auth-card";

const schema = z.object({
  email: z.string().trim().min(1, "Enter your email address.").pipe(z.email("Enter a valid email address.")),
  password: z.string().min(1, "Enter your password."),
});
type Values = z.infer<typeof schema>;

function loginMessage(e: unknown): string {
  if (e instanceof ApiError) {
    if (e.status === 401) return "Invalid email or password.";
    if (e.status === 423) return "This account is temporarily locked after too many failed attempts. Please try again in about 15 minutes, or ask a SuperAdmin to unlock it.";
    if (e.status === 429) return e.retryAfter ? `Too many sign-in attempts. Please wait ${e.retryAfter} seconds and try again.` : "Too many sign-in attempts. Please wait a minute and try again.";
  }
  return errorMessage(e);
}

export function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const { status, login, can } = useAuth();
  const requested = safeNext(params.get("next"));
  // Never send someone to a page their role cannot open.
  const next = can(permissionForPath(requested)) ? requested : "/";
  const [formError, setFormError] = useState<string | null>(null);
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { email: "", password: "" } });

  useEffect(() => { if (status === "authenticated") router.replace(next); }, [status, next, router]);

  const onSubmit = handleSubmit(async (v) => {
    setFormError(null);
    try {
      await login(v.email, v.password);
    } catch (e) {
      setFormError(loginMessage(e));
    }
  });

  return (
    <AuthCard title="Sign in" subtitle="Use your EduGate staff account.">
      <form onSubmit={onSubmit} noValidate className="grid gap-4">
        {formError && <div role="alert" className="rounded-md border border-red-300 bg-red-50 px-3 py-2.5 text-sm text-red-900">{formError}</div>}
        <Input label="Email" type="email" autoComplete="username" autoFocus error={errors.email?.message} {...register("email")} />
        <Input label="Password" type="password" autoComplete="current-password" error={errors.password?.message} {...register("password")} />
        <Button type="submit" variant="primary" loading={isSubmitting || status === "authenticated"} className="w-full">Sign in</Button>
        <Link href="/forgot-password" className="text-center text-sm font-medium text-navy-700 hover:underline">Forgot your password?</Link>
      </form>
    </AuthCard>
  );
}
