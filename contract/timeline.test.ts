import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { dropPlaceholderTiers, type CharacterData, type SkillTiming } from '@/lib/data';
import { DEFAULT_ENEMIES, placeTeams, teamTimeline, timelineEvents } from '@/lib/timeline';
import { DATA } from './source';

const load = <T>(file: string): T => JSON.parse(readFileSync(path.join(DATA, file), 'utf8'));
const data = dropPlaceholderTiers(load<CharacterData>('characters.json'));
const timingDoc = load<{ characters: Record<string, Record<string, SkillTiming>>; appear?: Record<string, number> }>('skilltiming.json');
const timing: Record<string, SkillTiming> = Object.assign({}, ...Object.values(timingDoc.characters));
const playable = Object.entries(data.characters)
  .filter(([, c]) => c.defaultStar && !c.unreleased && c.battlePatterns?.repeat?.length).map(([code]) => code);
const OPTS = { seconds: 40, burst: true, enemies: DEFAULT_ENEMIES };
const star = data.statCaps.star;

describe('timeline data', () => {
  it('every effect time is one of the skill\'s listened event times', () => {
    const bad = Object.entries(timing).flatMap(([id, t]) => (t.effects ?? [])
      .filter((e) => !(t.hits ?? []).includes(e.at)).map((e) => `${id}@${e.at}`));
    expect(bad).toEqual([]);
  });

  it('every projectile flight has a speed or a fixed time', () => {
    const flights = [
      ...Object.values(timing).flatMap((t) => (t.effects ?? []).flatMap((e) => (e.flight ? [e.flight] : []))),
      ...Object.values(data.skills).flatMap((s) => (s.behaviour?.hits ?? []).flatMap((h) => (h.flight ? [h.flight] : []))),
    ];
    expect(flights.length).toBeGreaterThan(0);
    expect(flights.filter((f) => !((f.speed ?? 0) > 0 || (f.seconds ?? -1) >= 0))).toEqual([]);
  });
});

describe('team timeline', () => {
  it('lays out every playable unit with ordered casts, non-burst effects inside their clip', () => {
    const bad: string[] = [];
    for (let i = 0; i < playable.length; i += 5) {
      const team = playable.slice(i, i + 5).map((code) => ({ code, star }));
      for (const lane of teamTimeline(team, data, timing, timingDoc.appear ?? {}, OPTS)) {
        let last = -Infinity;
        for (const c of lane.casts.filter((x) => !x.summon)) {
          if (c.start < last - 1e-9) bad.push(`${lane.code} ${c.id} starts before the previous cast`);
          if (c.end < c.start) bad.push(`${lane.code} ${c.id} ends before it starts`);
          for (const e of c.effects) {
            const late = c.categorize !== 3 && e.at > c.end + 1e-6;
            if (e.at < c.start - 1e-9 || late) bad.push(`${lane.code} ${c.id} effect outside its clip`);
            const land = e.landing && ('at' in e.landing ? e.landing.at : e.landing.from);
            if (land != null && land < e.at) bad.push(`${lane.code} ${c.id} lands before launch`);
          }
          last = c.start;
        }
      }
    }
    expect(bad).toEqual([]);
  });

  it('a projectile lands later the further its target stands', () => {
    const lanes = teamTimeline([{ code: 'CH0015', star }], data, timing, {}, OPTS);
    const charm = lanes[0].casts.find((c) => c.id === '1520')!;
    const effect = charm.effects.find((e) => e.landing)!;
    const speed = timing['1520'].effects!.find((e) => e.flight)!.flight!.speed!;
    const placed = placeTeams(['CH0015'], data, OPTS.enemies);
    const ines = placed.find((p) => p.code === 'CH0015')!;
    const furthest = Math.max(...placed.filter((p) => p.side === -1).map((p) => Math.hypot(p.x - ines.x, p.z - ines.z)));
    expect('at' in effect.landing! && effect.landing.at).toBeCloseTo(effect.at + furthest / speed, 6);
  });

  it('lists events in time order', () => {
    const lanes = teamTimeline(playable.slice(0, 5).map((code) => ({ code, star })), data, timing, {}, OPTS);
    const events = timelineEvents(lanes, OPTS.seconds);
    expect(events.length).toBeGreaterThan(0);
    expect(events.every((e, i) => i === 0 || events[i - 1].at <= e.at)).toBe(true);
  });
});
