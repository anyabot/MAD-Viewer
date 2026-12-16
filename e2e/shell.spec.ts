import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { SAMPLE, openSettings, openSettled, stored } from './fixtures';

async function pickLanguage(page: Page, name: string) {
  const settings = await openSettings(page);
  await settings.getByRole('button', { name: /^(Language|언어|言語|语言):/ }).click();
  await page.getByRole('menuitem', { name, exact: true }).click();
}

test.describe('language', () => {
  test('switching to Korean relabels the site and persists', { tag: '@smoke' }, async ({ page }) => {
    await openSettled(page, '/characters/');
    await pickLanguage(page, '한국어');
    await expect(page).toHaveURL(/\/ko\/characters\/$/);
    await expect(page.locator('html')).toHaveAttribute('lang', 'ko');
    await expect(page.getByRole('link', { name: '캐릭터', exact: true }).first()).toBeVisible();
    expect(await stored(page, 'mad.lang')).toContain('ko');
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('lang', 'ko');
    await pickLanguage(page, 'English');
    await expect(page).toHaveURL(/\/characters\/$/);
    await expect(page).not.toHaveURL(/\/ko\//);
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  });

  test('a saved choice moves an unprefixed URL to its language', async ({ page }) => {
    await openSettled(page, '/characters/');
    await pickLanguage(page, '日本語');
    await expect(page).toHaveURL(/\/ja\/characters\/$/);
    await page.goto('/farm/');
    await expect(page).toHaveURL(/\/ja\/farm\/$/);
    await expect(page.locator('a[href="/ja/stages/"]').first()).toBeAttached();
  });

  test('switching to Japanese relabels the site and persists', async ({ page }) => {
    await openSettled(page, '/characters/');
    await pickLanguage(page, '日本語');
    await expect(page).toHaveURL(/\/ja\/characters\/$/);
    await expect(page.locator('html')).toHaveAttribute('lang', 'ja');
    await expect(page.getByRole('link', { name: 'キャラクター', exact: true }).first()).toBeVisible();
    expect(await stored(page, 'mad.lang')).toContain('ja');
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('lang', 'ja');
  });

  test('switching to Simplified Chinese relabels the site and persists', async ({ page }) => {
    await openSettled(page, '/characters/');
    await pickLanguage(page, '简体中文');
    await expect(page).toHaveURL(/\/zh\/characters\/$/);
    await expect(page.locator('html')).toHaveAttribute('lang', 'zh-Hans');
    await expect(page.getByRole('link', { name: '角色', exact: true }).first()).toBeVisible();
    expect(await stored(page, 'mad.lang')).toContain('zh');
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('lang', 'zh-Hans');
  });

  test('game text language is separate from the site language', async ({ page }) => {
    await openSettled(page, `/character/${SAMPLE.character.code}/`);
    await expect(page.getByRole('heading', { name: SAMPLE.character.name, level: 1 })).toBeVisible();
    const settings = await openSettings(page);
    await settings.getByRole('button', { name: /^Game text:/ }).click();
    await page.getByRole('menuitem', { name: '한국어', exact: true }).click();
    await expect(page.getByRole('heading', { name: SAMPLE.character.ko, level: 1 })).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  });
});

test.describe('spoiler confirmation', () => {
  test('opens focused on cancel and cancelling changes nothing', async ({ page }) => {
    await openSettled(page, '/');
    const settings = await openSettings(page);
    await settings.getByRole('button', { name: 'Shown', exact: true }).click();
    const confirm = settings.getByRole('alertdialog');
    await expect(confirm.getByRole('button', { name: 'Cancel' })).toBeFocused();
    await confirm.getByRole('button', { name: 'Cancel' }).click();
    await expect(confirm).toBeHidden();
    await expect(settings.getByRole('button', { name: 'Hidden', exact: true })).toHaveAttribute('aria-pressed', 'true');
  });
});

test('the character art choice is saved and the viewer follows it', async ({ page }) => {
  const skin = JSON.parse(readFileSync('public/data/skin_list.json', 'utf8')).skins.find((s: any) => s.stores.length > 1 && s.kind === 'standing');
  const loaded: string[] = [];
  page.on('request', (r) => loaded.push(r.url()));
  const has = (store: string) => loaded.some((url) => url.includes(`${skin.key}__${store}`));
  await openSettled(page, '/');
  const settings = await openSettings(page);
  await expect(settings.getByRole('button', { name: 'Uncensored', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await settings.getByRole('button', { name: 'Censored', exact: true }).click();
  expect(await stored(page, 'mad.art')).toContain('google');
  await page.goto(`/viewer/?skin=${skin.key}`);
  await expect.poll(() => has('google')).toBe(true);
  expect(has('onestore')).toBe(false);
  await page.goto(`/viewer/?skin=${skin.key}&store=onestore`);
  await expect.poll(() => has('onestore')).toBe(true);
  expect(await stored(page, 'mad.art')).toContain('google');
});

test.describe('home', () => {
  test('section cards link to their pages', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByText('Now running')).toBeVisible();
    await page.locator('a[href="/characters/"]').last().click();
    await expect(page).toHaveURL(/\/characters\/$/);
  });

  test('server and local time switch', async ({ page }) => {
    await openSettled(page, '/');
    await page.getByRole('button', { name: 'Local time' }).click();
    await expect(page.getByText(/KST/)).toHaveCount(0);
    await page.getByRole('button', { name: 'Server time' }).click();
    await expect(page.getByText(/KST/).first()).toBeVisible();
  });
});
