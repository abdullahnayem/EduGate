"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { ApiError, apiGet, errorMessage, loginRequest, logoutRequest, onSessionEvent, refreshSession } from "@/lib/api";
import { hasPermission } from "@/lib/nav";
import type { Permission } from "@/lib/nav";
import type { CurrentUser } from "@/lib/types";

type Status = "loading" | "authenticated" | "anonymous" | "unreachable";

interface AuthContextValue {
  status: Status;
  user: CurrentUser | null;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  retry: () => void;
  /** why the session could not be restored (network error, rate limiting) */
  problem: string | null;
  can: (perm: Permission) => boolean;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<{ status: Status; user: CurrentUser | null }>({ status: "loading", user: null });
  const [attempt, setAttempt] = useState(0);
  const [problem, setProblem] = useState<string | null>(null);

  // Restore the session on first load using the HttpOnly refresh cookie.
  useEffect(() => {
    let cancelled = false;
    refreshSession().then(
      async (session) => {
        let user = session.user;
        try { user = await apiGet<CurrentUser>("/auth/me"); } catch { /* use the roles from the refresh response */ }
        if (!cancelled) setState({ status: "authenticated", user });
      },
      (e: unknown) => {
        if (cancelled) return;
        const rejected = e instanceof ApiError && (e.status === 401 || e.status === 403);
        setState({ status: rejected ? "anonymous" : "unreachable", user: null });
        setProblem(rejected ? null : errorMessage(e));
      },
    );
    return () => { cancelled = true; };
  }, [attempt]);

  useEffect(() => onSessionEvent((ev) => {
    if (ev.type === "lost") setState({ status: "anonymous", user: null });
    else setState((s) => (s.status === "authenticated" ? { status: "authenticated", user: ev.session.user } : s));
  }), []);

  const login = useCallback(async (email: string, password: string) => {
    const session = await loginRequest(email, password);
    let user = session.user;
    try { user = await apiGet<CurrentUser>("/auth/me"); } catch { /* fall back */ }
    setState({ status: "authenticated", user });
  }, []);

  const logout = useCallback(async () => {
    await logoutRequest();
    setState({ status: "anonymous", user: null });
  }, []);

  const retry = useCallback(() => { setState({ status: "loading", user: null }); setAttempt((n) => n + 1); }, []);

  const value = useMemo<AuthContextValue>(() => ({
    ...state, problem, login, logout, retry, can: (perm) => hasPermission(state.user?.roles, perm),
  }), [state, problem, login, logout, retry]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}
