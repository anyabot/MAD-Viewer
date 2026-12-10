import { expect, Page } from '@playwright/test';

export const SAMPLE = {
  character: { code: 'CH0001', name: 'Lucia', ko: '루시아' },
  stage: { id: 1001101, title: 'NORMAL 1 - 1' },
  event: { id: 1010, name: 'Trick or Trouble' },
  chapter: 'Conquering the Panoticon',
  skin: 'st_ch0001',
};

// Stored state and the spoiler filter apply after hydration, so earlier clicks and counts are stale.
export const openSettled = async (page: Page, path: string) => {
  await page.goto(path);
  await page.waitForLoadState('networkidle');
};

export const count = async (page: Page) => {
  const text = await page.getByText(/^\d[\d,]* of \d[\d,]*$/).first().innerText();
  const [shown, total] = text.replace(/,/g, '').split(' of ').map(Number);
  return { shown, total };
};

export const stored = (page: Page, key: string) => page.evaluate((k) => localStorage.getItem(k), key);

// The site's own menu: the phone drawer when the bar collapses, else the sidebar.
export const openMenuIfCollapsed = async (page: Page) => {
  const menu = page.getByRole('button', { name: 'Menu', exact: true });
  if (await menu.isVisible()) {
    await menu.click();
    return page.getByRole('dialog', { name: 'Menu' });
  }
  return page.getByRole('navigation', { name: 'Sections' });
};

const SETTINGS = /^(Settings|설정|設定|设置)$/;

// The bar's gear, or the drawer's on phones; a panel already open is reused.
export const openSettings = async (page: Page) => {
  const dialog = page.getByRole('dialog', { name: SETTINGS });
  if (await dialog.isVisible()) return dialog;
  const gear = page.getByRole('button', { name: SETTINGS });
  if (!await gear.first().isVisible()) await openMenuIfCollapsed(page);
  await gear.first().click();
  await expect(dialog).toBeVisible();
  return dialog;
};

export const showSpoilers = async (page: Page) => {
  const settings = await openSettings(page);
  await settings.getByRole('button', { name: 'Shown', exact: true }).click();
  await settings.getByRole('alertdialog').getByRole('button', { name: 'Show spoilers' }).click();
  await expect(settings.getByRole('button', { name: 'Shown', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('Escape');
  await expect(settings).toBeHidden();
};

export const withheldCode = async (page: Page) => {
  const data = await (await page.request.get('/data/characters.json')).json();
  return Object.keys(data.characters).find((c) => data.characters[c].unreleased);
};
