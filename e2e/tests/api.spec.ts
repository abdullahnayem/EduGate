import { test, expect } from '@playwright/test';
import { env } from '../playwright.config';
import { apiLogin, auth, uniq } from './helpers';

test.describe('API contract (black-box)', () => {
  test('exposes exactly three destinations', async ({ request }) => {
    const res = await request.get(`${env.apiUrl}/api/v1/destinations`);
    expect(res.ok()).toBeTruthy();
    const countries = (await res.json()).data.map((d: { country: string }) => d.country).sort();
    expect(countries).toEqual(['Australia', 'Japan', 'UK']);
  });

  test('rejects unsupported destination countries on lead forms', async ({ request }) => {
    const res = await request.post(`${env.apiUrl}/api/v1/enquiries`, {
      data: { fullName: 'Test Student', email: `${uniq()}@example.com`, phone: '+8801712345678', preferredCountry: 'Canada', studyLevel: 'Undergraduate', englishTestStatus: 'Planning', privacyConsent: true, formStartedAtMs: Date.now() - 20_000 },
    });
    expect(res.status()).toBe(400);
  });

  test('admin endpoints are closed without a token and open with one', async ({ request }) => {
    expect((await request.get(`${env.apiUrl}/api/v1/admin/dashboard`)).status()).toBe(401);
    const token = await apiLogin(request);
    const res = await request.get(`${env.apiUrl}/api/v1/admin/dashboard`, { headers: auth(token) });
    expect(res.status()).toBe(200);
  });

  test('swagger is not exposed in production-like environments', async ({ request }) => {
    test.skip(env.apiUrl.includes('localhost:5080'), 'direct dev API has Swagger enabled by design');
    expect((await request.get(`${env.apiUrl}/swagger`)).status()).toBe(404);
  });
});
