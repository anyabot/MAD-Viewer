import { it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import type { CharacterData, SkillTiming } from '@/lib/data';
import { DEFAULT_ENEMIES, placeTeams, teamTimeline } from '@/lib/timeline';

const { data, timing } = JSON.parse(readFileSync(path.resolve('unit/fixtures/kits.json'), 'utf8')) as
  { data: CharacterData; timing: Record<string, SkillTiming> };
const OPTS = { seconds: 40, burst: true, enemies: DEFAULT_ENEMIES };

it('a projectile lands later the further its target stands', () => {
  const lanes = teamTimeline([{ code: 'CH0015', star: 5 }], data, timing, {}, OPTS);
  const effect = lanes[0].casts.find((c) => c.id === '1520')!.effects.find((e) => e.landing)!;
  const speed = timing['1520'].effects!.find((e) => e.flight)!.flight!.speed!;
  const placed = placeTeams(['CH0015'], data, OPTS.enemies);
  const ines = placed.find((p) => p.code === 'CH0015')!;
  const furthest = Math.max(...placed.filter((p) => p.side === -1).map((p) => Math.hypot(p.x - ines.x, p.z - ines.z)));
  expect('at' in effect.landing! && effect.landing.at).toBeCloseTo(effect.at + furthest / speed, 6);
});
