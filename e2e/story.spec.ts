import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { SAMPLE } from './fixtures';

test.describe('/story', () => {
  test('a chapter opens with its scenes and speaker links', { tag: '@smoke' }, async ({ page }) => {
    await page.goto('/story/');
    await page.getByRole('link', { name: new RegExp(SAMPLE.chapter) }).click();
    await expect(page).toHaveURL(/chapter=/);
    await expect(page).toHaveTitle(new RegExp(SAMPLE.chapter));
    await expect(page.getByRole('button', { name: 'Play', exact: true }).first()).toBeVisible();
    await page.locator('a[href^="/character/"]').first().click();
    await expect(page).toHaveURL(/\/character\/CH\d+\/$/);
  });

  test('Activity Log lists the side stories and opens one', async ({ page }) => {
    const index = JSON.parse(readFileSync('public/data/story/index.json', 'utf8'));
    const chapters: { kind: string; name: { en: string }; scenes: { name: { en: string } }[] }[] =
      Object.values(index.chapters);
    const side = chapters.find((c) => c.kind === 'side')!;
    await page.goto('/story/');
    await expect(page.getByText(index.labels.side.en, { exact: true })).toBeVisible();
    await page.getByRole('link', { name: side.name.en }).click();
    await expect(page).toHaveURL(/chapter=/);
    await expect(page.getByText(side.scenes[0].name.en).first()).toBeVisible();
    await expect(page.getByRole('button', { name: 'Play', exact: true }).first()).toBeVisible();
  });

  test('theatre fills the screen and exits back to the page', async ({ page }) => {
    await page.goto('/story/');
    await page.getByRole('link', { name: new RegExp(SAMPLE.chapter) }).click();
    await page.getByRole('button', { name: 'Play', exact: true }).first().click();
    await page.getByRole('button', { name: 'Theatre', exact: true }).click();
    const exit = page.getByRole('button', { name: 'Exit theatre', exact: true });
    await expect(exit).toBeVisible();
    const box = (await page.locator('div[style*="aspect-ratio"]').first().boundingBox())!;
    const view = page.viewportSize()!;
    expect(Math.max(box.width / view.width, box.height / view.height)).toBeCloseTo(1, 1);
    await exit.click();
    await expect(exit).toBeHidden();
  });

  test('the store switch reloads the art of a scene already playing', async ({ page }) => {
    const read = (file: string) => JSON.parse(readFileSync(`public/data/${file}`, 'utf8'));
    const diverged = new Set(read('skin_list.json').skins.filter((s: any) => s.stores.length > 1).map((s: any) => s.key));
    const actors: Record<string, string> = read('story_scripts/index.json').actors;
    const opensWith = (path: string) => {
      const first = read(`story_scripts/${path}.json`).commands.find((c: any) => c.class === 'ModifyCharacter' && c.fields?.IdAndAppearance);
      const rig = actors[String(first?.fields.IdAndAppearance).split('.')[0]];
      return diverged.has(rig) ? rig : null;
    };
    const chapters: { id: number; kind: string; scenes: { id: number; script?: string; parts?: unknown[] }[] }[] =
      Object.values(read('story/index.json').chapters);
    const found = chapters.filter((c) => c.kind === 'main').flatMap((c) => c.scenes
      .filter((s) => s.script && !s.parts && opensWith(s.script)).map((s) => ({ chapter: c.id, scene: s.id, rig: opensWith(s.script!) })))[0];
    test.skip(!found, 'no main scene opens on art that differs by store');
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    const loaded = new Set<string>();
    page.on('response', (r) => { if (r.ok() && r.url().endsWith('.skel')) loaded.add(r.url()); });
    const has = (store: string) => [...loaded].some((url) => url.includes(`${found.rig}__${store}`));
    await page.goto(`/story/?chapter=${found.chapter}&scene=${found.scene}`);
    await page.getByRole('button', { name: 'Play', exact: true }).first().click();
    const stage = page.locator('div[style*="aspect-ratio"]').first();
    await expect(async () => {
      await stage.click({ position: { x: 40, y: 40 } });
      expect(has('onestore')).toBe(true);
    }).toPass({ timeout: 40_000, intervals: [1000] });
    expect(has('google')).toBe(false);
    await page.getByRole('group', { name: 'Store build' }).getByText('GP', { exact: true }).click();
    await expect.poll(() => has('google')).toBe(true);
    expect(errors).toHaveLength(0);
  });

  test('unknown chapter does not crash', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto('/story/?chapter=999999');
    await page.waitForLoadState('networkidle');
    expect(errors).toHaveLength(0);
  });
});
