import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import type { CharacterData, CharacterEntry, SkillBehaviour } from '@/lib/data';
import { skillsAtGrade } from '@/lib/characters';
import { behaviourSentences, kitSkills, kitStates, stackRule } from '@/lib/skillProse';
import { kitFacts, resolveBehaviour } from '@/lib/skillResolve';

// A frozen copy of some kits: the exact text below tests the wording code, not the game's current numbers.
const data = JSON.parse(readFileSync(path.resolve('unit/fixtures/kits.json'), 'utf8')).data as CharacterData;

function proseAt(code: string, grade: number) {
  const entry = data.characters[code] as CharacterEntry;
  const kit = kitSkills(entry.skillSetGroup, data);
  const skills = skillsAtGrade(entry, data, grade);
  const facts = kitFacts(kit, skills.map((s) => data.skills[String(s.id)]), data);
  const states = kitStates(kit, 'en');
  const lines = (b: SkillBehaviour | undefined, period: number) =>
    (b ? behaviourSentences(resolveBehaviour(b, facts), 1, period, data, 'en', states) : []);
  return new Map(skills.map((s) => [s.id, { base: lines(s.behaviour, s.levelPeriod), variant: lines(s.variant?.behaviour ?? undefined, s.levelPeriod) }]));
}

describe('humanized skills', () => {
  it('a per-star damage marker reads as that star’s one damage line', () => {
    for (const [grade, pct] of [[3, '100%'], [4, '110%'], [5, '130%']] as const) {
      const dance = proseAt('CH0069', grade).get(6980)!.base.filter((l) => l.includes('damage'));
      expect(dance).toHaveLength(1);
      expect(dance[0]).toContain(`deals ${pct} of its ATK`);
    }
  });

  it('a counter on the hit unit raises damage only on a unit the cast already hit', () => {
    const combo = proseAt('CH0003', 5).get(320)!.variant;
    expect(combo).toHaveLength(3);
    const crit = '(a 55% critical chance while it has Curse Bind)';
    for (const [i, line] of combo.entries()) {
      expect(line).toContain(`deals 120% of its ATK as damage to it ${crit}`);
      expect(line.includes(`if this cast already hit it once, deals 132% of its ATK as damage to it ${crit}`)).toBe(i >= 1);
      expect(line.includes(`if this cast already hit it twice, deals 144% of its ATK as damage to it ${crit}`)).toBe(i >= 2);
      expect(line).not.toContain('only');
    }
    expect(combo.join(' ')).not.toMatch(/\bMark [A-Z]\b/);
  });

  it('a target-counting burst splits by targets hit', () => {
    const burst = proseAt('CH0003', 5).get(390)!.base.join(' ');
    expect(burst).toContain('deals 500% of its ATK as damage to every enemy hit — only when it hits exactly 1 target');
    expect(burst).toContain('deals 120% of its ATK as damage to every enemy hit — only when it hits 2+ targets');
  });

  it('a multi-hit single target spells out its range and hit count', () => {
    const line = proseAt('CH0033', 5).get(3390)!.base.find((l) => l.includes('Method'))!;
    expect(line.startsWith('Hits the nearest enemy in front within range 5, 5 times: ')).toBe(true);
  });

  it('a multi-hit says whether its value repeats or is split', () => {
    expect(proseAt('CH0033', 5).get(3390)!.base.join(' ')).toContain('deals 500% of its ATK as damage to it in total (100% per hit)');
    expect(proseAt('CH0069', 5).get(6980)!.base.join(' ')).toContain('deals 130% of its ATK as damage to it per hit');
    expect(proseAt('CH0007', 5).get(710)!.base.join(' ')).toContain('deals 150% of its ATK as damage to it in total (21% on 6 hits, 24% on 1 hit)');
  });

  it('spirit link says what the link does', () => {
    expect(proseAt('CH0003', 5).get(302)!.base.join(' ')).toContain('links itself with the highest DEF other ally for the whole battle: when either one takes more damage than its remaining HP, the excess goes to the other');
  });

  it('a duration op states how it stacks and times out', () => {
    const rule = (code: string, id: number) => {
      const entry = data.characters[code] as CharacterEntry;
      const states = kitStates(kitSkills(entry.skillSetGroup, data), 'en');
      const op = data.skills[String(id)].behaviour!.hits!.flatMap((h) => h.ops).find((o) => o.kind === 'duration')!;
      return stackRule(op, 1, 0, 'en', states);
    };
    expect(rule('CH0017', 1720)).toBe('Stacks without limit · reapplying restarts the timer for every stack · each skill stacks and times its own');
    expect(rule('CH0028', 2830)).toBe('Stacks without limit · reapplying restarts the timer for every stack · each skill stacks and times its own');
    expect(rule('CH0028', 2820)).toBe("Doesn't stack · the longer duration is kept");
  });

  it('a category trigger names its categories and a stack trigger reads as reaching the count', () => {
    const lines = proseAt('CH0075', 5).get(7502)!.base;
    expect(lines).toContain('When a debuff or crowd control is removed from an ally (up to 5 times per battle): gives itself Purification of Corruption (5% of its healing) for the whole battle, up to 5 stacks.');
    expect(lines).toContain('When Purification of Corruption reaches 5 stacks (once per battle): gives itself Wraith Form (25% of its healing) for the whole battle; removes Purification of Corruption from itself.');
  });

  it('a stack trigger that fires past its count says so', () => {
    expect(proseAt('CH0021', 5).get(2102)!.base.join(' ')).toContain('When Returning Butterfly reaches 5 stacks and on every application after:');
  });

  it('a relay through no-op instants reads as one chain of steps', () => {
    expect(proseAt('CH0025', 5).get(2502)!.base).toContain('When a debuff or crowd control is applied to an ally with Ghost Dust: removes debuffs and crowd control from that ally; then removes Ghost Dust from that ally; then gives itself Shadow Arts (7% of its ATK and 5% of its healing) for the whole battle, up to 10 stacks (cannot be removed) (up to 10 times per battle).');
  });

  it('a per-tick weight splits the value across the ticks', () => {
    expect(proseAt('CH0025', 5).get(2590)!.base.join(' ')).toContain('otherwise deals 450% of its ATK as damage to every enemy hit in total (45% per hit)');
    expect(proseAt('CH0021', 5).get(2110)!.base.join(' ')).toContain('deals 150% of its ATK as damage to it on only 7 of the 10 hits (30% per hit, 210% in total)');
  });

  it('a work target and a self cast are named', () => {
    expect(proseAt('CH0005', 5).get(520)!.base).toContain('Gives itself Shield (40% of its max HP) for 3s.');
    expect(proseAt('CH0068', 5).get(6802)!.base).toContain('When another ally dies: removes Riding from itself.');
    expect(proseAt('CH0014', 5).get(1402)!.base.join(' ')).toContain('When an ally is hit (1s cooldown): deals 200% of its ATK as damage to the attacker');
  });

  it('a trigger on an instant names the skill that lands it', () => {
    const lines = proseAt('CH0018', 5).get(1802)!.base;
    expect(lines).toContain('When Skill 1 lands on an ally (up to 10 times per battle): gives itself Healing Power Increase (15% of its healing) for the whole battle, up to 10 stacks.');
  });
});
