import { describe, it, expect } from 'vitest';
import type { CharacterData } from '@/lib/data';
import { furthestOf, walkIn } from '@/lib/walkIn';

const unit = (id: number, positionType: number, approach: number) => ({ id, positionType, approach, hitRadius: 0.5 });
const data = {
  characters: {
    front: unit(1, 1, 1.8), longFront: unit(2, 1, 3.51), yomi: unit(3, 3, 9.09), middle: unit(4, 2, 6), ines: unit(15, 3, 9), kouchou: unit(75, 3, 10.03),
  },
} as unknown as CharacterData;
const furthest = (left: string[], right: string[], side: 1 | -1) => {
  const walk = walkIn(left, right, data);
  const far = furthestOf(walk, side)!;
  return { code: walk.units[far.index].code, margin: far.margin };
};

describe('walk-in', () => {
  it('the mirrored pair loses a different unit on each side', () => {
    const team = ['front', 'ines', 'yomi'];
    const right = furthest(team, team, -1);
    expect(right.code).toBe('ines');
    expect(right.margin).toBeCloseTo(0.055, 6);
    const left = furthest(team, team, 1);
    expect(left.code).toBe('yomi');
    expect(left.margin).toBeCloseTo(0.145, 6);
  });

  it('a longer range outweighs the start slot', () => {
    const far = furthest(['front', 'ines', 'yomi'], ['front', 'yomi', 'kouchou'], -1);
    expect(far.code).toBe('kouchou');
    expect(far.margin).toBeCloseTo(0.37, 6);
  });

  it('only range counts against a front that has already stopped', () => {
    const far = furthest(['longFront', 'ines'], ['front', 'ines', 'yomi'], -1);
    expect(far.code).toBe('yomi');
    expect(far.margin).toBeCloseTo(0.09, 6);
  });

  it('every unit ends with an enemy in range, for every mix of lines', () => {
    const pool = ['front', 'middle', 'yomi', 'ines', 'kouchou'];
    const teams = Array.from({ length: 2 ** pool.length - 1 }, (_, k) => pool.filter((_c, i) => (k + 1) & (1 << i)));
    for (const left of teams) {
      for (const right of teams) {
        const { units, moments } = walkIn(left, right, data);
        expect(moments.flatMap((m) => m.stopped).sort((a, b) => a - b)).toEqual(units.map((_, i) => i));
        for (const u of units) {
          const room = Math.min(...units.filter((o) => o.side !== u.side).map((o) => Math.abs(o.x - u.x) - o.r)) - u.approach;
          expect(room).toBeLessThanOrEqual(1e-6);
        }
      }
    }
  });

  it('an empty side has no walk', () => {
    expect(walkIn([], ['front'], data).moments).toEqual([]);
  });
});
