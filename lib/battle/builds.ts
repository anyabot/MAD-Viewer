import { LIVE_TIER, maxPlan, type Kits, type UnitPlan } from '@/lib/battle/engine';
import { equipmentSlotsOf } from '@/lib/characters';
import type { CharacterData } from '@/lib/data';
import type { UnitPlanPair } from '@/lib/farm';

export type Field = 'star' | 'level' | 'skill1' | 'skill2' | 'burst' | 'surface' | 'deep' | 'love';
export const FIELDS: Field[] = ['star', 'level', 'skill1', 'skill2', 'burst', 'surface', 'deep', 'love'];
export type Template = Record<Field, number> & { gearTier: number; gearLevel: number };
export type Raw = Partial<UnitPlan> & { gearTier?: number; gearLevel?: number };

const LOW: Partial<Record<Field, number>> = { surface: 0, deep: 0, love: 0 };
const slotsOf = (data: CharacterData, code: string) => equipmentSlotsOf(data.characters[code], data.equipment);

export function topGear(data: CharacterData): { tier: number; level: number } {
  let tier = 0; let level = 0;
  for (const slot of Object.values(data.equipment)) {
    for (const row of slot.tiers ?? []) {
      if (row.tier > LIVE_TIER) continue;
      if (row.tier > tier || (row.tier === tier && row.maxLevel > level)) { tier = row.tier; level = row.maxLevel; }
    }
  }
  return { tier, level };
}

export const minimumTemplate = (): Template => ({ star: 5, level: 60, skill1: 7, skill2: 7, burst: 3, surface: 0, deep: 0, love: 1, gearTier: 5, gearLevel: 45 });
export const maxTemplate = (data: CharacterData): Template => ({
  star: data.statCaps.star, level: data.statCaps.level, skill1: 10, skill2: 10, burst: 5, surface: 10, deep: 10, love: data.statCaps.love,
  gearTier: topGear(data).tier, gearLevel: topGear(data).level,
});

export function bound(data: CharacterData, code: string, f: Field, v: unknown): number {
  const low = f === 'star' ? data.characters[code].defaultStar ?? 1 : LOW[f] ?? 1;
  const n = Math.round(Number(v));
  return Number.isFinite(n) ? Math.max(low, Math.min(maxPlan(code, data)[f], n)) : low;
}

export function gearOf(data: CharacterData, code: string, slot: number, tier: unknown, level: unknown): { tier: number; level: number } {
  const rows = slotsOf(data, code).find((s) => s.type === slot)?.tiers ?? [];
  // a tier the slot does not have becomes its highest one
  const want = Math.min(Math.round(Number(tier)), Math.max(0, ...rows.map((t) => t.tier)));
  const row = rows.find((t) => t.tier === want);
  return row ? { tier: row.tier, level: Math.max(1, Math.min(row.maxLevel, Math.round(Number(level)) || 1)) } : { tier: 0, level: 0 };
}

// any record becomes a valid build; what it lacks is filled from the maxed one
export function clean(data: CharacterData, code: string, raw: Raw): UnitPlan {
  const top = maxPlan(code, data);
  const plan: UnitPlan = { ...top };
  for (const f of FIELDS) if (raw[f] !== undefined) plan[f] = bound(data, code, f, raw[f]);
  plan.gear = Object.fromEntries(slotsOf(data, code).map((s) => {
    const g = raw.gear?.[String(s.type)] ?? (raw.gearTier !== undefined ? { tier: raw.gearTier, level: raw.gearLevel ?? 1 } : top.gear[String(s.type)]);
    return [String(s.type), gearOf(data, code, s.type, g?.tier, g?.level)];
  }));
  return plan;
}

export const templatePlan = (data: CharacterData, code: string, t: Template): UnitPlan => clean(data, code, t);

// the higher of each field and the better piece per slot
export function higher(plan: UnitPlan, own: UnitPlan): UnitPlan {
  const out: UnitPlan = { ...plan, gear: { ...plan.gear } };
  for (const f of FIELDS) out[f] = Math.max(plan[f], own[f]);
  for (const [slot, x] of Object.entries(own.gear)) {
    const y = out.gear[slot];
    if (!y || x.tier > y.tier || (x.tier === y.tier && x.level > y.level)) out.gear[slot] = { ...x };
  }
  return out;
}

// the Planner keeps no affection, so `love` comes from the caller
export function plannerPlan(data: CharacterData, kits: Kits, code: string, pair: UnitPlanPair | undefined, love: number): UnitPlan | null {
  const cur = pair?.current;
  const entry = data.characters[code];
  if (!cur || !entry) return null;
  const own = new Set(Object.values(data.skillSets[String(entry.skillSetGroup)] ?? {}).flat().map(String));
  const level = (type: number) => Math.max(1, ...Object.entries(cur.skills ?? {}).filter(([id]) => own.has(id) && kits.base[id]?.type === type).map(([, v]) => v));
  return clean(data, code, {
    star: cur.star ?? entry.defaultStar, level: cur.level ?? 1, skill1: level(2), skill2: level(3), burst: level(12), love,
    gear: Object.fromEntries(slotsOf(data, code).map((s) => [String(s.type), cur.gear?.[String(s.type)] ?? { tier: 0, level: 0 }])),
    surface: cur.infusion?.surface ?? 0, deep: cur.infusion?.deep ?? 0,
  });
}

export type Minimum = { star: number; level: number; normalSkill: number; burstSkill: number; equipmentTier: number };
export const seasonPlan = (data: CharacterData, code: string, m: Minimum): UnitPlan => clean(data, code, {
  star: m.star, level: m.level, skill1: m.normalSkill, skill2: m.normalSkill, burst: m.burstSkill, surface: 0, deep: 0, love: 1, gearTier: m.equipmentTier, gearLevel: 999,
});
