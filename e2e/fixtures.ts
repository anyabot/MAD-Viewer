import { expect, Page } from '@playwright/test';
import { readFileSync } from 'node:fs';

export const readData = (file: string) => JSON.parse(readFileSync(`public/data/${file}`, 'utf8'));

// Samples are picked from the published data, so a game update never invalidates them.
const roster = readData('characters.json');
const unit: any = Object.values(roster.characters).find((c: any) =>
  c.characterType === 1 && !c.unreleased && c.nameEn && c.datePlaces && c.defaultStar < roster.statCaps.star);
const element = (id: string): string => roster.types.attribute[id].en;
const stages = readData('stages.json');
const stage = stages.stages.find((s: any) => s.mode === 'story');
const chapters: any[] = Object.values(readData('story/index.json').chapters);
const event = readData('events.json').events.find((e: any) =>
  Date.parse(e.start) <= Date.now() && e.bonus?.length && chapters.some((c) => c.kind === 'event' && c.event === e.id));
const [itemRef, item]: [string, any] = Object.entries<any>(readData('items.json').items).find(([, i]) => i.name.en)!;

export const SAMPLE = {
  character: {
    code: unit.code as string, name: unit.nameEn as string, ko: unit.name as string,
    element: element(String(unit.attributeType)),
    otherElement: element(Object.keys(roster.types.attribute).find((id) => id !== '0' && id !== String(unit.attributeType))!),
  },
  artist: Object.values<any>(roster.characters).find((c) => c.characterType === 1 && c.artistEn).artistEn as string,
  stage: {
    id: stage.id as number,
    title: stage.nameTemplate.en.replace('{0}', stages.zones[stage.zoneId].order).replace('{1}', stage.order) as string,
  },
  event: { id: event.id as number, name: event.name.en as string },
  chapter: chapters.find((c) => c.kind === 'main').name.en as string,
  chapterId: chapters.find((c) => c.kind === 'main').id as number,
  item: { ref: itemRef, name: item.name.en as string },
  mission: Object.values<any>(readData('rewards.json').missions)[0].name.en as string,
  mode: stages.modes.find((m: any) => m.tile && m.key !== 'story').label.en as string,
  skin: readData('skin_list.json').skins.find((s: any) => s.character === unit.code && s.kind === 'standing').key as string,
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
