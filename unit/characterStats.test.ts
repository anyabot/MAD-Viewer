import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { dropPlaceholderTiers, type CharacterData } from '@/lib/data';
import {
  activeInfusion, colorRuns, computeStats, detailSummary, gateSummary, infusionNodes, infusionReach, opAmounts,
  rosterNote, roundStat, skillsAtGrade, statText,
} from '@/lib/characters';

// A frozen copy of some kits, so these values stay put when the game rebalances.
const data = JSON.parse(readFileSync(path.resolve('unit/fixtures/kits.json'), 'utf8')).data as CharacterData;
const unit = (code: string) => data.characters[code];
const opsOf = (code: string, grade: number) => skillsAtGrade(unit(code), data, grade)
  .flatMap((s) => (data.skills[String(s.id)].behaviour?.hits ?? []).flatMap((h) => h.ops));

describe('stat calculator', () => {
  it.each([
    { stat: 'PHYSICS_ATTACK', want: 328.25 },
    { stat: 'MAX_LIFE', want: 6927.43 },
    { stat: 'PHYSICS_CRITICAL_CHANCE', want: 183 },
    { stat: 'PHYSICS_CRITICAL_DAMAGE', want: 1.52 },
    { stat: 'CRITICAL_CHANCE_RESIST', want: 80 },
  ])('CH0002 2★ Lv30 T1 Lv1 gear $stat matches the value read in game', ({ stat, want }) => {
    const equipment = unit('CH0002').equipmentSlots!.map((type) => ({ type, tier: 1, level: 1 }));
    const rows = computeStats(unit('CH0002'), data, { level: 30, star: 2, love: 1, equipment });
    expect(rows.find((r) => r.stat === stat)!.total).toBe(want);
  });

  it('drops a gear tier only when it repeats the tier below on every slot', () => {
    const tier = (n: number, value: number) => ({ tier: n, maxLevel: 10, options: [{ value }] });
    const left = (a: number, b: number) => Object.values(dropPlaceholderTiers({ equipment: {
      1: { tiers: [tier(1, 1), tier(2, a)] }, 2: { tiers: [tier(1, 1), tier(2, b)] },
    } } as any).equipment).map((slot) => slot.tiers!.length);
    expect(left(1, 1)).toEqual([1, 1]);
    expect(left(2, 1)).toEqual([2, 2]);
  });

  it('a deep infusion node waits for its star and adds a rounded fraction of the base', () => {
    const lucia = unit('CH0001');
    expect(infusionReach(lucia, 'deep', 4)).toBe(0);
    expect(infusionReach(lucia, 'deep', 5)).toBe(infusionNodes(lucia, 'deep').length);
    expect(activeInfusion(lucia, { deep: 3 }, 4)).toHaveLength(0);
    const at = (infusion?: { deep: number }) => computeStats(lucia, data, { level: 60, star: 5, love: 1, equipment: [], infusion });
    const bonuses = infusionNodes(lucia, 'deep')[0].bonuses.filter((b) => !b.special && b.calc === 'MULTIPLICATION');
    expect(bonuses.length).toBeGreaterThan(0);
    for (const bonus of bonuses) {
      const before = at().find((r) => r.stat === bonus.stat)!;
      const after = at({ deep: 1 }).find((r) => r.stat === bonus.stat)!;
      expect(after.infusion).toBe(roundStat(data.statTypes[bonus.stat!].display, before.base * bonus.value));
      expect(after.total).toBe(before.total + after.infusion);
    }
  });

  it('prints flat and percent stats', () => {
    expect(statText(1, 438)).toBe('438');
    expect(statText(2, 1.5)).toBe('150%');
  });
});

describe('skill text helpers', () => {
  it('a coefficient grows with the level', () => {
    const op = { op: 'ADD_DAMAGE', kind: 'onetime', scale: 'PHYSICAL_ATTACK_RATE', value: { base: [1], up: [0.1], extra: [0] } } as any;
    expect(opAmounts(op, 1, 0)[0]).toBe('100%');
    expect(opAmounts(op, 3, 0)[0]).toBe('120%');
  });

  it('a faction gate names the faction', () => {
    const op = opsOf('CH0022', 5).find((o) => o.gate?.condition === 'CONDITION_CHECK_CHARACTER_FACTION')!;
    expect(gateSummary(op.gate!, data)).toBe('only Midwen Corporation');
  });

  it('a removed state is named in the chosen language', () => {
    const op = opsOf('CH0001', 3).find((o) => o.op === 'CLEAR_DURATION_DEFINE_ID')!;
    expect(detailSummary(op.detail!, 'ko')).toEqual(['<color=#0C9F14>지속 회복</color>']);
    expect(detailSummary(op.detail!, 'en')).toEqual(['<color=#0C9F14>Continuous Recovery</color>']);
  });

  it('splits colour tags into runs', () => {
    expect(colorRuns('a<color=#0094FF>b</color>c')).toEqual([{ text: 'a' }, { text: 'b', color: '#0094FF' }, { text: 'c' }]);
    expect(colorRuns('plain')).toEqual([{ text: 'plain' }]);
  });

  it('notes who is not a released playable unit', () => {
    const entry = (fields: object) => ({ code: 'X', name: 'X', ...fields }) as any;
    expect(rosterNote(entry({ characterType: 1 }))).toBeNull();
    expect(rosterNote(entry({ characterType: 2 }))!.label).toBe('NPC');
    expect(rosterNote(entry({ unreleased: true }))!.label).toBe('UNRELEASED');
    expect(rosterNote(entry({ storyOnly: true }))!.label).toBe('STORY');
    expect(rosterNote(null)).toBeNull();
  });
});
