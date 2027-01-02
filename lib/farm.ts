// The node suites load this module directly: no runtime import through `@/`.
import type {
  CharacterData, CharacterEntry, GrowthData, InfusionPath, LevelFee, MaterialCost, SkillEntry,
  StageData, StageEntry,
} from '@/lib/data';
import type { Lang, Localized } from '@/lib/i18n';
import { INFUSION_PATHS, gameLabel, infusionNodes, infusionReach } from './characters.ts';
import { baseStar, memoryRef, starCap, stepCost } from './rank.ts';

/** `SKILL_CATEGORIZE_TYPE` rows a player can level; the rest open with the star. */
export const LEVELLABLE = [2, 3];

/** Several items feed one pool at different values, so a shortfall is points. */
export type PoolKey = 'unitExp' | 'equipExp';

export const POOLS: PoolKey[] = ['unitExp', 'equipExp'];

export const POOL_LABEL: Record<PoolKey, Localized> = {
  unitExp: { en: 'Unit EXP', ko: '유닛 경험치', ja: 'ユニット経験値', zh: '单位经验' },
  equipExp: { en: 'Equipment EXP', ko: '장비 경험치', ja: '装備経験値', zh: '装备经验' },
};

export const MATERIAL_KIND_LABEL: Record<string, Localized> = {
  goods: { en: 'Credits', ko: '재화', ja: 'クレジット', zh: '信用点' },
  skill: { en: 'Skill', ko: '스킬', ja: 'スキル', zh: '技能' },
  unitExp: { en: 'Unit EXP', ko: '유닛 경험치', ja: 'ユニット経験値', zh: '单位经验' },
  equipExp: { en: 'Equipment EXP', ko: '장비 경험치', ja: '装備経験値', zh: '装备经验' },
  equipPiece: { en: 'Equipment voucher', ko: '장비 바우처', ja: '装備引換券', zh: '装备兑换券' },
  equipment: { en: 'Equipment', ko: '장비', ja: '装備', zh: '装备' },
  piece: { en: 'Memories', ko: '메모리', ja: 'メモリー', zh: '记忆' },
  infusion: { en: 'Infusion', ko: '성력 주입', ja: '晟力注入', zh: '晟气注入' },
};

/** A material's art straddles the item and equipment atlases. */
export const MATERIAL_ICON_GROUPS = ['item', 'equip', 'ui'] as const;

export type GearPlan = { tier: number; level: number };

export type UnitPlan = {
  level: number;
  /** Absent means the unit's release star — the store cannot know it, `planStar` resolves it. */
  star?: number;
  /** Skill id -> level. A skill the plan does not name sits at 1. */
  skills: Record<string, number>;
  /** Equipment slot type -> what is in it. Tier 0 is an empty slot. */
  gear: Record<string, GearPlan>;
  /** Nodes infused per path, counted from step 1. */
  infusion?: Partial<Record<InfusionPath, number>>;
};

/** `listed` is on the farm list; `hidden` stays off the bill; `priority` takes its inventory share first. */
export type UnitPlanPair = {
  current: UnitPlan; target: UnitPlan;
  listed?: boolean; hidden?: boolean; priority?: boolean;
  /** Lifetime memory-shop purchases for this unit — what the price ladder counts. */
  bought?: number;
};

export type Bill = {
  materials: Record<string, number>;
  unitExp: number;
  equipExp: number;
};

export function emptyPlan(level = 1): UnitPlan {
  return { level, skills: {}, gear: {} };
}

/** A target below the current state is not a plan. */
export function atLeastCurrent(pair: UnitPlanPair): UnitPlanPair {
  const { current, target } = pair;
  // Both sides default to the release star, which only the caller knows, so an
  // unset side stays unset rather than being pinned to a number here.
  const star = current.star == null ? target.star
    : Math.max(target.star ?? current.star, current.star);
  const skills = { ...target.skills };
  for (const [id, level] of Object.entries(current.skills)) {
    if ((skills[id] ?? 1) < level) skills[id] = level;
  }
  const gear = { ...target.gear };
  for (const [slot, worn] of Object.entries(current.gear)) {
    const want = gear[slot];
    if (!want || want.tier < worn.tier
      || (want.tier === worn.tier && want.level < worn.level)) {
      gear[slot] = { ...worn };
    }
  }
  const infusion: Partial<Record<InfusionPath, number>> = { ...target.infusion };
  for (const path of INFUSION_PATHS) {
    const done = current.infusion?.[path] ?? 0;
    if ((infusion[path] ?? 0) < done) infusion[path] = done;
  }
  return {
    ...pair,
    target: {
      level: Math.max(target.level, current.level),
      ...(star == null ? {} : { star }),
      skills,
      gear,
      ...(Object.keys(infusion).length ? { infusion } : {}),
    },
  };
}

/** One edit to one side, coerced. The store and the dialog's draft share it. */
export function applySide(
  pair: UnitPlanPair, side: 'current' | 'target', update: (plan: UnitPlan) => UnitPlan,
): UnitPlanPair {
  const next = { ...pair, [side]: update(pair[side]) };
  return side === 'current' ? atLeastCurrent(next) : next;
}

/** A plan with no star recorded sits at the unit's release star, never at zero. */
export function planStar(plan: UnitPlan | undefined, entry: CharacterEntry): number {
  const base = baseStar(entry);
  return Math.max(base, plan?.star ?? base);
}

export function emptyBill(): Bill {
  return { materials: {}, unitExp: 0, equipExp: 0 };
}

export function addCosts(bill: Bill, costs: MaterialCost[]): void {
  for (const cost of costs) {
    bill.materials[cost.ref] = (bill.materials[cost.ref] ?? 0) + cost.amount;
  }
}

export function mergeBills(bills: Bill[]): Bill {
  const out = emptyBill();
  for (const bill of bills) {
    for (const [ref, amount] of Object.entries(bill.materials)) {
      out.materials[ref] = (out.materials[ref] ?? 0) + amount;
    }
    out.unitExp += bill.unitExp;
    out.equipExp += bill.equipExp;
  }
  return out;
}

export function billIsEmpty(bill: Bill): boolean {
  return !bill.unitExp && !bill.equipExp && Object.keys(bill.materials).length === 0;
}

/** In the game's own slot order. */
export function levellableSkills(
  entry: CharacterEntry, data: CharacterData,
): { id: number; skill: SkillEntry }[] {
  const grades = data.skillSets[String(entry.skillSetGroup ?? '')] ?? {};
  const seen = new Map<number, SkillEntry>();
  for (const ids of Object.values(grades)) {
    for (const id of ids) {
      const skill = data.skills[String(id)];
      if (skill && skill.levelable && LEVELLABLE.includes(skill.categorize)) {
        seen.set(id, skill);
      }
    }
  }
  return [...seen.entries()]
    .map(([id, skill]) => ({ id, skill }))
    .sort((a, b) => a.skill.categorize - b.skill.categorize
      || a.skill.skillType - b.skill.skillType);
}

/** The cap the material table can actually reach, not the star-grade table. */
export function skillCap(growth: GrowthData, skill: SkillEntry): number {
  return growth.skill.maxLevel[String(skill.categorize)] ?? skill.maxLevel;
}

/** Keyed by the level being left, so 1 -> 3 pays rows 1 and 2. */
export function skillCost(
  growth: GrowthData, materialGroup: number | null | undefined,
  categorize: number, from: number, to: number,
): MaterialCost[] {
  const group = growth.skill.groups[String(materialGroup ?? '')];
  const curve = group && growth.skill.costs[String(group[String(categorize)])];
  if (!curve) return [];
  const out: MaterialCost[] = [];
  for (let level = from; level < to; level += 1) out.push(...(curve[String(level)] ?? []));
  return out;
}

export function tierUpCost(
  growth: GrowthData, slotType: number, from: number, to: number,
): MaterialCost[] {
  const out: MaterialCost[] = [];
  for (let tier = from + 1; tier <= to; tier += 1) {
    out.push(...(growth.equipment.tierUp[String(tier)]?.[String(slotType)] ?? []));
  }
  return out;
}

/** EXP within one equipment tier; each tier uses the same level curve separately. */
export function equipExp(growth: GrowthData, from: number, to: number): number {
  const accum = growth.equipment.accumExp;
  return Math.max(0, (accum[String(to)] ?? 0) - (accum[String(from)] ?? 0));
}

export function unitExp(growth: GrowthData, from: number, to: number): number {
  const accum = growth.unit.accumExp;
  return Math.max(0, (accum[String(to)] ?? 0) - (accum[String(from)] ?? 0));
}

export function gearLevelCap(growth: GrowthData, tier: number): number {
  return growth.equipment.tiers.find((t) => t.tier === tier)?.maxLevel ?? 1;
}

/** Finish the current tier, then level every replacement tier independently. */
export function gearExp(
  growth: GrowthData, from: GearPlan, to: GearPlan,
): number {
  if (!to.tier || to.tier < from.tier) return 0;
  if (to.tier === from.tier) return equipExp(growth, from.level, to.level);

  let total = from.tier
    ? equipExp(growth, from.level, gearLevelCap(growth, from.tier))
    : 0;
  for (let tier = Math.max(1, from.tier + 1); tier < to.tier; tier += 1) {
    total += equipExp(growth, 1, gearLevelCap(growth, tier));
  }
  return total + equipExp(growth, 1, to.level);
}

/** Charged on the experience applied, so holding the exp items does not avoid it. */
export function addLevelFee(bill: Bill, fee: LevelFee, exp: number): void {
  if (!fee || exp <= 0) return;
  bill.materials[fee.ref] = (bill.materials[fee.ref] ?? 0) + exp * fee.perExp;
}

/** One row of the plan grid: the smallest goal that can be banked on its own. */
export type PlanPart =
  | { kind: 'level' }
  | { kind: 'star' }
  | { kind: 'skill'; id: number }
  | { kind: 'gear'; slot: number }
  | { kind: 'infusion'; path: InfusionPath };

/** In the plan grid's own order. */
export function planParts(entry: CharacterEntry, data: CharacterData): PlanPart[] {
  return [
    { kind: 'level' },
    { kind: 'star' },
    ...levellableSkills(entry, data).map(({ id }): PlanPart => ({ kind: 'skill', id })),
    ...(entry.equipmentSlots ?? []).map((slot): PlanPart => ({ kind: 'gear', slot })),
    ...INFUSION_PATHS.filter((path) => infusionNodes(entry, path).length > 0)
      .map((path): PlanPart => ({ kind: 'infusion', path })),
  ];
}

// The surface path pays the shared infusion material, the deep path the unit's own memory.
export function infusionPayerRef(
  growth: GrowthData, entry: CharacterEntry, path: InfusionPath,
): string | null {
  return path === 'surface' ? growth.infusion?.material ?? null : memoryRef(growth.star, entry.code);
}

/** Capped at what the plan's own star grade unlocks. */
export function infusionCount(
  entry: CharacterEntry, plan: UnitPlan, path: InfusionPath,
): number {
  const reach = infusionReach(entry, path, planStar(plan, entry));
  return Math.min(Math.max(Math.round(plan.infusion?.[path] ?? 0), 0), reach);
}

/** A target below the current state costs nothing. */
export function partBill(
  growth: GrowthData, entry: CharacterEntry, data: CharacterData,
  plan: UnitPlanPair, part: PlanPart,
): Bill {
  const bill = emptyBill();
  const { current, target } = plan;

  if (part.kind === 'level') {
    const gained = unitExp(growth, current.level, Math.max(current.level, target.level));
    bill.unitExp += gained;
    addLevelFee(bill, growth.unit.levelFee, gained);
    return bill;
  }

  if (part.kind === 'star') {
    const ref = memoryRef(growth.star, entry.code);
    const stars = stepCost(growth.star, planStar(current, entry),
      Math.min(planStar(target, entry), starCap(growth.star)));
    if (ref && stars > 0) bill.materials[ref] = stars;
    return bill;
  }

  if (part.kind === 'infusion') {
    const ref = infusionPayerRef(growth, entry, part.path);
    const from = infusionCount(entry, current, part.path);
    const to = Math.max(infusionCount(entry, target, part.path), from);
    const owed = infusionNodes(entry, part.path).slice(from, to)
      .reduce((sum, node) => sum + node.cost, 0);
    if (ref && owed > 0) bill.materials[ref] = owed;
    return bill;
  }

  if (part.kind === 'skill') {
    const skill = data.skills[String(part.id)];
    if (!skill) return bill;
    const cap = skillCap(growth, skill);
    const from = Math.min(current.skills[String(part.id)] ?? 1, cap);
    const to = Math.min(Math.max(target.skills[String(part.id)] ?? 1, from), cap);
    addCosts(bill, skillCost(growth, entry.skillMaterialGroup, skill.categorize, from, to));
    return bill;
  }

  const from = current.gear[String(part.slot)] ?? { tier: 0, level: 1 };
  const to = target.gear[String(part.slot)] ?? { tier: 0, level: 1 };
  if (!to.tier || to.tier < from.tier) return bill;
  addCosts(bill, tierUpCost(growth, part.slot, from.tier, to.tier));
  const fed = gearExp(growth, from, to);
  bill.equipExp += fed;
  addLevelFee(bill, growth.equipment.levelFee, fed);
  return bill;
}

export function unitBill(
  growth: GrowthData, entry: CharacterEntry, data: CharacterData, plan: UnitPlanPair,
): Bill {
  return mergeBills(planParts(entry, data)
    .map((part) => partBill(growth, entry, data, plan, part)));
}

/** Banks one part of the target: only that row's current state moves up. */
/** `base` with one row's values, on both sides, taken from `from`. */
export function withPart(base: UnitPlanPair, from: UnitPlanPair, part: PlanPart): UnitPlanPair {
  const row = (to: UnitPlan, source: UnitPlan): UnitPlan => {
    switch (part.kind) {
      case 'level': return { ...to, level: source.level };
      case 'star': return { ...to, star: source.star };
      case 'infusion': return { ...to, infusion: { ...to.infusion, [part.path]: source.infusion?.[part.path] ?? 0 } };
      case 'skill': return { ...to, skills: { ...to.skills, [part.id]: source.skills[String(part.id)] ?? 1 } };
      default: return { ...to, gear: { ...to.gear, [part.slot]: source.gear[String(part.slot)] ?? { tier: 0, level: 1 } } };
    }
  };
  return { ...base, current: row(base.current, from.current), target: row(base.target, from.target) };
}

export function applyPart(pair: UnitPlanPair, part: PlanPart): UnitPlanPair {
  const { target } = pair;
  switch (part.kind) {
    case 'level':
      return applySide(pair, 'current',
        (plan) => ({ ...plan, level: Math.max(plan.level, target.level) }));
    case 'star': {
      const star = target.star;
      if (star == null) return pair;
      return applySide(pair, 'current',
        (plan) => ({ ...plan, star: Math.max(star, plan.star ?? 0) }));
    }
    case 'infusion': {
      const want = target.infusion?.[part.path] ?? 0;
      return applySide(pair, 'current', (plan) => ({
        ...plan,
        infusion: {
          ...plan.infusion,
          [part.path]: Math.max(want, plan.infusion?.[part.path] ?? 0),
        },
      }));
    }
    case 'skill': {
      const want = target.skills[String(part.id)] ?? 1;
      return applySide(pair, 'current', (plan) => ({
        ...plan,
        skills: {
          ...plan.skills,
          [part.id]: Math.max(want, plan.skills[String(part.id)] ?? 1),
        },
      }));
    }
    default: {
      const want = target.gear[String(part.slot)];
      if (!want?.tier) return pair;
      return applySide(pair, 'current', (plan) => {
        const worn = plan.gear[String(part.slot)] ?? { tier: 0, level: 1 };
        return want.tier > worn.tier || (want.tier === worn.tier && want.level > worn.level)
          ? { ...plan, gear: { ...plan.gear, [part.slot]: { ...want } } }
          : plan;
      });
    }
  }
}

// One step of the row toward its target: +1 level, star, skill level or infusion node; gear moves one tier, levelled to that tier's cap or the target.
export function stepPart(growth: GrowthData, entry: CharacterEntry, pair: UnitPlanPair, part: PlanPart): UnitPlanPair {
  const { current, target } = pair;
  return applySide(pair, 'current', (plan) => {
    switch (part.kind) {
      case 'level':
        return { ...plan, level: Math.min(plan.level + 1, Math.max(plan.level, target.level)) };
      case 'star': {
        const star = planStar(current, entry);
        return { ...plan, star: Math.min(star + 1, Math.max(star, planStar(target, entry))) };
      }
      case 'infusion': {
        const have = infusionCount(entry, current, part.path);
        const want = infusionCount(entry, target, part.path);
        return { ...plan, infusion: { ...plan.infusion, [part.path]: Math.min(have + 1, Math.max(have, want)) } };
      }
      case 'skill': {
        const key = String(part.id);
        const have = plan.skills[key] ?? 1;
        return { ...plan, skills: { ...plan.skills, [part.id]: Math.min(have + 1, Math.max(have, target.skills[key] ?? 1)) } };
      }
      default: {
        const worn = plan.gear[String(part.slot)] ?? { tier: 0, level: 1 };
        const want = target.gear[String(part.slot)];
        if (!want?.tier || want.tier < worn.tier) return plan;
        const tier = want.tier > worn.tier ? worn.tier + 1 : worn.tier;
        const level = tier === want.tier ? want.level : gearLevelCap(growth, tier);
        if (tier === worn.tier && level <= worn.level) return plan;
        return { ...plan, gear: { ...plan.gear, [part.slot]: { tier, level } } };
      }
    }
  });
}

export function poolItems(growth: GrowthData, pool: PoolKey): Record<string, number> {
  return pool === 'unitExp' ? growth.unit.expItems : growth.equipment.expItems;
}

export type Need = {
  /** `item:…` / `goods:…` for a material, the pool key for experience. */
  key: string;
  kind: 'material' | PoolKey;
  required: number;
  have: number;
  short: number;
};

export function needsOf(
  growth: GrowthData, bill: Bill, inventory: Record<string, number>,
): Need[] {
  const out: Need[] = Object.entries(bill.materials).map(([key, required]) => {
    const have = inventory[key] ?? 0;
    return { key, kind: 'material' as const, required, have, short: Math.max(0, required - have) };
  });
  for (const pool of POOLS) {
    const required = pool === 'unitExp' ? bill.unitExp : bill.equipExp;
    if (!required) continue;
    let have = 0;
    for (const [ref, value] of Object.entries(poolItems(growth, pool))) {
      have += (inventory[ref] ?? 0) * value;
    }
    out.push({ key: pool, kind: pool, required, have, short: Math.max(0, required - have) });
  }
  return out.sort((a, b) => b.short - a.short || a.key.localeCompare(b.key));
}

export function billCovered(
  growth: GrowthData, bill: Bill, inventory: Record<string, number>,
): boolean {
  return needsOf(growth, bill, inventory).every((need) => need.short === 0);
}

/** Repeat channel only, and summed: a stage lists one item guaranteed and again on a chance. */
export function yieldPerRun(growth: GrowthData, stage: StageEntry, need: Need): number {
  const values = need.kind === 'material' ? null : poolItems(growth, need.kind);
  let total = 0;
  for (const drop of stage.rewards?.repeat ?? []) {
    if (!drop.ref) continue;
    const unit = values ? values[drop.ref] ?? 0 : (drop.ref === need.key ? 1 : 0);
    if (!unit) continue;
    const [min, max] = drop.amount;
    const amount = max ? (min + max) / 2 : min;
    total += amount * (drop.chance ?? 1) * unit;
  }
  return total;
}

/** Stars the player has recorded on a stage; nothing recorded means uncleared. */
export function starsOf(clears: Record<string, number>, stage: StageEntry): number {
  return clears[String(stage.id)] ?? 0;
}

/** An unrecorded stage is out of every pool rather than assumed open. */
export function isFarmable(stars: number, sweepOnly: boolean): boolean {
  return sweepOnly ? stars >= 3 : stars >= 1;
}

export type StageSource = {
  stage: StageEntry;
  perRun: number;
  /** The entry currency and its per-clear price; null when the stage is free. */
  entry: { ref: string; amount: number } | null;
  stars: number;
  open: boolean;
  /** Null when the stage pays nothing. */
  runs: number | null;
  /** In `entry.ref` — never comparable across refs. */
  cost: number | null;
  side: number;
};

/** Credits are excluded: thousands a drop against a material's one or two would decide every tie. */
function usefulSideValue(
  growth: GrowthData, stage: StageEntry, own: Set<string>, inventory: Record<string, number>,
): number {
  let total = 0;
  for (const drop of stage.rewards?.repeat ?? []) {
    if (!drop.ref || own.has(drop.ref)) continue;
    const material = growth.materials[drop.ref];
    if (!material || material.kind === 'goods') continue;
    const [min, max] = drop.amount;
    const amount = (max ? (min + max) / 2 : min) * (drop.chance ?? 1);
    total += amount / (1 + (inventory[drop.ref] ?? 0));
  }
  return total;
}

function sideValue(
  growth: GrowthData, stage: StageEntry, need: Need, inventory: Record<string, number>,
): number {
  const own = need.kind === 'material'
    ? new Set([need.key]) : new Set(Object.keys(poolItems(growth, need.kind)));
  return usefulSideValue(growth, stage, own, inventory);
}

/** Ranks on cost within one entry currency; across currencies only runs compare. */
export function sourcesFor(
  growth: GrowthData, stages: StageEntry[], need: Need,
  inventory: Record<string, number>, clears: Record<string, number>, sweepOnly: boolean,
): StageSource[] {
  const out: StageSource[] = [];
  for (const stage of stages) {
    const perRun = yieldPerRun(growth, stage, need);
    if (!perRun) continue;
    const stars = starsOf(clears, stage);
    const runs = need.short ? Math.ceil(need.short / perRun) : 0;
    const entry = stage.entry ?? null;
    out.push({
      stage,
      perRun,
      entry,
      stars,
      open: isFarmable(stars, sweepOnly),
      runs,
      cost: entry ? runs * entry.amount : null,
      side: sideValue(growth, stage, need, inventory),
    });
  }
  return out.sort((a, b) => {
    const availability = Number(b.open) - Number(a.open);
    if (availability) return availability;
    if (a.entry?.ref === b.entry?.ref && a.cost != null && b.cost != null) {
      return a.cost - b.cost
        || b.side * (b.runs ?? 0) - a.side * (a.runs ?? 0)
        || b.perRun - a.perRun;
    }
    return (a.runs ?? Infinity) - (b.runs ?? Infinity)
      || b.perRun - a.perRun
      || b.side - a.side;
  });
}

export type FarmRoute = {
  stage: StageEntry;
  runs: number;
  /** Need key -> expected units these runs bring in. */
  covers: Record<string, number>;
  entry: { ref: string; amount: number } | null;
  cost: number | null;
  swappedFrom?: StageEntry;
  // Swapped by the player rather than by the default.
  chosen?: boolean;
};

export type RouteAlternative = FarmRoute & { stars: number; open: boolean };

export type RouteMode = 'greedy' | 'runs';

export const ROUTE_MODES: RouteMode[] = ['greedy', 'runs'];

export type Exchange = { from: string; to: string; price: number };

export type ExchangeUse = Exchange & { count: number };

type ShopLike = {
  shops: { kind: string; products: {
    rewards?: { ref?: string; amount?: number[] }[];
    price?: { ref?: string; amount: number };
    limit?: number;
  }[] }[];
};

/** Unlimited common-shop trades of one growth material for another. */
export function materialExchanges(growth: GrowthData, shops: ShopLike): Exchange[] {
  const out: Exchange[] = [];
  for (const shop of shops.shops) {
    if (shop.kind !== 'common') continue;
    for (const product of shop.products) {
      const reward = product.rewards?.length === 1 ? product.rewards[0] : null;
      const from = product.price?.ref;
      if (product.limit || !reward?.ref || !from || from === reward.ref) continue;
      const source = growth.materials[from];
      if (!source || source.kind === 'goods' || !growth.materials[reward.ref]) continue;
      const price = (product.price?.amount ?? 0) / (reward.amount?.[0] ?? 1);
      if (price > 0) out.push({ from, to: reward.ref, price });
    }
  }
  return out;
}

// Spare stock of the source is traded up, dearest trade first.
export function exchangeHeld(
  bill: Bill, inventory: Record<string, number>, exchanges: Exchange[],
): { inventory: Record<string, number>; uses: ExchangeUse[] } {
  const out = { ...inventory };
  const uses: ExchangeUse[] = [];
  for (const ex of [...exchanges].sort((a, b) => b.price - a.price)) {
    const short = (bill.materials[ex.to] ?? 0) - (out[ex.to] ?? 0);
    const spare = (out[ex.from] ?? 0) - (bill.materials[ex.from] ?? 0);
    const count = Math.min(short, Math.floor(spare / ex.price));
    if (count <= 0) continue;
    out[ex.from] = (out[ex.from] ?? 0) - count * ex.price;
    out[ex.to] = (out[ex.to] ?? 0) + count;
    uses.push({ ...ex, count });
  }
  return { inventory: out, uses };
}

type RouteRow = { stage: StageEntry; per: Map<string, number>; side: number };

export function farmRoutes(
  growth: GrowthData, stages: StageEntry[], needs: Need[],
  inventory: Record<string, number>, clears: Record<string, number>, sweepOnly: boolean,
  mode: RouteMode = 'greedy', exchanges: Exchange[] = [],
): { routes: FarmRoute[]; exchanges: ExchangeUse[] } {
  const remaining = new Map<string, number>();
  for (const need of needs) if (need.short > 0) remaining.set(need.key, need.short);
  const trades = mode === 'runs' ? exchanges.filter((ex) => remaining.has(ex.to)) : [];
  const spare = new Map<string, number>();
  for (const ex of trades) {
    const need = needs.find((n) => n.key === ex.from);
    spare.set(ex.from, Math.max(0, need ? need.have - need.required : inventory[ex.from] ?? 0));
  }
  const keys = [
    ...needs.map((need) => ({ key: need.key, kind: need.kind })),
    ...[...spare.keys()].filter((key) => !needs.some((n) => n.key === key))
      .map((key) => ({ key, kind: 'material' as const })),
  ];

  const own = new Set(needs.flatMap((need) => need.kind === 'material'
    ? [need.key] : Object.keys(poolItems(growth, need.kind))));
  const open: RouteRow[] = stages
    .filter((stage) => isFarmable(starsOf(clears, stage), sweepOnly))
    .map((stage) => ({
      stage,
      per: new Map(keys.flatMap(({ key, kind }) => {
        const perRun = yieldPerRun(growth, stage, { key, kind, required: 0, have: 0, short: 0 });
        return perRun > 0 ? [[key, perRun] as const] : [];
      })),
      side: usefulSideValue(growth, stage, own, inventory),
    }))
    .filter((row) => row.per.size > 0);

  return mode === 'runs'
    ? fewestRuns(open, remaining, trades, spare)
    : { routes: greedyRoutes(open, remaining), exchanges: [] };
}

/** Scores shares of what is left, since material units and experience points do not add. */
function greedyRoutes(open: RouteRow[], remaining: Map<string, number>): FarmRoute[] {
  const order: number[] = [];
  const byStage = new Map<number, FarmRoute>();
  while (remaining.size > 0) {
    let best: RouteRow | null = null;
    let bestScore = 0;
    let bestSide = 0;
    const byEntry = new Map<string, {
      row: RouteRow; score: number; efficiency: number; side: number;
    }>();
    for (const row of open) {
      let score = 0;
      for (const [key, left] of remaining) {
        const perRun = row.per.get(key);
        if (perRun) score += perRun / left;
      }
      if (score <= 0) continue;
      const price = row.stage.entry?.amount ?? 1;
      const candidate = { row, score, efficiency: score / price, side: row.side / price };
      const key = row.stage.entry?.ref ?? '';
      const current = byEntry.get(key);
      if (!current || candidate.efficiency > current.efficiency + 1e-12
        || (Math.abs(candidate.efficiency - current.efficiency) <= 1e-12
          && candidate.side > current.side)) {
        byEntry.set(key, candidate);
      }
    }
    for (const candidate of byEntry.values()) {
      if (candidate.score > bestScore + 1e-12
        || (Math.abs(candidate.score - bestScore) <= 1e-12 && candidate.side > bestSide)) {
        bestScore = candidate.score;
        bestSide = candidate.side;
        best = candidate.row;
      }
    }
    if (!best) break;

    let runs = Infinity;
    for (const [key, left] of remaining) {
      const perRun = best.per.get(key);
      if (perRun) runs = Math.min(runs, Math.ceil(left / perRun));
    }

    let route = byStage.get(best.stage.id);
    if (!route) {
      const entry = best.stage.entry ?? null;
      route = { stage: best.stage, runs: 0, covers: {}, entry, cost: entry ? 0 : null };
      byStage.set(best.stage.id, route);
      order.push(best.stage.id);
    }
    route.runs += runs;
    if (route.entry) route.cost = route.runs * route.entry.amount;

    for (const [key, left] of [...remaining]) {
      const perRun = best.per.get(key);
      if (!perRun) continue;
      const taken = Math.min(left, perRun * runs);
      route.covers[key] = (route.covers[key] ?? 0) + taken;
      if (left - perRun * runs > 1e-9) remaining.set(key, left - perRun * runs);
      else remaining.delete(key);
    }
  }
  return order.map((id) => byStage.get(id) as FarmRoute);
}

// Minimises total runs over every need at once (LP); trades are fixed first, then the runs are re-solved, rounded up and trimmed.
function fewestRuns(
  open: RouteRow[], remaining: Map<string, number>, trades: Exchange[], spare: Map<string, number>,
): { routes: FarmRoute[]; exchanges: ExchangeUse[] } {
  const dropped = (key: string) => open.some((row) => row.per.has(key));
  const usable = trades.filter((ex) => dropped(ex.from));
  const exchanges: ExchangeUse[] = [];
  const demand = new Map(remaining);
  if (usable.length) {
    const keys = [...new Set([...remaining.keys(), ...usable.map((ex) => ex.from)])]
      .filter((key) => dropped(key) || usable.some((ex) => ex.to === key));
    const rows = open.filter((row) => keys.some((key) => row.per.has(key)));
    const x = coverLp([
      ...rows.map((row) => keys.map((key) => row.per.get(key) ?? 0)),
      ...usable.map((ex) => keys.map((key) => (key === ex.to ? 1 : key === ex.from ? -ex.price : 0))),
    ], keys.map((key) => remaining.get(key) ?? -(spare.get(key) ?? 0)),
    [...rows.map(() => 1), ...usable.map(() => 0)]);
    const held = new Map(spare);
    usable.forEach((ex, e) => {
      const count = Math.ceil(x[rows.length + e] - 1e-7);
      if (count <= 0) return;
      exchanges.push({ ...ex, count });
      const to = (demand.get(ex.to) ?? 0) - count;
      if (to > 1e-9) demand.set(ex.to, to); else demand.delete(ex.to);
      const fromHeld = Math.min(held.get(ex.from) ?? 0, count * ex.price);
      held.set(ex.from, (held.get(ex.from) ?? 0) - fromHeld);
      const from = (demand.get(ex.from) ?? 0) + count * ex.price - fromHeld;
      if (from > 1e-9) demand.set(ex.from, from);
    });
  }
  return { routes: coverRuns(open, demand), exchanges };
}

function coverRuns(open: RouteRow[], remaining: Map<string, number>): FarmRoute[] {
  const keys = [...remaining.keys()].filter((key) => open.some((row) => row.per.has(key)));
  const rows = open.filter((row) => keys.some((key) => row.per.has(key)));
  if (!keys.length) return [];
  const x = coverLp(rows.map((row) => keys.map((key) => row.per.get(key) ?? 0)),
    keys.map((key) => remaining.get(key) as number), rows.map(() => 1));

  const runs = x.map((v) => (v > 1e-7 ? Math.ceil(v - 1e-7) : 0));
  const got = new Map(keys.map((key) => [key, 0]));
  rows.forEach((row, j) => {
    for (const key of keys) got.set(key, (got.get(key) as number) + (row.per.get(key) ?? 0) * runs[j]);
  });
  const byRuns = rows.map((_, j) => j).filter((j) => runs[j] > 0)
    .sort((a, b) => runs[a] - runs[b]);
  for (const j of byRuns) {
    let drop = runs[j];
    for (const key of keys) {
      const perRun = rows[j].per.get(key);
      if (!perRun) continue;
      const surplus = (got.get(key) as number) - (remaining.get(key) as number);
      drop = Math.min(drop, Math.max(0, Math.floor(surplus / perRun + 1e-9)));
    }
    if (!drop) continue;
    runs[j] -= drop;
    for (const [key, perRun] of rows[j].per) {
      if (got.has(key)) got.set(key, (got.get(key) as number) - perRun * drop);
    }
  }

  const picked = rows.map((row, j) => ({ row, runs: runs[j] })).filter((p) => p.runs > 0)
    .map((p) => ({ ...p, hits: keys.filter((key) => p.row.per.has(key)).length }))
    .sort((a, b) => b.hits - a.hits || b.runs - a.runs);
  const left = new Map(remaining);
  return picked.map(({ row, runs: n }) => {
    const entry = row.stage.entry ?? null;
    const covers: Record<string, number> = {};
    for (const [key, perRun] of row.per) {
      const need = left.get(key);
      if (!need) continue;
      const taken = Math.min(need, perRun * n);
      covers[key] = taken;
      if (need - taken > 1e-9) left.set(key, need - taken); else left.delete(key);
    }
    return { stage: row.stage, runs: n, covers, entry, cost: entry ? n * entry.amount : null };
  });
}

// min c·x s.t. Ax ≥ b, x ≥ 0, c ≥ 0 — solved as its dual by tableau simplex; x is read off the slack reduced costs.
function coverLp(columns: number[][], b: number[], cost: number[]): number[] {
  const n = columns.length;
  const m = b.length;
  const scale = b.map((v) => Math.max(Math.abs(v), 1));
  const width = m + n + 1;
  const t = columns.map((column, j) => {
    const line = new Float64Array(width);
    for (let i = 0; i < m; i++) line[i] = column[i] / scale[i];
    line[m + j] = 1;
    line[width - 1] = cost[j];
    return line;
  });
  const z = new Float64Array(width);
  for (let i = 0; i < m; i++) z[i] = -b[i] / scale[i];
  const eps = 1e-10;
  for (let iter = 0; iter < 50_000; iter++) {
    const bland = iter > 5_000;
    let col = -1;
    for (let c = 0; c < width - 1; c++) {
      if (z[c] < -eps && (col < 0 || (!bland && z[c] < z[col]))) {
        col = c;
        if (bland) break;
      }
    }
    if (col < 0) break;
    let pivot = -1;
    let ratio = Infinity;
    for (let r = 0; r < n; r++) {
      if (t[r][col] > eps) {
        const q = t[r][width - 1] / t[r][col];
        if (q < ratio - 1e-12) { ratio = q; pivot = r; }
      }
    }
    if (pivot < 0) break;
    const p = t[pivot];
    const pv = p[col];
    for (let c = 0; c < width; c++) p[c] /= pv;
    for (let r = 0; r < n; r++) {
      if (r === pivot) continue;
      const f = t[r][col];
      if (Math.abs(f) > eps) for (let c = 0; c < width; c++) t[r][c] -= f * p[c];
    }
    const f = z[col];
    for (let c = 0; c < width; c++) z[c] -= f * p[c];
  }
  return Array.from({ length: n }, (_, j) => Math.max(0, z[m + j]));
}

export type NeedPlan = {
  need: Need;
  sources: StageSource[];
  /** The cheapest open stage, which the estimate is built from. */
  best: StageSource | null;
  locked: number;
};

export type FarmPlan = {
  bill: Bill;
  needs: NeedPlan[];
  routes: FarmRoute[];
  /** Per currency ref, over the open routes only. */
  cost: Record<string, number>;
  runs: number;
  blocked: NeedPlan[];
  /** Trades the run list farms the source for. */
  exchanges: ExchangeUse[];
  /** Route stage id -> same-chapter stages that drop everything the route covers. */
  alternatives: Record<number, RouteAlternative[]>;
};

function perRunOf(growth: GrowthData, stage: StageEntry, key: string, kinds: Map<string, Need['kind']>): number {
  return yieldPerRun(growth, stage, { key, kind: kinds.get(key) ?? 'material', required: 0, have: 0, short: 0 });
}

function madeBy(
  growth: GrowthData, routes: FarmRoute[], needs: Need[], kinds: Map<string, Need['kind']>,
): Map<string, number> {
  const made = new Map<string, number>();
  for (const need of needs) {
    made.set(need.key, routes.reduce((sum, r) => sum + perRunOf(growth, r.stage, need.key, kinds) * r.runs, 0));
  }
  return made;
}

// Expected per run by ref; a tiered drop is one whose material carries a grade.
function dropProfile(growth: GrowthData, stage: StageEntry): { top: number; high: Map<string, number>; plain: Map<string, number> } {
  const all = new Map<string, number>();
  for (const drop of stage.rewards?.repeat ?? []) {
    if (!drop.ref) continue;
    const [min, max] = drop.amount;
    all.set(drop.ref, (all.get(drop.ref) ?? 0) + (max ? (min + max) / 2 : min) * (drop.chance ?? 1));
  }
  const grade = (ref: string) => growth.materials[ref]?.grade;
  const top = Math.max(0, ...[...all.keys()].map((ref) => grade(ref) ?? 0));
  const high = new Map<string, number>();
  const plain = new Map<string, number>();
  for (const [ref, amount] of all) {
    const g = grade(ref);
    if (g == null) plain.set(ref, amount);
    else if (g === top) high.set(ref, amount);
  }
  return { top, high, plain };
}

function sameDrops(a: Map<string, number>, b: Map<string, number>): boolean {
  return a.size === b.size && [...a].every(([ref, amount]) => Math.abs((b.get(ref) ?? -1) - amount) < 1e-6);
}

// Same top-tier drops at the same rates, same entry and untiered drops; only lower tiers differ.
function equivalentStage(growth: GrowthData, a: StageEntry, b: StageEntry): boolean {
  if (a.entry?.ref !== b.entry?.ref || a.entry?.amount !== b.entry?.amount) return false;
  const pa = dropProfile(growth, a);
  const pb = dropProfile(growth, b);
  return pa.top > 0 && pa.top === pb.top && sameDrops(pa.high, pb.high) && sameDrops(pa.plain, pb.plain);
}

// The route's own run count on `stage`; null when a lower tier only the route supplies has no overflow to absorb its loss.
function swapOn(
  growth: GrowthData, stage: StageEntry, route: FarmRoute, made: Map<string, number>,
  needs: Need[], kinds: Map<string, Need['kind']>,
): FarmRoute | null {
  if (!equivalentStage(growth, route.stage, stage)) return null;
  const { runs } = route;
  for (const need of needs) {
    if (need.short <= 0) continue;
    const had = made.get(need.key) ?? 0;
    const after = had + (perRunOf(growth, stage, need.key, kinds)
      - perRunOf(growth, route.stage, need.key, kinds)) * runs;
    if (after < Math.min(need.short, had) - 1e-6) return null;
  }
  const traded = Object.entries(route.covers).filter(([key, amount]) => amount > 0 && !kinds.has(key));
  if (traded.some(([key]) => perRunOf(growth, stage, key, kinds) < perRunOf(growth, route.stage, key, kinds))) {
    return null;
  }
  const covers: Record<string, number> = Object.fromEntries(traded);
  for (const need of needs) {
    const perRun = need.short > 0 ? perRunOf(growth, stage, need.key, kinds) : 0;
    if (perRun) covers[need.key] = Math.min(need.short, perRun * runs);
  }
  const entry = stage.entry ?? null;
  return { stage, runs, covers, entry, cost: entry ? runs * entry.amount : null };
}

// A story chapter's normal and hard stages share one group.
function sameChapter(a: StageEntry, b: StageEntry): boolean {
  return !!a.group && a.group === b.group && a.id !== b.id;
}

function routeAlternatives(
  growth: GrowthData, stages: StageEntry[], routes: FarmRoute[], route: FarmRoute, needs: Need[],
  kinds: Map<string, Need['kind']>, clears: Record<string, number>, sweepOnly: boolean,
): RouteAlternative[] {
  const home = route.swappedFrom ?? route.stage;
  const made = madeBy(growth, routes, needs, kinds);
  const out: RouteAlternative[] = [];
  for (const stage of stages) {
    if (routes.some((r) => r.stage.id === stage.id)
      || (stage.id !== home.id && !sameChapter(stage, home))) continue;
    const alt = swapOn(growth, stage, route, made, needs, kinds);
    if (!alt) continue;
    const stars = starsOf(clears, stage);
    out.push({ ...alt, stars, open: isFarmable(stars, sweepOnly) });
  }
  return out.sort((a, b) => Number(b.open) - Number(a.open) || (a.stage.order ?? 0) - (b.stage.order ?? 0));
}

// Fewest held of the stage's below-top tiered drops; Infinity when it has none.
function lesserHeld(growth: GrowthData, stage: StageEntry, inventory: Record<string, number>): number {
  const refs = (stage.rewards?.repeat ?? []).map((d) => d.ref).filter((ref): ref is string => !!ref);
  const grade = (ref: string) => growth.materials[ref]?.grade;
  const top = Math.max(0, ...refs.map((ref) => grade(ref) ?? 0));
  const held = refs.filter((ref) => { const g = grade(ref); return g != null && g < top; })
    .map((ref) => inventory[ref] ?? 0);
  return held.length ? Math.min(...held) : Infinity;
}

// A swap that would leave a need short, or no longer fits (stage closed), is skipped; unset routes default to the equivalent whose lesser drop is scarcer.
function applySwaps(
  growth: GrowthData, stages: StageEntry[], needs: Need[], planned: FarmRoute[],
  kinds: Map<string, Need['kind']>, swaps: Record<string, number>,
  clears: Record<string, number>, sweepOnly: boolean, inventory: Record<string, number>,
): FarmRoute[] {
  const routes = [...planned];
  const fits = (stage: StageEntry, route: FarmRoute) => sameChapter(stage, route.stage)
    && isFarmable(starsOf(clears, stage), sweepOnly) && !routes.some((r) => r.stage.id === stage.id);
  routes.forEach((route, i) => {
    const to = swaps[String(route.stage.id)];
    let pick: FarmRoute | null = null;
    let chosen = false;
    if (to != null && to !== route.stage.id) {
      const stage = stages.find((s) => s.id === to);
      if (stage && fits(stage, route)) {
        pick = swapOn(growth, stage, route, madeBy(growth, routes, needs, kinds), needs, kinds);
        chosen = !!pick;
      }
    } else {
      let best = lesserHeld(growth, route.stage, inventory);
      const made = madeBy(growth, routes, needs, kinds);
      for (const stage of stages) {
        const held = lesserHeld(growth, stage, inventory);
        if (held >= best || !fits(stage, route)) continue;
        const alt = swapOn(growth, stage, route, made, needs, kinds);
        if (alt) { pick = alt; best = held; }
      }
    }
    if (pick) routes[i] = { ...pick, swappedFrom: route.stage, chosen };
  });
  return routes;
}

export function farmPlan(
  growth: GrowthData, stages: StageEntry[], bill: Bill,
  inventory: Record<string, number>, clears: Record<string, number>, sweepOnly: boolean,
  mode: RouteMode = 'greedy', exchanges: Exchange[] = [], swaps: Record<string, number> = {},
): FarmPlan {
  const needs = needsOf(growth, bill, inventory).map((need) => {
    const sources = sourcesFor(growth, stages, need, inventory, clears, sweepOnly);
    const open = sources.filter((s) => s.open);
    return {
      need,
      sources,
      best: open[0] ?? null,
      locked: sources.length - open.length,
    };
  });
  const planned = farmRoutes(
    growth, stages, needs.map((p) => p.need), inventory, clears, sweepOnly, mode, exchanges);
  const kinds = new Map(needs.map((p) => [p.need.key, p.need.kind] as const));
  const all = needs.map((p) => p.need);
  const routes = applySwaps(growth, stages, all, planned.routes, kinds, swaps, clears, sweepOnly,
    inventory);
  const alternatives: Record<number, RouteAlternative[]> = {};
  for (const route of routes) {
    alternatives[route.stage.id] = routeAlternatives(growth, stages, routes, route, all, kinds,
      clears, sweepOnly);
  }
  const cost: Record<string, number> = {};
  let runs = 0;
  for (const route of routes) {
    runs += route.runs;
    if (route.entry && route.cost) {
      cost[route.entry.ref] = (cost[route.entry.ref] ?? 0) + route.cost;
    }
  }
  return {
    bill,
    needs,
    routes,
    cost,
    runs,
    blocked: needs.filter((p) => p.need.short > 0 && !p.best),
    exchanges: planned.exchanges,
    alternatives,
  };
}

/** Feeding an item banks its whole value, so the remainder goes back to the balance. */
export function spendBill(
  growth: GrowthData, bill: Bill, inventory: Record<string, number>,
): Record<string, number> {
  const out = { ...inventory };
  for (const [ref, amount] of Object.entries(bill.materials)) {
    out[ref] = Math.max(0, (out[ref] ?? 0) - amount);
  }
  for (const pool of POOLS) {
    let owed = pool === 'unitExp' ? bill.unitExp : bill.equipExp;
    if (!owed) continue;
    const balance = pool === 'unitExp' ? growth.unit.pool : growth.equipment.pool;
    const banked = out[balance] ?? 0;
    const spent = Math.min(banked, owed);
    out[balance] = banked - spent;
    owed -= spent;
    const items = Object.entries(poolItems(growth, pool))
      .filter(([ref]) => ref !== balance)
      .sort((a, b) => b[1] - a[1]);
    for (const [ref, value] of items) {
      if (owed <= 0) break;
      const held = out[ref] ?? 0;
      if (!held) continue;
      const use = Math.min(held, Math.ceil(owed / value));
      out[ref] = held - use;
      owed -= use * value;
    }
    // a negative remainder is the excess the last feed banked
    if (owed < 0) out[balance] = (out[balance] ?? 0) - owed;
  }
  return out;
}

/** A box the player opens by choosing one of its options; `pick` choices per box. */
export type SelectBox = { ref: string; pick: number; options: { ref: string; amount: number }[] };

/** What one held box type went to: `picks` is option ref -> boxes spent on it. */
export type BoxUse = { box: string; held: number; used: number; picks: Record<string, number> };

/** The select boxes whose options are items or goods; a character pick cannot cover a material. */
export function selectBoxes(
  items: Record<string, { contents?: { mode: string; pick?: number; rewards: { ref?: string; amount?: number[] }[] } }>,
): SelectBox[] {
  const out: SelectBox[] = [];
  for (const [ref, entry] of Object.entries(items)) {
    const c = entry.contents;
    if (c?.mode !== 'select') continue;
    const options = (c.rewards ?? []).flatMap((r) => (r.ref ? [{ ref: r.ref, amount: r.amount?.[0] ?? 1 }] : []));
    if (options.length) out.push({ ref, pick: c.pick ?? 1, options });
  }
  return out;
}

// Each box goes to whichever option is furthest short, one box at a time, so several shortfalls fill evenly.
export function openBoxes(
  growth: GrowthData, bill: Bill, inventory: Record<string, number>,
  boxes: SelectBox[], off: Record<string, true>,
): { inventory: Record<string, number>; uses: BoxUse[] } {
  const out = { ...inventory };
  const short: Record<string, number> = {};
  for (const need of needsOf(growth, bill, inventory)) {
    if (need.kind === 'material' && need.short > 0) short[need.key] = need.short;
  }
  const uses: BoxUse[] = [];
  // Fewer options first: a narrow box should not be spent where a wide one could go.
  for (const box of [...boxes].sort((a, b) => a.options.length - b.options.length)) {
    const held = inventory[box.ref] ?? 0;
    if (!held) continue;
    const use: BoxUse = { box: box.ref, held, used: 0, picks: {} };
    uses.push(use);
    if (off[box.ref]) continue;
    for (let n = 0; n < held; n++) {
      let gained = false;
      for (let p = 0; p < box.pick; p++) {
        let best: { ref: string; amount: number } | null = null;
        for (const option of box.options) {
          if ((short[option.ref] ?? 0) > 0 && (!best || short[option.ref] > short[best.ref])) best = option;
        }
        if (!best) break;
        short[best.ref] -= best.amount;
        out[best.ref] = (out[best.ref] ?? 0) + best.amount;
        use.picks[best.ref] = (use.picks[best.ref] ?? 0) + 1;
        gained = true;
      }
      if (!gained) break;
      use.used += 1;
      out[box.ref] = (out[box.ref] ?? 0) - 1;
    }
  }
  return { inventory: out, uses };
}

const SUFFIX: Record<string, number> = { k: 1e3, m: 1e6, b: 1e9 };

/** `2.5m` / `150k` -> a number; null so a field leaves half-typed text alone. */
export function parseAmount(text: string): number | null {
  const raw = text.trim().toLowerCase().replace(/[\s,_]/g, '');
  if (!raw) return 0;
  const match = /^(\d*\.?\d*)([kmb]?)$/.exec(raw);
  if (!match || !match[1] || match[1] === '.') return null;
  const value = Number(match[1]) * (SUFFIX[match[2]] ?? 1);
  return Number.isFinite(value) ? Math.round(value) : null;
}

/** The inverse, for a field too narrow for the digits. */
export function formatAmount(value: number): string {
  if (value >= 1e6 && value % 1e5 === 0) return `${value / 1e6}m`;
  if (value >= 1e4 && value % 1e3 === 0) return `${value / 1e3}k`;
  return String(value);
}

const HARD_STAGE_NAME_KEY = 'contents_stage_list_name_conquest_zone_hard';

/** Story hard stages, capped at three runs a day. */
export function isHardStage(stage: StageEntry): boolean {
  return stage.nameKey === HARD_STAGE_NAME_KEY;
}

/** Stages that pay any growth material on repeat — the clear record's scope. */
export function farmStages(growth: GrowthData, data: StageData): StageEntry[] {
  const refs = new Set([
    ...Object.keys(growth.materials),
    ...Object.keys(growth.unit.expItems),
    ...Object.keys(growth.equipment.expItems),
  ]);
  return data.stages.filter(
    (s) => (s.rewards?.repeat ?? []).some((d) => d.ref && refs.has(d.ref)));
}

/** A pool borrows its stored balance's art, which is what the game counts against. */
export function needLabel(
  growth: GrowthData, need: Need, lang: Lang,
): { name: string; icon: string | null; grade: number | null; tier: number | null } {
  if (need.kind !== 'material') {
    const balance = need.kind === 'unitExp' ? growth.unit.pool : growth.equipment.pool;
    return {
      name: POOL_LABEL[need.kind][lang],
      icon: growth.materials[balance]?.icon ?? null,
      grade: growth.materials[balance]?.grade ?? null,
      tier: growth.materials[balance]?.tier ?? null,
    };
  }
  const material = growth.materials[need.key];
  return {
    name: gameLabel(lang, material?.name, material?.nameEn) || need.key,
    icon: material?.icon ?? null,
    grade: material?.grade ?? null,
    tier: material?.tier ?? null,
  };
}
