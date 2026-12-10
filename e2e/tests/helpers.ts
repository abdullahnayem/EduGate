import { APIRequestContext, expect } from '@playwright/test';
import { env } from '../playwright.config';

export const uniq = (p = 'e2e') => `${p}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

export function requireAdminCreds() {
  if (!env.adminEmail || !env.adminPassword) throw new Error('Set E2E_ADMIN_EMAIL and E2E_ADMIN_PASSWORD (a SuperAdmin created with provision-admin).');
}

let cachedToken: { token: string; at: number } | null = null;

/** Logs in once and reuses the 15-minute access token so the suite stays well below the API's login rate limit. */
export async function apiLogin(request: APIRequestContext): Promise<string> {
  requireAdminCreds();
  if (cachedToken && Date.now() - cachedToken.at < 10 * 60_000) return cachedToken.token;
  const res = await request.post(`${env.apiUrl}/api/v1/auth/login`, { data: { email: env.adminEmail, password: env.adminPassword } });
  expect(res.status(), await res.text()).toBe(200);
  const token = (await res.json()).data.accessToken as string;
  cachedToken = { token, at: Date.now() };
  return token;
}

export const auth = (token: string) => ({ Authorization: `Bearer ${token}` });
