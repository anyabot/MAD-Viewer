import { test, expect } from '@playwright/test';
import { SAMPLE, readData } from './fixtures';

test.describe('/stages', () => {
  test('a mode card opens that mode and all modes returns', async ({ page }) => {
    await page.goto('/stages/');
    await page.locator('a[href*="mode=arena"]').first().click();
    await expect(page).toHaveURL(/mode=arena/);
    await page.getByRole('link', { name: 'All modes' }).click();
    await expect(page).toHaveURL(/\/stages\/$/);
    await expect(page.getByText(SAMPLE.mode).first()).toBeVisible();
  });

  test('story mode lists groups that lead to a stage', async ({ page }) => {
    await page.goto('/stages/?mode=story');
    await page.locator('a[href*="group="]').first().click();
    await expect(page).toHaveURL(/group=/);
    await page.locator('a[href*="/stage/?id="]').first().click();
    await expect(page).toHaveURL(/\/stage\/\?id=\d+/);
    await expect(page.getByRole('heading', { name: 'Drops' })).toBeVisible();
  });
});

test('every Nemesis season page plays its boss intro', async ({ page, request }) => {
  const stages: { group: string }[] = readData('stages.json').stages;
  const seasons = [...new Set(stages.map((s) => s.group).filter((g) => g.startsWith('nemesis:')))];
  expect(seasons).not.toEqual([]);
  for (const season of seasons) {
    await page.goto(`/stages/?group=${season}`);
    const video = page.locator('video.mad-intro-video');
    await expect(video, season).toBeVisible();
    const file = await request.head((await video.getAttribute('src'))!);
    expect(file.status(), season).toBe(200);
  }
});

test.describe('/stage', () => {
  test('shows missions, drops and waves', { tag: '@smoke' }, async ({ page }) => {
    await page.goto(`/stage/?id=${SAMPLE.stage.id}`);
    await expect(page.getByRole('heading', { name: SAMPLE.stage.title })).toBeVisible();
    for (const name of ['Mission', 'Drops', 'Field', 'Wave 1']) {
      await expect(page.getByRole('heading', { name, exact: true })).toBeVisible();
    }
  });

  test.describe('share', () => {
    test.use({ permissions: ['clipboard-read', 'clipboard-write'] });

    test('share link names the stage', async ({ page }) => {
      await page.goto(`/stage/?id=${SAMPLE.stage.id}`);
      await page.getByRole('button', { name: 'Share link' }).click();
      await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toContain(`id=${SAMPLE.stage.id}`);
    });
  });

  test('enemy stats toggle opens', async ({ page }) => {
    await page.goto(`/stage/?id=${SAMPLE.stage.id}`);
    await page.getByRole('button', { name: 'Stats', exact: true }).first().click();
    await expect(page.getByRole('button', { name: 'Hide stats' })).toBeVisible();
  });

  test('missing and unknown ids show an empty state', async ({ page }) => {
    await page.goto('/stage/');
    await expect(page.getByText('no stage selected')).toBeVisible();
    await page.goto('/stage/?id=999');
    await expect(page.getByText('no stage 999')).toBeVisible();
    await page.getByRole('link', { name: /All stages/ }).click();
    await expect(page).toHaveURL(/\/stages\/$/);
  });
});

test.describe('/event', () => {
  test('shows the event page and links its bonus units', { tag: '@smoke' }, async ({ page }) => {
    await page.goto(`/event/${SAMPLE.event.id}/`);
    await expect(page.getByText(SAMPLE.event.name).first()).toBeVisible();
    await expect(page.getByText('Bonus units')).toBeVisible();
    await page.locator('a[href^="/character/"]').first().click();
    await expect(page).toHaveURL(/\/character\/CH\d+\/$/);
  });

  test('shows an event minigame songs with their art', async ({ page }) => {
    const event = readData('events.json').events.find((e: { songs?: unknown[] }) => e.songs?.length);
    test.skip(!event, 'no event carries songs');
    await page.goto(`/event/${event.id}/`);
    await expect(page.getByText('Minigame songs')).toBeVisible();
    const song = page.getByRole('img', { name: event.songs[0].name.en });
    await expect(song).toBeVisible();
    await expect.poll(() => song.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
  });

  test('read story opens the event chapter', async ({ page }) => {
    await page.goto(`/event/${SAMPLE.event.id}/`);
    await page.getByRole('link', { name: /Read story/ }).click();
    await expect(page).toHaveURL(/\/story\/\?chapter=/);
  });
});

test('Ascent lists the permanent archive first and ended seasons under Past seasons', async ({ page }) => {
  const groups: any[] = Object.values(readData('stages.json').groups);
  const permanent = groups.find((g) => g.mode === 'ascent' && !g.from)!.name.en;
  await page.goto('/stages/?mode=ascent');
  const main = page.locator('main');
  await expect(main.getByText('Past seasons')).toBeVisible();
  const text = await main.innerText();
  const past = text.slice(text.indexOf('Past seasons'));
  expect(text.indexOf(permanent)).toBeGreaterThanOrEqual(0);
  expect(text.indexOf(permanent)).toBeLessThan(text.indexOf('Past seasons'));
  expect(past).toContain('Ended');
  expect(past).not.toContain(permanent);
});
