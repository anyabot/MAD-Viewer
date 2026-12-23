import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import type { CharacterData, CharacterEntry, SkillBehaviour } from '@/lib/data';
import { skillGrades, skillsAtGrade } from '@/lib/characters';
import { behaviourSentences, kitSkills, kitStates } from '@/lib/skillProse';
import { kitFacts, resolveBehaviour } from '@/lib/skillResolve';
import { DATA } from './source';

const data = JSON.parse(readFileSync(path.join(DATA, 'characters.json'), 'utf8')) as CharacterData;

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

const units = Object.entries(data.characters).filter(([code, c]) => code.startsWith('CH') && c.skillSetGroup != null);
const topLines = () => units.flatMap(([code, c]) =>
  [...proseAt(code, skillGrades(c as CharacterEntry, data).at(-1)!).values()].flatMap((p) => [...p.base, ...p.variant].map((l) => `${code}: ${l}`)));

describe('humanized skills', () => {
  it('no line falls back to vague or raw wording', () => {
    expect(topLines().filter((l) => /the cast target|no effect|an instant lands|×\d|Single target|any distance|\bwithin \d/.test(l))).toEqual([]);
  });

  it('the three-form boss kits are exported and their states are named', () => {
    for (const code of ['NP6030', 'NP6031', 'NP6032']) {
      const kit = kitSkills(data.characters[code].skillSetGroup, data);
      expect(kit.length, code).toBeGreaterThan(0);
      const states = kitStates(kit, 'en', data);
      const ids = new Set(JSON.stringify(kit).match(/define_trigger_\w+/g));
      expect([...ids].map((id) => states(id)).filter((n) => /internal state|mark\b|^Mark /i.test(n)), code).toEqual([]);
    }
  });

  it('no kit shows an unnamed state or a raw code, bosses included', () => {
    const vague = /internal state|\bMark [A-Z0-9]\b|내부 상태|内部状態|内部状态|define_|[a-z]_[a-z]|\b(?:np|ch|sm)\d{4}/i;
    const found: string[] = [];
    for (const [code, c] of Object.entries(data.characters)) {
      if (c.skillSetGroup == null) continue;
      const kit = kitSkills(c.skillSetGroup, data);
      const facts = kitFacts(kit, kit, data);
      for (const lang of ['en', 'ko', 'ja', 'zh'] as const) {
        const states = kitStates(kit, lang, data);
        const conditions = [...new Set(JSON.stringify(kit).match(/define_trigger_\w+/g))].map((id) => states(id));
        const lines = kit.flatMap((s) => [s.behaviour, s.variant?.behaviour].flatMap((b) =>
          (b ? behaviourSentences(resolveBehaviour(b, facts), 1, s.levelPeriod, data, lang, states) : [])));
        for (const text of new Set([...conditions, ...lines])) if (vague.test(text)) found.push(`${code} ${lang}: ${text}`);
      }
    }
    expect(found).toEqual([]);
  });

  it('no two states in a kit share a name', () => {
    const clashes: string[] = [];
    for (const [code, c] of Object.entries(data.characters)) {
      if (!code.startsWith('CH') || c.skillSetGroup == null) continue;
      const kit = kitSkills(c.skillSetGroup, data);
      const ids = new Set<string>();
      const walk = (v: unknown) => {
        if (Array.isArray(v)) v.forEach(walk);
        else if (v && typeof v === 'object') {
          const define = (v as { define?: unknown }).define;
          if (typeof define === 'string' && !(v as { name?: unknown }).name) ids.add(define);
          Object.values(v).forEach(walk);
        }
      };
      walk(kit);
      const states = kitStates(kit, 'en');
      const seen = new Map<string, string>();
      for (const id of ids) {
        const name = states(id);
        if (seen.has(name)) clashes.push(`${code}: ${seen.get(name)} / ${id} -> ${name}`);
        else seen.set(name, id);
      }
    }
    expect(clashes).toEqual([]);
  });

  it('no playable unit shows a lettered mark', () => {
    const lettered = new Set<string>();
    for (const [code, c] of Object.entries(data.characters)) {
      if (!code.startsWith('CH') || c.skillSetGroup == null) continue;
      for (const g of skillGrades(c as CharacterEntry, data)) {
        for (const [id, p] of proseAt(code, g)) {
          for (const l of [...p.base, ...p.variant]) if (/\bMark [A-Z]\b/.test(l)) lettered.add(`${code} ${id}: ${l}`);
        }
      }
    }
    expect([...lettered]).toEqual([]);
  });
});
