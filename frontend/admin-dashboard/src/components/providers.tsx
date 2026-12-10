"use client";

import type { ReactNode } from "react";
import { AuthProvider } from "./auth-provider";
import { ConfirmProvider } from "./ui/confirm";
import { ToastProvider } from "./ui/toast";

export function Providers({ children }: { children: ReactNode }) {
  return (
    <ToastProvider>
      <ConfirmProvider>
        <AuthProvider>{children}</AuthProvider>
      </ConfirmProvider>
    </ToastProvider>
  );
}
