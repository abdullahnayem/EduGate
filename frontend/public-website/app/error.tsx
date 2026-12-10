"use client";

import { useEffect } from "react";
import Link from "next/link";
import { buttonStyles } from "@/components/ui/Button";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <section className="container-page py-24 sm:py-32" role="alert">
      <p className="eyebrow">Something went wrong</p>
      <h1 className="mt-4 max-w-2xl text-5xl leading-[1.05] sm:text-6xl">We couldn&rsquo;t load this page.</h1>
      <p className="mt-5 max-w-xl text-lg leading-8 text-slate-600">
        This is usually temporary. Please try again, or come back in a few minutes.
      </p>
      {error.digest && <p className="mt-3 text-sm text-slate-500">Reference: {error.digest}</p>}
      <div className="mt-8 flex flex-wrap gap-3">
        <button type="button" onClick={reset} className={buttonStyles({ variant: "primary" })}>
          Try again
        </button>
        <Link href="/" className={buttonStyles({ variant: "outline" })}>
          Back to home
        </Link>
      </div>
    </section>
  );
}
