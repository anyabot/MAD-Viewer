import { describe, expect, it } from 'vitest';
import { findTeams } from '@/lib/battle/finder';
import { higher } from '@/lib/battle/builds';
import { archScore, blindPacks, bonusOf, combineWaves, dropsOf, earlyOf, type ArchBattle } from '@/lib/battle/run';
import type { UnitPlan } from '@/lib/battle/engine';
import type { QuestCell } from '@/lib/battle/worker';

const plan = (over: Partial<UnitPlan>): UnitPlan => ({
  code: 'A', star: 3, level: 50, skill1: 5, skill2: 5, burst: 2, surface: 0, deep: 0, love: 1, gear: { 1: { tier: 4, level: 30 }, 2: { tier: 5, level: 1 } }, ...over,
});

describe('battle finder', () => {
  it('tries every team of a small pool and ranks the best first', async () => {
    const pool = ['A', 'B', 'C', 'D', 'E', 'F', 'G'];
    const value: Record<string, number> = { A: 0.3, B: 0.05, C: 0.2, D: 0.01, E: 0.25, F: 0.1, G: 0.15 };
    const score = async (teams: string[][]) => teams.map((t): [number, number, number[]] => {
      const x = Math.min(1, t.reduce((n, c) => n + value[c], 0));
      return [x, x, [x]];
    });
    const found = await findTeams({ plain: pool, extra: [], must: [] }, 1, score, () => true, () => {});
    expect([...found[0].team].sort()).toEqual(['A', 'C', 'E', 'F', 'G']);
  });

  it('keeps the required units in every team', async () => {
    const seen: string[][] = [];
    const score = async (teams: string[][]) => { seen.push(...teams); return teams.map((): [number, number, number[]] => [0, 0, [0]]); };
    await findTeams({ plain: ['A', 'B', 'C', 'D', 'E', 'F'], extra: [], must: ['D'] }, 1, score, () => true, () => {});
    expect(seen.length).toBeGreaterThan(0);
    expect(seen.every((t) => t.includes('D'))).toBe(true);
  });

  it('stops when the search is cancelled', async () => {
    let calls = 0;
    const score = async (teams: string[][]) => { calls += 1; return teams.map((): [number, number, number[]] => [0, 0, [0]]); };
    await findTeams({ plain: ['A', 'B', 'C', 'D', 'E', 'F'], extra: [], must: [] }, 1, score, () => false, () => {});
    expect(calls).toBeLessThanOrEqual(1);
  });
});

describe('event drop bonus', () => {
  const bonus = { rates: { A: 50, B: 25, C: 25, D: 25 }, max: 100 };
  const cell = (clear: number) => ({ goals: [clear, 0, 0] }) as unknown as QuestCell;
  it('adds the rates of the team and caps the total', () => {
    expect(bonusOf(bonus, ['A', 'E'])).toBe(50);
    expect(bonusOf(bonus, ['A', 'B', 'C', 'D'])).toBe(100);
    expect(bonusOf(bonus, ['B+star', 'E'])).toBe(25);
  });
  it('weighs the clear rate by the bonus', () => {
    expect(dropsOf(bonus, ['A', 'B', 'C', 'D'], cell(1))).toBe(1);
    expect(dropsOf(bonus, ['E'], cell(1))).toBe(0.5);
    expect(dropsOf(bonus, ['A', 'B', 'C'], cell(0.8))).toBeGreaterThan(dropsOf(bonus, ['E'], cell(1)));
  });
});

describe('battle helpers', () => {
  it('a blind draw is the same for the same seed and never repeats a pack', () => {
    const picks = [['1', '2', '3'], ['1', '2', '3'], ['4']];
    expect(blindPacks(picks, 9, 3)).toEqual(blindPacks(picks, 9, 3));
    const got = blindPacks(picks, 9, 3);
    expect(new Set(got).size).toBe(got.length);
    expect(blindPacks(picks, 9, 1)).toHaveLength(1);
  });

  it('the higher build keeps the better of each field and each gear slot', () => {
    const out = higher(plan({}), plan({ star: 5, level: 40, gear: { 1: { tier: 5, level: 1 }, 2: { tier: 5, level: 10 } } }));
    expect(out.star).toBe(5);
    expect(out.level).toBe(50);
    expect(out.gear).toEqual({ 1: { tier: 5, level: 1 }, 2: { tier: 5, level: 10 } });
  });

  it('the early game runs to the first boss, and only the final battle counts plain wins', () => {
    const b = (n: number, boss: boolean, last = false): ArchBattle => ({ n, picks: 0, stages: [n], boss, last });
    expect(earlyOf([b(1, false), b(2, false), b(3, true), b(4, false)]).map((x) => x.n)).toEqual([1, 2, 3]);
    const out = { wins: 8, clean: 2, seconds: 0 };
    expect(archScore(b(1, false), out, 10)).toBe(0.2);
    expect(archScore(b(9, true, true), out, 10)).toBe(0.8);
  });

  it('wave totals add up over the parts', () => {
    const part = (n: number): QuestCell => ({
      deathless: [n], cleared: [n], runs: n, full: 0, goals: [], edge: 0, seconds: 0, reached: 0, units: [],
      breakdown: [{ losses: { 'A|X': n }, controls: { 'A|S|X': [n, 1] } }],
    });
    expect(combineWaves([part(2), part(3)])).toEqual([{ losses: { 'A|X': 5 }, controls: { 'A|S|X': [5, 2] } }]);
  });
});
