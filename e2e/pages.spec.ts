import { test, expect } from '@playwright/test';
import { CASES } from './cases';

for (const c of CASES) {
  test(`page ${c.path} renders`, { tag: '@smoke' }, async ({ page, baseURL }) => {
    const errors: string[] = [];
    const bad: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));
    page.on('response', (r) => {
      if (r.status() >= 400 && r.url().startsWith(baseURL!)) bad.push(`${r.status()} ${r.url()}`);
    });

    const response = await page.goto(c.path);
    expect(response?.status()).toBeLessThan(400);
    await expect(page).toHaveTitle(c.title);
    await expect(page.getByText(c.text).filter({ visible: true }).first()).toBeVisible();

    const overflow = await page.evaluate(() => {
      const el = document.documentElement;
      return Math.max(el.scrollWidth, document.body.scrollWidth) - el.clientWidth;
    });
    expect(overflow, 'page body scrolls horizontally').toBeLessThanOrEqual(1);
    expect(errors, errors.join('\n')).toHaveLength(0);
    expect(bad, bad.join('\n')).toHaveLength(0);
  });
}
