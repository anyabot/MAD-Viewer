import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { dropPlaceholderTiers, type ArchiveIndex, type CharacterData, type StageData } from '@/lib/data';
import { TIMED_UNITS, fight, maxPlan, openingImmune, opensWithControl, prepareArchive, prepareStage, usable, type Augment, type BattleStage, type Kits, type WaveRow } from '@/lib/battle/engine';
import { DATA } from './source';

const load = <T>(file: string): T => JSON.parse(readFileSync(path.join(DATA, file), 'utf8'));
const chars = dropPlaceholderTiers(load<CharacterData>('characters.json'));
const stages = load<StageData>('stages.json');
const site = load<ArchiveIndex>('archive.json');
const kits = load<Kits>('battle/kits.json');
type Doc = { stages: Record<string, Omit<BattleStage, 'id'>> };
const story = load<Doc>('battle/story.json');
const ascent = load<Doc>('battle/ascent.json');
const event = load<Doc & { bonus: Record<string, Record<string, number>>; max: number }>('battle/event.json');
const arch = load<{ stages: Record<string, { group: number; waves: WaveRow[] }>; augments: Record<string, Augment> }>('battle/archive.json');
const byId = new Map(stages.stages.map((s) => [s.id, s]));
const units = Object.keys(chars.characters).filter((c) => usable(c, chars, kits));

describe('battle data', () => {
  it('holds only Conquest, Archive, event and Infinity Archive stages the site publishes', () => {
    const bad = [
      ...Object.keys(story.stages).filter((id) => byId.get(Number(id))?.mode !== 'story').map((id) => `story ${id}`),
      ...Object.keys(ascent.stages).filter((id) => byId.get(Number(id))?.mode !== 'ascent').map((id) => `ascent ${id}`),
      ...Object.keys(event.stages).filter((id) => byId.get(Number(id))?.mode !== 'event').map((id) => `event ${id}`),
      ...Object.keys(arch.stages).filter((id) => byId.get(Number(id))?.mode !== 'archive').map((id) => `archive ${id}`),
    ];
    expect(bad).toEqual([]);
    expect(Object.keys(story.stages).length).toBeGreaterThan(0);
    expect(Object.keys(ascent.stages).length).toBeGreaterThan(0);
    expect(Object.keys(event.stages).length).toBeGreaterThan(0);
  });

  it('every event with battle data names its bonus units and the cap', () => {
    const groups = new Set(Object.keys(event.stages).map((id) => byId.get(Number(id))!.group));
    expect(event.max).toBeGreaterThan(0);
    expect([...groups].filter((g) => !Object.keys(event.bonus[g] ?? {}).length)).toEqual([]);
    expect(Object.values(event.bonus).flatMap((b) => Object.entries(b)).filter(([c, r]) => !chars.characters[c] || !(r > 0))).toEqual([]);
  });

  it('carries no Arena, Nemesis or raid tables', () => {
    expect(Object.keys(kits)).not.toContain('nemesis');
    expect(Object.keys(kits).filter((k) => /arena|raid|nemesis/i.test(k))).toEqual([]);
  });

  it('every enemy has a body, skills and clips', () => {
    const bad: string[] = [];
    const docs = [story.stages, ascent.stages, event.stages, arch.stages] as Record<string, { waves: WaveRow[] }>[];
    for (const doc of docs) {
      for (const [id, s] of Object.entries(doc)) {
        for (const w of s.waves) {
          for (const f of w.foes) {
            const body = kits.bodies[f.body ?? f.code];
            if (!body) { bad.push(`${id}: no body ${f.body ?? f.code}`); continue; }
            if (!kits.clips[f.code]) bad.push(`${id}: no clips ${f.code}`);
            for (const sid of body.skills) if (!kits.base[sid]) bad.push(`${id}: no skill ${sid}`);
            for (const p of [f.start, f.repeat]) if (p && !kits.patterns[p]) bad.push(`${id}: no pattern ${p}`);
          }
        }
      }
    }
    expect([...new Set(bad)].slice(0, 20)).toEqual([]);
  });

  it('every published Infinity Archive battle and pack has battle data', () => {
    const groups = new Set(Object.values(arch.stages).map((s) => s.group));
    const bad: string[] = [];
    for (const season of site.seasons) {
      for (const d of season.difficulties) {
        for (const n of d.nodes) {
          for (const g of n.groups ?? []) if (!groups.has(Number(g.split(':')[1]))) bad.push(`season ${season.id}: ${g}`);
          for (const p of n.pools ?? []) for (const a of site.pools[p] ?? []) if (!arch.augments[String(a)]) bad.push(`season ${season.id}: pack ${a}`);
        }
      }
    }
    expect(bad.slice(0, 20)).toEqual([]);
  });

  it('every playable unit has the skills its rotation names', () => {
    expect(units.length).toBeGreaterThan(0);
    const bad = units.flatMap((c) => {
      const p = chars.characters[c].battlePatterns;
      return [...(p?.start ?? []), ...(p?.repeat ?? [])].flatMap((x) => x.steps.map(String)).filter((id) => !kits.base[id]).map((id) => `${c} ${id}`);
    });
    expect(bad.slice(0, 20)).toEqual([]);
  });

  it('a maxed team fights every kind of stage to a finished result', () => {
    const team = units.slice(0, 5).map((c) => maxPlan(c, chars));
    const pick = (doc: Doc) => { const [id, s] = Object.entries(doc.stages)[0]; return { id: Number(id), ...s }; };
    const [aid, as] = Object.entries(arch.stages)[0];
    const runs = [
      fight(prepareStage(team, pick(story), chars, kits), 1),
      fight(prepareStage(team, pick(ascent), chars, kits), 1),
      fight(prepareStage(team, pick(event), chars, kits), 1),
      fight(prepareArchive(team, { ...as, id: Number(aid) } as never, Object.values(arch.augments).slice(0, 2), chars, kits), 1),
    ];
    for (const r of runs) {
      expect(Number.isFinite(r.seconds)).toBe(true);
      expect(r.units.filter((u) => u.side === 1)).toHaveLength(5);
      expect(r.units.every((u) => Number.isFinite(u.damage) && u.damage >= 0)).toBe(true);
    }
  });

  it('the same seed gives the same fight', () => {
    const team = units.slice(-5).map((c) => maxPlan(c, chars));
    const [, s] = Object.entries(story.stages).at(-1)!;
    const m = prepareStage(team, s, chars, kits);
    expect(JSON.stringify(fight(m, 7))).toBe(JSON.stringify(fight(m, 7)));
  });

  it('finds the partners whose opening lands crowd control, and first waves that resist it', () => {
    expect(['CH0039', 'CH0028', 'CH0034'].map((c) => opensWithControl(c, chars, kits))).toEqual([true, true, true]);
    // Kasa's opening stun needs her burst buff
    expect(opensWithControl('CH0037', chars, kits)).toBe(false);
    expect(openingImmune(story.stages['1016203'], kits)).toBe(false);
  });

  it('timed bursts change only teams with a timed unit', () => {
    expect(TIMED_UNITS.filter((c) => !units.includes(c))).toEqual([]);
    const same = (codes: string[], s: Omit<BattleStage, 'id'>) => {
      const team = codes.map((c) => maxPlan(c, chars));
      const auto = prepareStage(team, s, chars, kits, { bursts: 'auto' });
      const timed = prepareStage(team, s, chars, kits, { bursts: 'timed' });
      return [1, 2, 3, 4, 5, 6, 7, 8].every((seed) => JSON.stringify(fight(auto, seed)) === JSON.stringify(fight(timed, seed)));
    };
    const plain = units.filter((c) => !TIMED_UNITS.includes(c));
    const hard = story.stages['1016203'];
    const single = Object.values(ascent.stages).find((s) => s.waves.length === 1)!;
    expect(same(plain.slice(0, 5), hard)).toBe(true);
    expect(same(['CH0019', ...plain.slice(0, 4)], single)).toBe(true);
    const late = Object.entries(story.stages).filter(([id]) => id.startsWith('10161')).map(([, x]) => x);
    expect(late.some((x) => !same(['CH0040', 'CH0003', 'CH0007', 'CH0026', 'CH0056'], x))).toBe(true);
  });
});
