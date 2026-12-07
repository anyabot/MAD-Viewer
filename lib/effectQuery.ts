import { pickQueryOptions, queryNorm, queryOptionLabels, type QueryFieldHandler, type QueryOption } from '@altterisk/game-hub';
import { OP_LABEL, SKILL_CATEGORY_LABEL, STAT_LABEL, labelOf } from '@/lib/characters';
import type { CharacterData, CharacterEntry } from '@/lib/data';
import { allOps, buildKits, effectKeys, effectLabel, effectSection } from '@/lib/effects';
import { dataText, type Lang } from '@/lib/i18n';

const OP_ALIAS: Record<string, string[]> = {
  ADD_HEAL: ['heal'],
  OVERTIME_HEAL: ['heal', 'hot', 'regen'],
  OVERTIME_DAMAGE: ['dot'],
  ADD_DAMAGE: ['damage', 'dmg'],
  BUFF_TOTAL_DAMAGE_BARRIER: ['shield', 'barrier'],
  BUFF_PHYSICS_ATTACK_UP: ['atk', 'attack'],
  DEBUFF_PHYSICS_ATTACK_DOWN: ['atk', 'attack'],
  BUFF_PHYSICS_DEFEND_UP: ['def', 'defense', 'defence'],
  DEBUFF_PHYSICS_DEFEND_DOWN: ['def', 'defense', 'defence'],
  BUFF_PHYSICS_CRITICAL_CHANCE_UP: ['crit', 'cr', 'crit rate'],
  DEBUFF_PHYSICS_CRITICAL_CHANCE_DOWN: ['crit', 'cr', 'crit rate'],
  BUFF_PHYSICS_CRITICAL_POWER_ADD_UP: ['cd', 'critdmg', 'crit damage'],
  DEBUFF_PHYSICS_CRITICAL_POWER_ADD_DOWN: ['cd', 'critdmg', 'crit damage'],
  BUFF_EVASION_UP: ['eva', 'evasion', 'dodge'],
  DEBUFF_EVASION_DOWN: ['eva', 'evasion', 'dodge'],
  BUFF_ACCURACY_UP: ['acc', 'accuracy'],
  DEBUFF_ACCURACY_DOWN: ['acc', 'accuracy'],
  BUFF_PENETRATE_UP: ['pen', 'penetration'],
  DEBUFF_PENETRATE_DOWN: ['pen', 'penetration'],
  BUFF_ATTACK_SPEED_UP: ['aspd', 'attack speed'],
  DEBUFF_ATTACK_SPEED_DOWN: ['aspd', 'attack speed'],
  BUFF_HEAL_UP: ['healing'],
  DEBUFF_HEAL_DOWN: ['healing'],
  BUFF_HEAL_RECEIVE: ['healing received'],
  DEBUFF_HEAL_RECEIVE: ['healing received', 'antiheal', 'anti heal'],
  DAMAGE_REDUCE: ['dr', 'damage reduction'],
  REDUCE_BURST_COOLDOWN: ['cdr', 'cooldown'],
  CLEAR_DURATION_CATEGORIZE_TYPE: ['cleanse', 'purify'],
  CLEAR_DURATION_DEFINE_ID: ['dispel', 'remove'],
  IMMUNE_DURATION_DEFINE_ID: ['immune', 'immunity'],
  IMMUNE_DURATION_CATEGORIZE_TYPE: ['immune', 'immunity'],
  IMMUNE_ONETIME_DEFINE_ID: ['immune', 'immunity'],
  IMMUNE_ONETIME_CATEGORIZE_TYPE: ['immune', 'immunity'],
  CC_PROVOKE: ['taunt', 'provoke'],
  CC_KNOCKBACK: ['kb'],
  EXCLUDE_CASTING_TARGET: ['untargetable', 'stealth'],
  EXCLUDE_DETECTING_TARGET: ['untargetable', 'stealth'],
  INSTANT_DEATH: ['execute', 'instant death'],
};

const GRANT_ALIAS: Record<string, string[]> = {
  PHYSICS_ATTACK: ['atk', 'attack'],
  PHYSICS_DEFENSE: ['def', 'defense', 'defence'],
  MAX_LIFE: ['hp', 'max hp'],
  PHYSICS_CRITICAL_CHANCE: ['crit', 'cr', 'crit rate'],
  PHYSICS_CRITICAL_DAMAGE: ['cd', 'critdmg', 'crit damage'],
  HEAL: ['healing'],
  HEAL_RECEIVE: ['healing received'],
};

type Row = { slot: number; section: string; values: string[] };
type Opt = QueryOption<string> & { sections: Set<string> };
type EffectIndex = { rows: Map<string, Row[]>; options: Map<string, Opt> };

const plain = (s: string | null | undefined) => (s ?? '').replace(/<[^>]+>/g, '').trim();
const ccNames = (op: string) => (op.startsWith('CC_') ? ['cc'] : []);

const cache = new WeakMap<CharacterData, Map<Lang, EffectIndex>>();

function effectIndex(data: CharacterData, lang: Lang): EffectIndex {
  const byLang = cache.get(data) ?? new Map<Lang, EffectIndex>();
  cache.set(data, byLang);
  const hit = byLang.get(lang);
  if (hit) return hit;
  const rows = new Map<string, Row[]>();
  const options = new Map<string, Opt>();
  const option = (value: string, section: string, make: () => QueryOption<string>) => {
    const o = options.get(value) ?? { ...make(), sections: new Set<string>() };
    o.sections.add(section);
    options.set(value, o);
  };
  for (const kit of buildKits(data)) {
    const list: Row[] = [];
    for (const { skill } of kit.skills) {
      const slot = skill.categorize;
      for (const op of allOps(skill)) {
        const keys = effectKeys(op, kit.ctx);
        if (!keys.length || !op.op) continue;
        const section = effectSection(op.op);
        const values = [...keys];
        for (const key of keys) {
          const base = key.split('|')[0];
          option(key, section, () => ({
            value: key, label: effectLabel(key, lang),
            names: [key, base, effectLabel(key, 'en'), effectLabel(key, 'ko'), labelOf(OP_LABEL, base, 'en'),
              labelOf(OP_LABEL, base, 'ko'), ...(OP_ALIAS[base] ?? []), ...ccNames(base)],
          }));
        }
        const state = op.kind === 'duration' ? plain(op.nameEn) || plain(op.name) : '';
        if (state) {
          const value = `state:${state}`;
          values.push(value);
          option(value, section, () => ({
            value, label: lang === 'ko' ? plain(op.name) || state : lang === 'ja' ? plain(dataText(lang, op.name, op.nameEn)) || state : lang === 'zh' ? plain(dataText(lang, op.name, op.nameEn)) || state : state,
            names: [state, plain(op.name)].filter(Boolean),
          }));
        }
        list.push({ slot, section, values });
      }
      for (const stat of skill.behaviour?.stats ?? []) {
        if (!stat.stat) continue;
        const value = `grant:${stat.stat}`;
        list.push({ slot, section: 'Buff', values: [value] });
        option(value, 'Buff', () => ({
          value, label: `${labelOf(STAT_LABEL, stat.stat, lang)} (${pickLabel(4, lang)})`,
          names: [labelOf(STAT_LABEL, stat.stat, 'en'), labelOf(STAT_LABEL, stat.stat, 'ko'), ...(GRANT_ALIAS[stat.stat!] ?? [])],
        }));
      }
    }
    rows.set(kit.entry.code, list);
  }
  const index = { rows, options };
  byLang.set(lang, index);
  return index;
}

const pickLabel = (slot: number, lang: Lang) => SKILL_CATEGORY_LABEL[slot]?.[lang] ?? '';

export type EffectScope = { section?: string; slot?: number };

const ANY = new Set(['any', 'all', '*']);

export function effectField(data: CharacterData, lang: Lang, name: string, scope: EffectScope): QueryFieldHandler<CharacterEntry> {
  return (op, value, msg) => {
    if (op !== ':' && op !== '=' && op !== '!=') return msg.equalityOnly;
    const index = effectIndex(data, lang);
    const pool = [...index.options.values()].filter((o) => !scope.section || o.sections.has(scope.section));
    const any = ANY.has(queryNorm(value));
    const picked = any ? pool : op === '=' ? pool.filter((o) => o.names.some((n) => queryNorm(n) === queryNorm(value))) : pickQueryOptions(pool, value);
    if (!picked.length) return msg.noMatch(name, value, []);
    const wanted = new Set(picked.map((o) => o.value));
    const neg = op === '!=';
    const fits = (r: Row) => (!scope.section || r.section === scope.section) && (scope.slot == null || r.slot === scope.slot);
    return {
      test: (c) => (index.rows.get(c.code) ?? []).some((r) => fits(r) && r.values.some((v) => wanted.has(v))) !== neg,
      label: `${name} ${neg ? `${msg.not} ` : ''}${any ? (lang === 'ko' ? '(전체)' : lang === 'ja' ? '(すべて)' : lang === 'zh' ? '(全部)' : '(any)') : queryOptionLabels([...new Map(picked.map((o) => [o.label, o])).values()])}`,
    };
  };
}

export function effectFields(data: CharacterData, lang: Lang): Record<string, QueryFieldHandler<CharacterEntry>> {
  const L = (en: string, ko: string, ja: string, zh: string) => (lang === 'ko' ? ko : lang === 'ja' ? ja : lang === 'zh' ? zh : en);
  return {
    fx: effectField(data, lang, L('effect', '효과', '効果', '效果'), {}),
    buff: effectField(data, lang, L('buff', '버프', 'バフ', '增益'), { section: 'Buff' }),
    debuff: effectField(data, lang, L('debuff', '디버프', 'デバフ', '减益'), { section: 'Debuff' }),
    cc: effectField(data, lang, L('CC', '군중 제어', 'CC', '控制'), { section: 'Control' }),
    basic: effectField(data, lang, `${pickLabel(1, lang)} ${L('effect', '효과', '効果', '效果')}`, { slot: 1 }),
    skill: effectField(data, lang, `${pickLabel(2, lang)} ${L('effect', '효과', '効果', '效果')}`, { slot: 2 }),
    burst: effectField(data, lang, `${pickLabel(3, lang)} ${L('effect', '효과', '効果', '效果')}`, { slot: 3 }),
    passive: effectField(data, lang, `${pickLabel(4, lang)} ${L('effect', '효과', '効果', '效果')}`, { slot: 4 }),
  };
}

export const EFFECT_ALIASES: Record<string, string> = {
  effect: 'fx', effects: 'fx', e: 'fx', buffs: 'buff', debuffs: 'debuff', control: 'cc', ult: 'burst', ultimate: 'burst',
  normal: 'basic', attack: 'basic',
};
