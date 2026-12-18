// Mirrored into `localStorage`, but the store starts empty so the exported HTML and the first client render agree.
import { createPersisted } from '@altterisk/game-hub/persist';
import type { SyncEntry } from '@altterisk/game-hub/sync';
import { create } from 'zustand';
import {
  ROUTE_MODES, applySide, atLeastCurrent, emptyPlan, withPart,
  type GearPlan, type RouteMode, type PlanPart, type UnitPlan, type UnitPlanPair,
} from '@/lib/farm';

export type FarmState = {
  /** Material ref -> how many the player holds. */
  inventory: Record<string, number>;
  /** Character code -> the current and target plan. */
  units: Record<string, UnitPlanPair>;
  /** Stage id -> stars cleared, 0 for never cleared. */
  clears: Record<string, number>;
  /** Restrict every pool to stages that can be swept. */
  sweepOnly: boolean;
  /** Whether hard stages count as a farm route. */
  hardStages: boolean;
  /** Select-box refs the simulation must not open. */
  boxOff: Record<string, true>;
  routeMode: RouteMode;
  useBoxes: boolean;
  useExchange: boolean;
  /** Planned route stage id -> the same-chapter stage farmed instead. */
  swaps: Record<string, number>;
};

type FarmStore = FarmState & {
  ready: boolean;
  setInventory: (ref: string, count: number) => void;
  /** One write for a whole recount, so a completed plan is a single update. */
  replaceInventory: (inventory: Record<string, number>) => void;
  clearInventory: () => void;
  /** Puts the unit on the farm list, keeping any plan it already carries. */
  addUnit: (code: string) => void;
  addUnits: (codes: string[]) => void;
  removeUnit: (code: string) => void;
  setListed: (code: string, listed: boolean) => void;
  setHidden: (code: string, hidden: boolean) => void;
  setPriority: (code: string, priority: boolean) => void;
  /** Lifetime memory-shop purchases, which decide the exchange rung. */
  setBought: (code: string, bought: number) => void;
  /** One write for a whole edited plan and the counts it changed. */
  commitUnit: (code: string, pair: UnitPlanPair,
               inventory?: Record<string, number>) => void;
  setPlan: (code: string, side: 'current' | 'target', patch: Partial<UnitPlan>) => void;
  setSkill: (code: string, side: 'current' | 'target', id: number, level: number) => void;
  setGear: (code: string, side: 'current' | 'target', slot: number, gear: GearPlan) => void;
  /** The inventory the target cost comes in already spent, so both land in one write. */
  completeUnit: (code: string, inventory: Record<string, number>) => void;
  /** The same for one row, with that row's values from `from`; every other row keeps its record. */
  completePart: (code: string, part: PlanPart, from: UnitPlanPair,
                 inventory: Record<string, number>) => void;
  setStars: (stageId: number, stars: number) => void;
  setStarsMany: (stageIds: number[], stars: number) => void;
  setSweepOnly: (on: boolean) => void;
  setHardStages: (on: boolean) => void;
  setBoxOff: (ref: string, off: boolean) => void;
  setRouteMode: (mode: RouteMode) => void;
  setUseBoxes: (on: boolean) => void;
  setUseExchange: (on: boolean) => void;
  setSwap: (from: number, to: number | null) => void;
};

const EMPTY: FarmState = {
  inventory: {}, units: {}, clears: {}, sweepOnly: false, hardStages: true, boxOff: {}, routeMode: 'runs',
  useBoxes: true, useExchange: true, swaps: {},
};

const stored = createPersisted<FarmState>({
  key: 'mad.farm', version: 1, empty: () => EMPTY,
  sanitize: (raw) => parse((raw && typeof raw === 'object' ? raw : {}) as Partial<FarmState>),
});

function persist(state: FarmState): void {
  stored.save({
    inventory: state.inventory,
    units: state.units,
    clears: state.clears,
    sweepOnly: state.sweepOnly,
    hardStages: state.hardStages,
    boxOff: state.boxOff,
    routeMode: state.routeMode,
    useBoxes: state.useBoxes,
    useExchange: state.useExchange,
    swaps: state.swaps,
  });
}

function save<T extends Partial<FarmState>>(state: FarmStore, patch: T): T {
  persist({ ...state, ...patch });
  return patch;
}

function withSide(
  units: FarmState['units'], code: string, side: 'current' | 'target',
  update: (plan: UnitPlan) => UnitPlan,
): FarmState['units'] {
  const pair = units[code] ?? { current: emptyPlan(), target: emptyPlan(), listed: false };
  return { ...units, [code]: applySide(pair, side, update) };
}

export const useFarm = create<FarmStore>((set) => ({
  ...EMPTY,
  ready: false,

  setInventory: (ref, count) => set((s) => save(s, {
    inventory: { ...s.inventory, [ref]: Math.max(0, Math.floor(count) || 0) },
  })),
  replaceInventory: (inventory) => set((s) => save(s, { inventory })),
  clearInventory: () => set((s) => save(s, { inventory: {} })),

  addUnit: (code) => set((s) => {
    const pair = s.units[code] ?? { current: emptyPlan(), target: emptyPlan() };
    return pair.listed ? {} : save(s, {
      units: { ...s.units, [code]: { ...pair, listed: true } },
    });
  }),
  addUnits: (codes) => set((s) => {
    const units = { ...s.units };
    for (const code of codes) {
      const pair = units[code] ?? { current: emptyPlan(), target: emptyPlan() };
      units[code] = { ...pair, listed: true };
    }
    return save(s, { units });
  }),
  removeUnit: (code) => set((s) => {
    const units = { ...s.units };
    delete units[code];
    return save(s, { units });
  }),
  setListed: (code, listed) => set((s) => {
    const pair = s.units[code];
    return pair ? save(s, { units: { ...s.units, [code]: { ...pair, listed } } }) : {};
  }),
  setHidden: (code, hidden) => set((s) => {
    const pair = s.units[code];
    return pair ? save(s, { units: { ...s.units, [code]: { ...pair, hidden } } }) : {};
  }),
  setPriority: (code, priority) => set((s) => {
    const pair = s.units[code];
    return pair ? save(s, { units: { ...s.units, [code]: { ...pair, priority } } }) : {};
  }),
  setBought: (code, bought) => set((s) => {
    const pair = s.units[code] ?? { current: emptyPlan(), target: emptyPlan() };
    return save(s, {
      units: { ...s.units, [code]: { ...pair, bought: Math.max(0, Math.floor(bought) || 0) } },
    });
  }),
  commitUnit: (code, pair, inventory) => set((s) => save(s, {
    units: { ...s.units, [code]: atLeastCurrent({ ...s.units[code], ...pair }) },
    ...(inventory ? { inventory: { ...s.inventory, ...inventory } } : {}),
  })),
  completeUnit: (code, inventory) => set((s) => {
    const pair = s.units[code];
    if (!pair) return {};
    return save(s, {
      inventory,
      units: { ...s.units, [code]: { ...pair, current: pair.target } },
    });
  }),

  completePart: (code, part, from, inventory) => set((s) => {
    const pair = s.units[code] ?? { current: emptyPlan(), target: emptyPlan() };
    return save(s, { inventory, units: { ...s.units, [code]: withPart(pair, from, part) } });
  }),

  setPlan: (code, side, patch) => set((s) => save(s, {
    units: withSide(s.units, code, side, (plan) => ({ ...plan, ...patch })),
  })),
  setSkill: (code, side, id, level) => set((s) => save(s, {
    units: withSide(s.units, code, side, (plan) => ({
      ...plan, skills: { ...plan.skills, [id]: level },
    })),
  })),
  setGear: (code, side, slot, gear) => set((s) => save(s, {
    units: withSide(s.units, code, side, (plan) => ({
      ...plan, gear: { ...plan.gear, [slot]: gear },
    })),
  })),

  setStars: (stageId, stars) => set((s) => save(s, {
    clears: { ...s.clears, [stageId]: stars },
  })),
  setStarsMany: (stageIds, stars) => set((s) => {
    const clears = { ...s.clears };
    for (const id of stageIds) clears[id] = stars;
    return save(s, { clears });
  }),

  setSweepOnly: (on) => set((s) => save(s, { sweepOnly: on })),

  setHardStages: (on) => set((s) => save(s, { hardStages: on })),
  setBoxOff: (ref, off) => set((s) => {
    const boxOff = { ...s.boxOff };
    if (off) boxOff[ref] = true; else delete boxOff[ref];
    return save(s, { boxOff });
  }),
  setRouteMode: (mode) => set((s) => save(s, { routeMode: mode })),
  setUseBoxes: (on) => set((s) => save(s, { useBoxes: on })),
  setUseExchange: (on) => set((s) => save(s, { useExchange: on })),
  setSwap: (from, to) => set((s) => {
    const swaps = { ...s.swaps };
    if (to == null || to === from) delete swaps[from]; else swaps[from] = to;
    return save(s, { swaps });
  }),
}));

function record(value: unknown): Record<string, number> {
  if (!value || typeof value !== 'object') return {};
  const out: Record<string, number> = {};
  for (const [key, n] of Object.entries(value as Record<string, unknown>)) {
    if (typeof n === 'number' && Number.isFinite(n)) out[key] = n;
  }
  return out;
}

export function parsePlan(value: unknown): UnitPlan {
  const raw = (value ?? {}) as Partial<UnitPlan>;
  const gear: Record<string, GearPlan> = {};
  for (const [slot, set_] of Object.entries(raw.gear ?? {})) {
    if (set_ && typeof set_.tier === 'number' && typeof set_.level === 'number') {
      gear[slot] = { tier: set_.tier, level: set_.level };
    }
  }
  return {
    level: typeof raw.level === 'number' ? raw.level : 1,
    ...(typeof raw.star === 'number' && raw.star > 0
      ? { star: Math.floor(raw.star) } : {}),
    skills: record(raw.skills),
    gear,
    ...(Object.keys(record(raw.infusion)).length
      ? { infusion: record(raw.infusion) } : {}),
  };
}

/** A malformed or foreign record is discarded field by field, not thrown away whole. */
function parse(doc: Partial<FarmState>): FarmState {
  const units: FarmState['units'] = {};
  for (const [code, pair] of Object.entries(doc.units ?? {})) {
    units[code] = {
      current: parsePlan(pair?.current),
      target: parsePlan(pair?.target),
      // a record written before the farm list became opt-in stays on it
      listed: pair?.listed !== false,
      ...(pair?.hidden ? { hidden: true } : {}),
      ...(pair?.priority ? { priority: true } : {}),
      ...(typeof pair?.bought === 'number' && pair.bought > 0
        ? { bought: Math.floor(pair.bought) } : {}),
    };
  }
  return {
    inventory: record(doc.inventory),
    units,
    clears: record(doc.clears),
    sweepOnly: doc.sweepOnly === true,
    hardStages: doc.hardStages !== false,
    boxOff: Object.fromEntries(Object.entries(doc.boxOff ?? {})
      .filter(([, v]) => v === true).map(([k]) => [k, true as const])),
    routeMode: ROUTE_MODES.includes(doc.routeMode as RouteMode)
      ? doc.routeMode as RouteMode : EMPTY.routeMode,
    useBoxes: doc.useBoxes !== false,
    useExchange: doc.useExchange !== false,
    swaps: Object.fromEntries(Object.entries(record(doc.swaps)).filter(([from, to]) => from !== String(to))),
  };
}

export function farmRecord(): FarmState {
  const {
    inventory, units, clears, sweepOnly, hardStages, boxOff, routeMode, useBoxes, useExchange, swaps,
  } = useFarm.getState();
  return {
    inventory, units, clears, sweepOnly, hardStages, boxOff, routeMode, useBoxes, useExchange, swaps,
  };
}

/** Replaces the whole record, as a restore would, and persists it. */
export function importFarm(doc: unknown): void {
  const next = parse((doc ?? {}) as Partial<FarmState>);
  persist(next);
  useFarm.setState({ ...next, ready: true });
}

export function restoreFarm(): void {
  useFarm.setState({ ...stored.load(), ready: true });
}

export const farmSync: SyncEntry = {
  key: stored.key, read: stored.load, write: importFarm, subscribe: (l) => useFarm.subscribe(l),
  isEmpty: (d) => JSON.stringify(d) === JSON.stringify(EMPTY),
};
