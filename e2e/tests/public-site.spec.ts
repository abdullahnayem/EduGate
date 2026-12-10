import { test, expect, Page } from '@playwright/test';
import { env } from '../playwright.config';
import { uniq } from './helpers';

const FORBIDDEN_COUNTRIES = /\b(Canada|USA|United States|Germany|France|Denmark|China|(?<!Northern )Ireland|New Zealand|Malaysia|Singapore)\b/i;

async function fillLeadForm(page: Page, email: string, country: string | null) {
  await page.getByLabel('Full name').fill('Rahim Uddin');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel(/Phone/i).first().fill('+8801712345678');
  if (country) await page.getByLabel('Where do you want to study?').selectOption({ label: country });
  await page.getByLabel('Level of study').selectOption('Undergraduate');
  await page.getByLabel(/I agree/i).check();
  // Real users take more than a couple of seconds to fill a form; the API treats instant submits as bots.
  await page.waitForTimeout(3500);
}

test.describe('Public website', () => {
  test('home page shows the hero and only the three destinations', async ({ page }) => {
    await page.goto(env.publicUrl);
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Your Global Education Journey Starts Here');
    for (const slug of ['study-in-uk', 'study-in-australia', 'study-in-japan']) {
      expect(await page.locator(`a[href="/${slug}"]`).count(), slug).toBeGreaterThan(0);
    }
    // Navigation, hero and footer must never name another destination. (Legacy blog excerpts and institution names such as
    // "Japan – China Language Academy" are authentic owner content and are reviewed separately.)
    const body = (await page.locator('header').first().innerText()) + (await page.locator('footer').first().innerText()) + (await page.locator('main section').first().innerText());
    const hit = body.match(FORBIDDEN_COUNTRIES);
    expect(hit ? body.slice(Math.max(0, hit.index! - 80), hit.index! + 40) : null).toBeNull();
  });

  for (const slug of ['study-in-uk', 'study-in-australia', 'study-in-japan']) {
    test(`/${slug} renders, cites official sources and never promises outcomes`, async ({ page }) => {
      const res = await page.goto(`${env.publicUrl}/${slug}`);
      expect(res?.status()).toBe(200);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      const text = await page.locator('main').innerText();
      expect(text).not.toMatch(FORBIDDEN_COUNTRIES);
      expect(text).not.toMatch(/guaranteed (visa|admission)|100% (visa|success)/i);
      await expect(page.locator('script[type="application/ld+json"]').first()).toBeAttached();
    });
  }

  test('no unsupported country appears in universities filters', async ({ page }) => {
    await page.goto(`${env.publicUrl}/universities`);
    const options = await page.locator('select option, [role="option"]').allInnerTexts();
    expect(options.join(' ')).not.toMatch(FORBIDDEN_COUNTRIES);
  });

  test('legacy URL for a removed destination redirects instead of 404', async ({ request }) => {
    const res = await request.get(`${env.publicUrl}/country/china`, { maxRedirects: 0 });
    expect([301, 302, 307, 308]).toContain(res.status());
    expect(res.headers()['location']).toContain('/universities');
  });

  test('unknown page shows the custom 404', async ({ page }) => {
    const res = await page.goto(`${env.publicUrl}/definitely-not-a-page-${uniq()}`);
    expect(res?.status()).toBe(404);
  });

  test('sitemap and robots are served', async ({ request }) => {
    const sm = await request.get(`${env.publicUrl}/sitemap.xml`);
    expect(sm.status()).toBe(200);
    const xml = await sm.text();
    expect(xml).toContain('/study-in-uk');
    expect(xml).not.toMatch(/denmark|admin/i);
    expect((await request.get(`${env.publicUrl}/robots.txt`)).status()).toBe(200);
  });

  test('enquiry form validates on the client and shows field errors', async ({ page }) => {
    await page.goto(`${env.publicUrl}/study-in-japan`);
    await page.getByRole('button', { name: /send enquiry/i }).first().click();
    await expect(page.getByText(/required|enter|select|accept/i).first()).toBeVisible();
  });

  test('honeypot field is off-screen, aria-hidden and not focusable', async ({ page }) => {
    await page.goto(`${env.publicUrl}/contact`);
    const hp = page.locator('input[name="website"]');
    await expect(hp).toHaveCount(1);
    await expect(hp).toHaveAttribute('tabindex', '-1');
    await expect(page.locator('div[aria-hidden="true"]:has(input[name="website"])')).toHaveCount(1);
    const box = await hp.boundingBox();
    expect(box === null || box.x < 0 || box.width <= 1).toBeTruthy();
  });

  test('student submits an enquiry from the Japan page and gets an honest receipt', async ({ page }) => {
    await page.goto(`${env.publicUrl}/study-in-japan`);
    await fillLeadForm(page, `${uniq('student')}@example.com`, null);
    await page.getByRole('button', { name: /send enquiry/i }).first().click();
    await expect(page.getByText(/EG-ENQ-\d{8}-[A-Z0-9]{6}/)).toBeVisible();
    const body = await page.locator('main').innerText();
    expect(body).not.toMatch(/email (has been )?sent|confirmation email/i);
  });

  test('contact form submits and shows a reference', async ({ page }) => {
    await page.goto(`${env.publicUrl}/contact`);
    await page.getByLabel('Full name').fill('Nadia Akter');
    await page.getByLabel('Email').fill(`${uniq('contact')}@example.com`);
    await page.getByLabel('Message').fill('Do you help with Japanese language school admissions?');
    await page.getByLabel(/I agree/i).check();
    await page.waitForTimeout(3500);
    await page.getByRole('button', { name: /send message/i }).click();
    await expect(page.getByText(/EG-MSG-/)).toBeVisible();
  });

  test('no horizontal scroll on key pages', async ({ page }) => {
    for (const path of ['/', '/study-in-uk', '/universities', '/blogs', '/contact', '/book-consultation']) {
      await page.goto(`${env.publicUrl}${path}`);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow, path).toBeLessThanOrEqual(1);
    }
  });
});
