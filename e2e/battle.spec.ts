import { test, expect } from '@playwright/test';

test.describe('/battle', () => {
  test('simulates a picked team on a Conquest stage', { tag: '@smoke' }, async ({ page }) => {
    await page.goto('/battle/');
    await expect(page.getByText('PvE only')).toBeVisible();
    await page.getByRole('button', { name: /Add a partner/ }).click();
    const dialog = page.getByRole('dialog');
    await dialog.locator('button[aria-disabled="false"]').first().click();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('button', { name: /Add a partner \(1 \/ 5\)/ })).toBeVisible();
    await page.getByRole('button', { name: 'Simulate', exact: true }).click();
    await expect(page.getByText('My team, simulated')).toBeVisible({ timeout: 60_000 });
  });

  test('timed bursts show the rules of the team and survive a reload', async ({ page }) => {
    await page.goto('/battle/');
    await page.getByRole('button', { name: /Add a partner/ }).click();
    await page.getByRole('dialog').locator('button[aria-disabled="false"]').first().click();
    await page.keyboard.press('Escape');
    await page.getByRole('combobox', { name: 'Bursts' }).selectOption('timed');
    await expect(page.getByText(/timed burst|bursts (once|during|when)/)).toBeVisible();
    await page.reload();
    await expect(page.getByRole('combobox', { name: 'Bursts' })).toHaveValue('timed');
  });

  test('an event stage lists its bonus units and keeps the bonus preference', async ({ page }) => {
    await page.goto('/battle/?mode=event');
    await expect(page.getByText('Bonus units', { exact: true })).toBeVisible();
    const prefer = page.getByRole('checkbox', { name: 'Prefer bonus units' });
    await prefer.check({ force: true });
    await page.reload();
    await expect(page.getByRole('checkbox', { name: 'Prefer bonus units' })).toBeChecked();
  });

  test('each mode is addressable', async ({ page }) => {
    for (const [tab, mode] of [['Archive', 'archive'], ['Event', 'event'], ['Infinity Archive', 'infinity']]) {
      await page.goto('/battle/');
      await page.getByRole('tab', { name: tab, exact: true }).click();
      await expect(page).toHaveURL(new RegExp(`mode=${mode}`));
      await page.reload();
      await expect(page.getByRole('tab', { name: tab, exact: true })).toHaveAttribute('aria-selected', 'true');
    }
  });
});
