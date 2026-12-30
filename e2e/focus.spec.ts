import { test, expect, Page } from '@playwright/test';
import { CASES } from './cases';
import { openSettled } from './fixtures';

const cutRings = (page: Page) => page.evaluate(() => {
  const controls = [...document.querySelectorAll<HTMLElement>('a[href], button, input, select, textarea, summary, [tabindex]')]
    .filter((e) => e.tabIndex >= 0 && e.getClientRects().length && !e.matches(':disabled') && getComputedStyle(e).opacity !== '0');
  const cut = new Set<string>();
  let rings = 0;
  for (const el of controls) {
    if (!el.isConnected) continue;
    el.focus();
    const style = getComputedStyle(el);
    const outline = style.outlineStyle === 'none' ? 0 : parseFloat(style.outlineWidth) + parseFloat(style.outlineOffset);
    if (document.activeElement !== el || outline <= 0) continue;
    rings += 1;
    const box = el.getBoundingClientRect();
    let position = style.position;
    for (let a = el.parentElement; a && a !== document.body; a = a.parentElement) {
      const s = getComputedStyle(a);
      if (position === 'fixed' || (position === 'absolute' && s.position === 'static')) continue;
      position = s.position;
      if (s.overflowX === 'visible') continue;
      const clip = a.getBoundingClientRect();
      // `overflow: clip` paints this far outside its box.
      const room = 0.6 + (s.overflowX === 'clip' ? parseFloat(s.getPropertyValue('overflow-clip-margin').replace(/[^\d.]/g, '')) || 0 : 0);
      const sides = [
        // A sideways scroller may leave a control half shown, so only its ends count.
        a.scrollLeft < 1 && clip.left - (box.left - outline) > room && 'left',
        a.scrollLeft + a.clientWidth > a.scrollWidth - 1 && box.right + outline - clip.right > room && 'right',
        clip.top - (box.top - outline) > room && 'top',
        box.bottom + outline - clip.bottom > room && 'bottom',
      ].filter(Boolean);
      if (sides.length) cut.add(`"${(el.getAttribute('aria-label') || el.textContent || el.tagName).trim().slice(0, 40)}" ${sides.join('+')} by .${a.className}`);
    }
  }
  return { rings, cut: [...cut] };
});

for (const { path } of CASES) {
  test(`focus rings on ${path} are not cut off`, async ({ page }) => {
    await openSettled(page, path);
    // A key press first, or a scripted focus draws no ring.
    await page.keyboard.press('Tab');
    const dialog = page.getByRole('dialog').filter({ visible: true });
    if (await dialog.count()) {
      expect((await cutRings(page)).cut, 'dialog').toEqual([]);
      await page.keyboard.press('Escape');
      await expect(dialog).toHaveCount(0);
    }
    const first = await cutRings(page);
    expect(first.rings).toBeGreaterThan(0);
    expect(first.cut).toEqual([]);
    const tabs = page.locator('main [role=tab]');
    for (let i = 1; i < await tabs.count(); i += 1) {
      await tabs.nth(i).click();
      await page.waitForLoadState('networkidle');
      await page.keyboard.press('Shift');
      expect((await cutRings(page)).cut, `tab ${i + 1}`).toEqual([]);
    }
  });
}
