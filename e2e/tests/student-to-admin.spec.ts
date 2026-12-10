import { test, expect, Page } from '@playwright/test';
import { env } from '../playwright.config';
import { apiLogin, auth, requireAdminCreds, uniq } from './helpers';

async function adminLogin(page: Page) {
  requireAdminCreds();
  await page.goto(`${env.adminUrl}/login`);
  await page.getByLabel('Email').fill(env.adminEmail);
  await page.getByLabel('Password').fill(env.adminPassword);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page).not.toHaveURL(/\/login/);
}

test.describe('Full journey: student enquiry -> staff handling', () => {
  test('student submits an enquiry, staff finds it, works it, and the history is recorded', async ({ browser }) => {
    const email = `${uniq('journey')}@example.com`;
    const name = `Journey ${uniq('S')}`;

    // ---- student (public website, anonymous browser context) ----
    const studentCtx = await browser.newContext();
    const student = await studentCtx.newPage();
    await student.goto(`${env.publicUrl}/study-in-uk`);
    await student.getByLabel('Full name').fill(name);
    await student.getByLabel('Email').fill(email);
    await student.getByLabel(/Phone/i).first().fill('+8801812345678');
    await student.getByLabel('Level of study').selectOption('Postgraduate');
    await student.getByLabel(/I agree/i).check();
    await student.waitForTimeout(3500);
    await student.getByRole('button', { name: /send enquiry/i }).first().click();
    const ref = (await student.getByText(/EG-ENQ-\d{8}-[A-Z0-9]{6}/).first().innerText()).match(/EG-ENQ-\d{8}-[A-Z0-9]{6}/)![0];
    await studentCtx.close();

    // ---- staff (admin dashboard) ----
    const staffCtx = await browser.newContext();
    const staff = await staffCtx.newPage();
    await adminLogin(staff);
    await staff.goto(`${env.adminUrl}/enquiries`);
    await staff.getByPlaceholder(/Name, email, phone or reference/).fill(ref);
    await staff.getByRole('link', { name: new RegExp(name) }).first().click();
    await expect(staff.getByText(ref).first()).toBeVisible();
    await expect(staff.getByText(email).first()).toBeVisible();

    await staff.getByLabel('New status').selectOption('Contacted');
    await staff.getByLabel('Comment (optional)').fill('Called the student; interested in the September intake.');
    await staff.getByRole('button', { name: 'Update status' }).click();
    await expect(staff.getByText('Called the student; interested in the September intake.')).toBeVisible();

    await staff.getByLabel('New note').fill('Needs IELTS guidance.');
    await staff.getByRole('button', { name: 'Add note' }).click();
    await expect(staff.getByText('Needs IELTS guidance.')).toBeVisible();

    // The change must be durable (re-load from the API), not just optimistic UI.
    await staff.reload();
    await expect(staff.getByText('Needs IELTS guidance.')).toBeVisible();
    await expect(staff.getByText('Contacted').first()).toBeVisible();
    await staffCtx.close();
  });

  test('refresh cookie keeps staff signed in across reloads and sign-out ends the session', async ({ page }) => {
    await adminLogin(page);
    await page.reload();
    await expect(page).not.toHaveURL(/\/login/);
    await page.getByRole('button', { name: 'Sign out' }).click();
    await expect(page).toHaveURL(/\/login/);
    await page.goto(`${env.adminUrl}/enquiries`);
    await expect(page).toHaveURL(/\/login/);
  });

  test('unauthenticated visitors cannot see admin pages', async ({ page }) => {
    await page.goto(`${env.adminUrl}/enquiries`);
    await expect(page).toHaveURL(/\/login/);
  });

  test('admin site is not indexable', async ({ request }) => {
    const res = await request.get(`${env.adminUrl}/login`);
    const header = res.headers()['x-robots-tag'] ?? '';
    const html = await res.text();
    expect(header + html).toMatch(/noindex/i);
  });

  test('a pending testimonial is never public until approved AND published', async ({ request }) => {
    const token = await apiLogin(request);
    const pending = await request.get(`${env.apiUrl}/api/v1/admin/testimonials?approval=Pending&pageSize=1`, { headers: auth(token) });
    const items = (await pending.json()).data as { id: number; studentName: string }[];
    test.skip(items.length === 0, 'no pending testimonials left in this database');
    const publicList = await request.get(`${env.apiUrl}/api/v1/testimonials?_=${uniq()}`);
    expect(JSON.stringify((await publicList.json()).data)).not.toContain(items[0].studentName);
  });
});
