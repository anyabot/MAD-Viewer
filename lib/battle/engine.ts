import { ALLY_SLOTS, ENEMY_SLOTS } from '@/lib/battleField';
import { activeInfusion, computeStats, equipmentSlotsOf } from '@/lib/characters';
import type { CharacterData, CharacterEntry } from '@/lib/data';

export type UnitPlan = {
  code: string; star: number; level: number; skill1: number; skill2: number; burst: number;
  gear: Record<string, { tier: number; level: number }>; surface: number; deep: number; love: number;
};
export type BurstMode = 'auto' | 'timed';
// units whose burst waits for a moment in their own kit when bursts are timed
export const TIMED_UNITS = ['CH0019', 'CH0040', 'CH0057', 'CH0036'];
export type Options = { fps: number; speed: number; bursts?: BurstMode; onControl?: (wave: number, caster: string, effect: string, target: string) => void; onHit?: (caster: Unit, target: Unit, damage: number, type: number) => void };
export const DEFAULTS: Options = { fps: 60, speed: 1.3 };

export type UnitResult = { code: string; side: number; life: number; diedAt: number | null; deathWave?: number; defeatedBy?: string; damage: number; taken: number; heal: number; shield: number; cc: number; casts: number; bursts: number; burstAt?: number[] };
// `waves` is the share of HP taken off each enemy wave
export type Result = { win: boolean; timeout: boolean; seconds: number; units: UnitResult[]; waves: number[] };

type Check = [number, number, string[], number];
type Mag = [number[] | number, number[] | number, number[] | number];
type Work = { type: number; val: string; w: number; ws: number[]; team: number; pick: number; sort: number; n: number; ignore: boolean; once: boolean; id: string };
type Fly = { velocity: number; duration: number; throwing: number; start: number; reach: number; boomerangGo: number; boomerangReturn: number; halfDelay: number; chase?: number; lead?: number };
type Obj = {
  wait: number; attach: number; off: [number, number, number]; zt: number; shape: number; size: number; delay: number; cycle: number;
  count: number; rm: number; life: number; cancel: number[]; next: [number, string]; fly: Fly | null; at?: number; works: Work[];
};
type One = { def: string; to: number; rate: Mag; mul: Mag; op: number; cat: number; mt: number; mo: number; ids: string[]; force: boolean };
type Factor = { op: number; mt: number; mo: number; slot: number; ids: string[] };
type Dur = { id: string; def: string; to: number; rate: Mag; mul: Mag; time: Mag; max: number; cat: number; apply: number; every: number; dispel: boolean; force: boolean; f: Factor[] };
type Effect = { gate?: [number, number, string[]]; one?: One; dur?: Dur };
type Cast = [number, number, number, number, number, number];
type Ev = { on: string; type: number; val: string; cast: Cast | null; move?: { time: number; ease: number; x: number; z: number; zt: number; look: number; face: boolean } };
type Base = { type: number; cat: number; cd: number; data: string; alt?: { data: string; check: Check } };
type Trigger = { lv?: number; on: number; check: number; cd: number; limit: number; vals: string[]; works: { type: number; val: string; on: number; rate: number; check: Check }[] };
type Clip = { s: number; ev?: Record<string, number[]>; pause?: [number, number] };
type Steps = { condition: number; value: string[]; steps: number[] }[];
export type Body = { id: number; name: string; scale?: number; approach: number; r: number; line: number; role?: number; attr: number; faction: number; skills: string[] };
type Guest = Body & { code: string; base: number[]; per: number[]; start: string | null; repeat: string | null };
export type Foe = { code: string; body?: string; level: number; skill: number; burst: number; attr: number; stats: number[]; start: string | null; repeat: string | null; bars?: [count: number, size: number] };
export type WaveRow = { time: number; dist: number; enc: number; prep?: boolean; point: number; left: number; right: number; phases: Check[]; boss: number; foes: Foe[] };
// each goal is one star: [type, limit, unused]
export type Goal = [number, number, number];
export type BattleStage = { id: number; goals: Goal[]; waves: WaveRow[] };
export const PARTY_FIELD: Record<number, 'divisionType' | 'roleType' | 'positionType' | 'attributeType'> = { 102: 'divisionType', 104: 'roleType', 106: 'positionType', 108: 'attributeType' };
// a star that asks for at most `most` members of one division, class, position or attribute
export const partyFits = (codes: string[], [type, kind, most]: Goal, data: CharacterData) =>
  !(type in PARTY_FIELD) || codes.filter((c) => data.characters[c]?.[PARTY_FIELD[type]] === kind).length <= most;
export type Kits = {
  bodies: Record<string, Body>; patterns: Record<string, Steps>; guests: Record<string, Guest>;
  base: Record<string, Base>; data: Record<string, { clip: string; attack: boolean; events: Ev[] }>; groups: Record<string, Obj[]>;
  effects: Record<string, Effect>; passives: Record<string, { stats: { stat: number; mt: number; m: number }[]; triggers: Trigger[] }>;
  summons: Record<string, { unit: number; off: [number, number, number]; delay: number; life: number; check: Check }[]>;
  clips: Record<string, Record<string, Clip>>; body?: Record<string, Record<string, [x: number[], y: number[]]>>; const: Record<string, number>;
};

const IDLE = 0, WALK = 1, SELECT = 2, MOVE = 3, READY = 4, CAST = 5, BURST = 6, CC = 7, KNOCK = 8, DEAD = 9, APPEAR = 10, REST = 11;
const STAT = ['', 'PHYSICS_ATTACK', 'PHYSICS_DEFENSE', 'MAX_LIFE', 'ACCURACY', 'EVASION', 'PHYSICS_CRITICAL_CHANCE', 'PHYSICS_CRITICAL_DAMAGE', 'HEAL', 'WEIGHT',
  'RESIST_NORMAL_DEBUFF', 'CRITICAL_CHANCE_RESIST', 'CRITICAL_POWER_ADD_RESIST', 'HEAL_RECEIVE', 'PENETRATION', 'PENETRATION_DEFEND'];
const ATK = 1, DEF = 2, HP = 3, ACC = 4, EVA = 5, CRIT = 6, CDMG = 7, HEAL = 8, WEIGHT = 9, RES = 10, CRES = 11, CDRES = 12, RECV = 13, PEN = 14, PENRES = 15;
// stat scale type -> stat; 4xx reads the live value even in a lasting state
const SCALE: Record<number, number> = {
  201: ATK, 202: DEF, 203: HP, 205: CRIT, 206: CDMG, 207: ACC, 208: EVA, 209: HEAL, 301: ATK, 303: DEF, 305: CRIT, 307: CDMG,
  312: CRES, 313: CDRES, 314: RECV, 315: RES, 316: PEN, 317: PENRES, 401: ATK, 409: HEAL,
};
const BUFF: Record<number, [number, 1 | -1]> = {
  100: [ATK, 1], 101: [DEF, 1], 102: [CRIT, 1], 103: [CDMG, 1], 104: [EVA, 1], 105: [ACC, 1], 106: [HEAL, 1], 107: [HP, 1], 108: [WEIGHT, 1], 109: [RES, 1],
  110: [PEN, 1], 111: [PENRES, 1], 112: [CRES, 1], 113: [CDRES, 1], 114: [RECV, 1],
  200: [ATK, -1], 201: [DEF, -1], 202: [CRIT, -1], 203: [CDMG, -1], 204: [EVA, -1], 205: [ACC, -1], 206: [HEAL, -1], 207: [RES, -1],
  208: [PEN, -1], 209: [PENRES, -1], 210: [CRES, -1], 211: [CDRES, -1], 212: [RECV, -1],
};
const STRONG: Record<number, number> = { 1: 3, 3: 2, 2: 4, 4: 1 };
const CC_HARD = new Set([302, 303, 305, 306, 307]);
const BURST_BLOCK = [301, 302, 303, 304, 306, 307];
const SHIELD = 1, REDUCE = 115, LINK = 116, CHARM = 301, SILENCE = 304, FEAR = 302, IMMUNE = 400, DOT = 500, HOT = 501;
const MOVE_SPEED = 15, FEAR_SPEED = 3, KNOCK_SPEED = 5, BOUND = 15, HALF_GAP = 5;
const ENCOUNTER = 10, GROGGY = 307, DASH_RATE = 0.5, FINISH_WAIT = 5;
// units lean back with the 18 degree battle camera, so a body point sits behind the feet
const LEAN = Math.sin((18 * Math.PI) / 180), UNIT_SCALE = 0.35, BODY_HEIGHT = 310;
// the walk-in runs at a steady 60 fps
const WALK_FRAME = 1 / 60;
// ease curves the move rows use; the rest are linear
const EASE: Record<number, (p: number) => number> = {
  7: (p) => p ** 4, 20: (p) => Math.sqrt(1 - (1 - p) ** 2),
  21: (p) => (p < 0.5 ? (1 - Math.sqrt(1 - (2 * p) ** 2)) / 2 : (Math.sqrt(1 - (2 - 2 * p) ** 2) + 1) / 2),
};
const WAVE_PAUSE = 1;

type State = { row: Dur; caster: Unit; left: number; stacks: number; vals: number[]; pool: number; tick: number; lv: number; gone: boolean };
type Hits = Map<string, Set<Unit>>;
type Node = {
  o: Obj; caster: Unit; main: Unit; look: number; wait: number; t: number; rep: number; n: number; ended: number; arriveAt: number; arrived: boolean;
  x: number; z: number; fx: number; fz: number; dead: boolean; lv: number; type: number; hit: Hits; moving: boolean; fresh: boolean;
};
type Running = {
  id: string; clip: string; type: number; lv: number; seconds: number; t: number; i: number; list: { at: number; ev: Ev }[]; pause?: [number, number];
  saved: [number, number]; hit: Hits;
};
type Armed = { trig: Trigger; cd: number; n: number };
type Pattern = { condition: number; conditionValue: string[]; ids: string[] };
export type Unit = {
  code: string; side: 1 | -1; summon: Unit | null; kind: number;
  base: number[]; passive: number[]; stat: number[]; rate: Record<number, number>; life: number; maxLife: number;
  level: number; attr: number; faction: number; approach: number; r: number; line: number; role: number;
  x: number; z: number; slot: number; home: number; look: 1 | -1; state: number; wait: number; run: Running | null; ready: string | null;
  states: State[]; armed: Armed[]; skills: Map<number, string>; skillLv: Record<number, number>; opening: Pattern[]; loops: Pattern[];
  open: string[] | null; loop: number; step: number; burstCd: number; burstId: string | null; pending: boolean;
  slide: { fx: number; fz: number; tx: number; tz: number; t: number; d: number; face: number; ease?: (p: number) => number } | null; ko: number; kq: number[];
  has: Uint8Array; hidden: boolean; shielded: boolean; linked: State | null; zero: Unit | null; bar: number; expire: number; pets: Unit[]; out: UnitResult;
};
type Blank = Omit<Unit, 'out' | 'states' | 'stat' | 'has' | 'hidden' | 'shielded' | 'armed' | 'pets'> & { triggers: Trigger[] };

const grow = (m: Mag, lv: number, period: number, slot: number) => {
  const at = (v: number[] | number) => (Array.isArray(v) ? v[slot] ?? 0 : slot ? 0 : v);
  return at(m[0]) + at(m[1]) * (lv - 1) + (period ? at(m[2]) * Math.floor((lv - 1) / period) : 0);
};
const periodOf = (type: number) => (type === 12 ? 2 : type >= 2 && type <= 11 ? 3 : 0);

function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function compare(a: number, op: number, b: number): boolean {
  switch (op) {
    case 1: return a > b; case 2: return a < b; case 3: return Math.abs(a - b) < 1e-9; case 4: return a >= b; case 5: return a <= b;
    default: return true;
  }
}

const SPECIAL: Record<string, number> = { NORMAL_ATTACK_DAMAGE_RATE: 1, SKILL_01_DAMAGE_RATE: 2, SKILL_02_DAMAGE_RATE: 3, SPECIAL_SKILL_DAMAGE_RATE: 12 };

function blank(entry: CharacterEntry, code: string, plan: UnitPlan, side: 1 | -1, data: CharacterData, kits: Kits, summon: boolean): Blank {
  const equipment = summon ? [] : equipmentSlotsOf(entry, data.equipment).flatMap((slot) => {
    const worn = plan.gear[String(slot.type)];
    const tier = worn && (slot.tiers ?? []).find((t) => t.tier === worn.tier);
    return tier ? [{ type: slot.type, tier: tier.tier, level: Math.min(worn.level, tier.maxLevel) }] : [];
  });
  const infusion = { surface: plan.surface, deep: plan.deep };
  const rows = computeStats(entry, data, {
    level: plan.level, star: plan.star, love: summon ? 0 : plan.love, equipment, ...(summon ? {} : { infusion }),
  });
  const base = new Array(16).fill(0);
  for (const r of rows) { const i = STAT.indexOf(r.stat); if (i > 0) base[i] = r.total; }
  if (!base[RECV]) base[RECV] = 1;
  if (!base[WEIGHT]) base[WEIGHT] = 1;
  const rate: Record<number, number> = {};
  if (!summon) {
    const add: Record<number, number> = {}; const mul: Record<number, number> = {};
    for (const node of activeInfusion(entry, infusion, plan.star)) {
      for (const b of node.bonuses) {
        const type = SPECIAL[b.stat ?? ''];
        if (!type) continue;
        const into = b.calc === 'MULTIPLICATION' ? mul : add;
        into[type] = (into[type] ?? 0) + b.value;
      }
    }
    for (const t of [1, 2, 3, 12]) rate[t] = Math.max(0, (1 + (add[t] ?? 0)) * (1 + (mul[t] ?? 0)));
  }
  const set = data.skillSets[String(entry.skillSetGroup)] ?? {};
  const ids = (set[String(plan.star)] ?? set['5'] ?? []).map(String).filter((id) => kits.base[id]);
  const skills = new Map<number, string>();
  const passive = new Array(16).fill(0);
  const triggers: Trigger[] = [];
  const skillLv: Record<number, number> = {};
  for (const id of ids) {
    const b = kits.base[id];
    const cap = data.skills[id]?.maxLevel ?? 1;
    const want = b.cat === 3 ? plan.burst : b.cat !== 2 ? 1 : b.type === 2 ? plan.skill1 : plan.skill2;
    if (b.cat !== 4) { skills.set(b.type, id); skillLv[b.type] = Math.max(1, Math.min(cap, summon ? 1 : want)); continue; }
    const p = kits.passives[b.data];
    for (const s of p?.stats ?? []) passive[s.stat] += s.m * (base[SCALE[s.mt]] ?? 0);
    triggers.push(...(p?.triggers ?? []));
  }
  const patterns = (list: NonNullable<CharacterEntry['battlePatterns']>['start']): Pattern[] => [...(list ?? [])].sort((a, b) => a.order - b.order)
    .map((p) => ({ condition: p.condition, conditionValue: (p.conditionValue ?? []).map(String), ids: p.steps.map(String).filter((id) => kits.base[id]) }))
    .filter((p) => p.ids.length);
  const burstId = skills.get(12) ?? null;
  return {
    code, side, summon: null, kind: summon ? 3 : 1, base, passive, rate, life: 0, maxLife: 0,
    level: plan.level, attr: entry.attributeType ?? 0, faction: entry.factionType ?? 0, approach: entry.approach ?? 10, r: entry.hitRadius ?? 0.5,
    line: entry.positionType ?? 1, role: entry.roleType ?? 0, x: 0, z: 0, slot: 0, home: 0, look: side, state: WALK, wait: 0, run: null, ready: null, skills, skillLv,
    opening: patterns(entry.battlePatterns?.start), loops: patterns(entry.battlePatterns?.repeat), open: null, loop: -1, step: 0,
    burstCd: burstId ? kits.base[burstId].cd : Infinity, burstId, pending: false, slide: null, ko: 0, kq: [], linked: null, zero: null, bar: 0, expire: Infinity, triggers,
  };
}

function reached(kits: Kits, group: string, seen: Set<string>, out: Effect[]) {
  if (seen.has(group)) return;
  seen.add(group);
  for (const o of kits.groups[group] ?? []) {
    for (const w of o.works) { if (kits.effects[w.val]) out.push(kits.effects[w.val]); if (kits.groups[w.val]) reached(kits, w.val, seen, out); }
    if (kits.groups[o.next[1]]) reached(kits, o.next[1], seen, out);
  }
}
const CONTROL = new Set([CHARM, ...CC_HARD]);
// a unit whose opening rotation lands crowd control with no condition attached
export function opensWithControl(code: string, data: CharacterData, kits: Kits): boolean {
  const steps = (data.characters[code]?.battlePatterns?.start ?? []).flatMap((p) => p.steps.map(String));
  return steps.some((id) => {
    const b = kits.base[id];
    if (!b) return false;
    const out: Effect[] = [];
    for (const ev of kits.data[b.data]?.events ?? []) reached(kits, ev.val, new Set(), out);
    return out.some((e) => !e.gate && ((e.dur?.cat === 3 && e.dur.f.some((f) => CONTROL.has(f.op))) || e.one?.op === 1000));
  });
}
// every enemy of the first wave shrugs off crowd control from the start
export function openingImmune(stage: Pick<BattleStage, 'waves'>, kits: Kits): boolean {
  const proof = (body: string) => (kits.bodies[body]?.skills ?? []).some((id) => {
    const b = kits.base[id];
    if (b?.cat !== 4) return false;
    const out: Effect[] = [];
    for (const t of kits.passives[b.data]?.triggers ?? []) for (const w of t.works) { if (kits.effects[w.val]) out.push(kits.effects[w.val]); reached(kits, w.val, new Set(), out); }
    return out.some((e) => e.dur?.f.some((f) => (f.op === 402 || f.op === 404) && f.ids.includes('3')));
  });
  const first = stage.waves[0]?.foes ?? [];
  return first.length > 0 && first.every((f) => proof(f.body ?? f.code));
}

export type Matchup = { left: Blank[]; right: Blank[]; opts: Options; kits: Kits; data: CharacterData; plans: Map<string, UnitPlan>; waves: { row: WaveRow; foes: Blank[] }[] };

export function usable(code: string, data: CharacterData, kits: Kits): boolean {
  const e = data.characters[code];
  return code.startsWith('CH') && !!e?.baseStats && !e.unreleased && !!kits.clips[code] && !!e.battlePatterns?.repeat?.length;
}

// the waves are fought one after another
export function prepareStage(left: UnitPlan[], stage: Pick<BattleStage, 'waves'>, data: CharacterData, kits: Kits, options: Partial<Options> = {}): Matchup {
  const opts = { ...DEFAULTS, ...options };
  const plans = new Map<string, UnitPlan>();
  const waves = stage.waves.map((row) => {
    const bodies = row.foes.map((f) => kits.bodies[f.body ?? f.code]);
    const seen: Record<number, number> = {};
    const foes = row.foes.map((f, i) => ({ f, body: bodies[i] })).sort((a, b) => a.body.approach - b.body.approach || a.body.id - b.body.id).map(({ f, body }) => {
      const u = foeBlank({ ...body, code: f.code }, f.bars ? f.stats.map((v, i) => (i === HP ? f.bars![0] * f.bars![1] : v)) : f.stats, f.level, f.skill, f.attr, f.start, f.repeat, kits, 2);
      u.bar = f.bars?.[1] ?? 0;
      const n = bodies.filter((o) => o.line === body.line).length as 1 | 2 | 3 | 4 | 5;
      const k = seen[body.line] ?? 0;
      seen[body.line] = k + 1;
      [u.x, u.z] = ENEMY_SLOTS[body.line as 1 | 2 | 3][n][k];
      return u;
    });
    return { row, foes };
  });
  return { left: lineUp(left, 1, data, kits, plans), right: waves[0].foes, opts, kits, data, plans, waves };
}

export type Augment = { name: string; desc: string; rarity: number; tags: string[]; passives: string[]; start: string | null; repeat: string | null; target: number; cond: number; value: number; join: number };
export type ArchiveStage = { id: number; group: number; score: number; waveRate: number[]; time: number; offset: number; waves: WaveRow[] };
export type ArchiveSeason = { id: number; support: string[]; start: number; minimum: number[]; paths: Record<string, { type: number; ids: number[] }[]>; pools: Record<string, number[]> };
export type Archive = { stages: ArchiveStage[]; augments: Record<string, Augment>; seasons: ArchiveSeason[] };

// Infinity Archive: each Game Pack's passives run at level 1 on the party members or enemies it names, and may replace a unit's patterns
export function prepareArchive(left: UnitPlan[], stage: Pick<BattleStage, 'waves'>, packs: Augment[], data: CharacterData, kits: Kits, options: Partial<Options> = {}): Matchup {
  const m = prepareStage(left, stage, data, kits, options);
  const idOf = (u: Blank) => data.characters[u.code]?.id ?? kits.bodies[u.code]?.id ?? 0;
  const fits = (a: Augment, mine: boolean, u: Blank) => a.target === (mine ? 3 : 2)
    && (a.cond === 0 || (a.cond === 16 && a.value === u.line) || (a.cond === 17 && a.value === idOf(u)));
  const equip = (u: Blank, mine: boolean) => {
    for (const a of packs) {
      if (!fits(a, mine, u)) continue;
      for (const pid of a.passives) {
        const p = kits.passives[pid];
        if (!p) continue;
        u.passive = [...u.passive];
        for (const x of p.stats) u.passive[x.stat] += x.m * (u.base[SCALE[x.mt]] ?? 0);
        u.triggers = [...u.triggers, ...p.triggers.map((t) => ({ ...t, lv: 1 }))];
      }
      const steps = (id: string | null): Pattern[] | null => (id ? (kits.patterns[id] ?? [])
        .map((x) => ({ condition: x.condition, conditionValue: x.value, ids: x.steps.flatMap((t) => u.skills.get(t) ?? []) })).filter((x) => x.ids.length) : null);
      u.opening = steps(a.start) ?? u.opening;
      u.loops = steps(a.repeat) ?? u.loops;
    }
  };
  for (const u of m.left) equip(u, true);
  for (const w of m.waves ?? []) for (const u of w.foes) equip(u, false);
  return m;
}

function foeBlank(body: Body & { code: string }, stats: number[], level: number, skill: number, attr: number, start: string | null, repeat: string | null, kits: Kits, kind: number): Blank {
  const base = [...stats];
  const skills = new Map<number, string>();
  const skillLv: Record<number, number> = {};
  const passive = new Array(16).fill(0);
  const triggers: Trigger[] = [];
  for (const id of body.skills) {
    const b = kits.base[id];
    skillLv[b.type] = Math.max(1, skill);
    if (b.cat !== 4) { skills.set(b.type, id); continue; }
    const p = kits.passives[b.data];
    for (const x of p?.stats ?? []) passive[x.stat] += x.m * (base[SCALE[x.mt]] ?? 0);
    triggers.push(...(p?.triggers ?? []));
  }
  const patterns = (id: string | null): Pattern[] => (id ? kits.patterns[id] ?? [] : [])
    .map((x) => ({ condition: x.condition, conditionValue: x.value, ids: x.steps.flatMap((t) => skills.get(t) ?? []) })).filter((x) => x.ids.length);
  return {
    code: body.code, side: -1, summon: null, kind, base, passive, rate: {}, life: 0, maxLife: 0, level, attr: attr || body.attr, faction: body.faction, approach: body.approach, r: body.r,
    line: body.line, role: body.role ?? 0, x: 0, z: 0, slot: 0, home: 0, look: -1, state: IDLE, wait: 0, run: null, ready: null, skills, skillLv, opening: patterns(start), loops: patterns(repeat),
    open: null, loop: -1, step: 0, burstCd: Infinity, burstId: null, pending: false, slide: null, ko: 0, kq: [], linked: null, zero: null, bar: 0, expire: Infinity, triggers,
  };
}

const built = new Map<string, Blank>();
const timelines = new Map<string, { at: number; ev: Ev }[]>();
function timeline(key: string, events: Ev[], clip: Clip) {
  let list = timelines.get(key);
  if (list) return list;
  // the n-th animation event of a name fires the n-th row listening to that name
  const nth: Record<string, number> = {};
  list = events.flatMap((ev) => {
    const k = nth[ev.on] ?? 0;
    nth[ev.on] = k + 1;
    const at = clip.ev?.[ev.on]?.[k];
    return at === undefined ? [] : [{ at, ev }];
  }).sort((x, y) => x.at - y.at);
  timelines.set(key, list);
  return list;
}
function lineUp(list: UnitPlan[], side: 1 | -1, data: CharacterData, kits: Kits, plans: Map<string, UnitPlan>): Blank[] {
    const order = [...list].sort((a, b) => (data.characters[a.code].approach ?? 0) - (data.characters[b.code].approach ?? 0)
      || (data.characters[a.code].id ?? 0) - (data.characters[b.code].id ?? 0));
    const table = side === 1 ? ALLY_SLOTS : ENEMY_SLOTS;
    const seen: Record<number, number> = {};
    return order.map((plan) => {
      const key = `${side}|${JSON.stringify(plan)}`;
      let made = built.get(key);
      if (!made) { if (built.size > 3000) built.clear(); made = blank(data.characters[plan.code], plan.code, plan, side, data, kits, false); built.set(key, made); }
      const u = { ...made };
      const line = u.line as 1 | 2 | 3;
      const n = order.filter((p) => (data.characters[p.code].positionType ?? 1) === line).length as 1 | 2 | 3 | 4 | 5;
      const k = seen[line] ?? 0;
      seen[line] = k + 1;
      [u.x, u.z] = table[line][n][k];
      u.slot = Math.abs(u.x);
      u.home = u.z;
      u.x -= side * HALF_GAP;
      plans.set(`${side}${plan.code}`, plan);
      return u;
    });
}

export function fight(m: Matchup, seed: number): Result {
  const { kits, data, opts } = m;
  const C = kits.const;
  const rand = rng(seed);
  const frame = opts.speed / opts.fps;
  let dt = frame;
  const units: Unit[] = [];
  let nodes: Node[] = [];
  let clock = 0;
  let playing = false;
  let holding = false;
  let freeze = 0;
  let owner: Unit | null = null;
  let depth = 0;
  const teamCd = [0, 0, 0];
  let lo = -BOUND; let hi = BOUND;
  let phase = 0;
  const heard = new Set<number>();

  function enter(b: Blank): Unit {
    const { triggers, ...rest } = b;
    const u: Unit = {
      ...rest, base: [...b.base], stat: [...b.base], states: [], has: new Uint8Array(502), hidden: false, shielded: false, pets: [], armed: triggers.map((trig) => ({ trig, cd: 0, n: 0 })),
      out: { code: b.code, side: b.side, life: 1, diedAt: null, damage: 0, taken: 0, heal: 0, shield: 0, cc: 0, casts: 0, bursts: 0, burstAt: [] },
    };
    refresh(u);
    u.maxLife = u.stat[HP];
    u.life = u.maxLife;
    units.push(u);
    for (const a of u.armed) heard.add(a.trig.on);
    return u;
  }
  // own stat + lasting states + passive, all additive; slot 0 holds damage reduction
  function refresh(u: Unit) {
    for (let i = 1; i < 16; i += 1) u.stat[i] = u.base[i] + u.passive[i];
    u.has.fill(0);
    u.hidden = false;
    u.shielded = false;
    let reduce = 0;
    for (const s of u.states) {
      for (let k = 0; k < s.row.f.length; k += 1) {
        const f = s.row.f[k];
        if (f.op < 502) u.has[f.op] = 1;
        else if (f.op === 9990) u.hidden = true;
        else if (f.op === 9991) u.shielded = true;
        const b = BUFF[f.op];
        if (b) u.stat[b[0]] += b[1] * s.vals[k] * s.stacks;
        else if (f.op === REDUCE) reduce += s.vals[k] * s.stacks;
      }
    }
    u.stat[0] = reduce;
    if (u.maxLife && Math.abs(u.stat[HP] - u.maxLife) > 1e-6) {
      const up = u.stat[HP] - u.maxLife;
      u.maxLife = u.stat[HP];
      u.life = Math.min(u.maxLife, up > 0 ? u.life + up : u.life);
    }
  }
  const flag = (u: Unit, op: number) => u.has[op] === 1;
  const alive = (u: Unit) => u.state !== DEAD;
  const hp = (u: Unit) => Math.min(1, Math.max(0, u.life / u.maxLife));
  const stacks = (u: Unit, def: string) => { let n = 0; for (const s of u.states) if (s.row.def === def) n += s.stacks; return n; };

  // targeting: a charmed unit's enemies are its own team
  const belongs = (u: Unit, t: Unit, team: number): boolean => {
    if (team === 1) return t === u;
    if (flag(u, CHARM)) return t.side === u.side && t !== u;
    if (team === 5) return true;
    return team === 2 ? t.side !== u.side : team === 3 ? t.side === u.side : team === 4 ? t.side === u.side && t !== u : false;
  };
  // unlike a cast, a hitbox of a charmed unit counts the unit itself as its enemy
  const struck = (u: Unit, t: Unit, team: number): boolean => {
    if (team === 1) return t === u;
    const mine = t.side === u.side;
    const charmed = flag(u, CHARM);
    return team === 2 ? mine === charmed : team === 3 ? mine : team === 4 ? mine && t !== u : team === 5 ? mine || !charmed : false;
  };
  function order(list: Unit[], sort: number, x: number): Unit[] {
    if (!sort || list.length < 2) return list;
    if (sort === 99) {
      const a = [...list];
      for (let i = a.length - 1; i > 0; i -= 1) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
      return a;
    }
    const key = (t: Unit): number => {
      switch (sort) {
        case 1: return Math.abs(t.x - x); case 2: return -Math.abs(t.x - x); case 3: return hp(t); case 4: return -hp(t);
        case 5: return t.stat[ATK]; case 6: return -t.stat[ATK]; case 9: return t.stat[DEF]; case 10: return -t.stat[DEF];
        case 13: return t.stat[CRIT]; case 14: return -t.stat[CRIT]; default: return 0;
      }
    };
    return [...list].sort((a, b) => key(a) - key(b));
  }
  const pickUp = (list: Unit[], pick: number, n: number): Unit[] => {
    if (pick === 1) return list.slice(0, n);
    if (pick === 2) return list.length ? [list[Math.min(list.length - 1, n)]] : [];
    return list;
  };
  function findTargets(u: Unit, c: Cast | null): Unit[] {
    if (!c || c[0] === 1) return [u];
    let list = units.filter((t) => alive(t) && belongs(u, t, c[0]) && !t.hidden);
    if (c[1] === 1) list = list.filter((t) => (t.x - u.x) * u.look >= -1e-9 && Math.abs(t.x - u.x) - t.r <= c[2] + 0.001);
    else if (c[1] === 2) list = list.filter((t) => Math.hypot(t.x - u.x, t.z - u.z) - t.r <= c[2]);
    return pickUp(order(list, c[4], u.x), c[3], c[5]);
  }
  function nearest(u: Unit): Unit | null {
    let best: Unit | null = null;
    let d = Infinity;
    for (const t of units) {
      if (t === u || !alive(t) || !belongs(u, t, 2) || t.hidden) continue;
      const g = Math.abs(t.x - u.x);
      if (g < d) { d = g; best = t; }
    }
    return best;
  }

  // ---- conditions
  function passes(who: Unit, check: Check): boolean {
    const [, cond, vals, op] = check;
    if (cond === 1) return compare(hp(who) * 100, op, Number(vals[0]));
    if (cond === 2) return compare(who.states.reduce((n, s) => n + (String(s.row.cat) === vals[0] ? s.stacks : 0), 0), op, Number(vals[1]) || 0);
    if (cond === 3) return compare(stacks(who, vals[0]), op, Number(vals[1]) || 0);
    return true;
  }
  function gateOpen(g: NonNullable<Effect['gate']>, caster: Unit, target: Unit): boolean {
    const who = g[1] === 1 ? caster : target;
    const v = g[2].filter((x) => x && x !== '0');
    const n = Number(g[2][1]) || 0;
    switch (g[0]) {
      case 1: return hp(who) >= Number(g[2][0]); case 2: return hp(who) <= Number(g[2][0]);
      case 3: return hp(who) > Number(g[2][0]); case 4: return hp(who) < Number(g[2][0]);
      case 5: return v.every((d) => stacks(who, d) > 0); case 6: return v.every((d) => stacks(who, d) === 0);
      case 7: return stacks(who, g[2][0]) === n; case 8: return stacks(who, g[2][0]) !== n;
      case 9: return who.states.some((s) => v.includes(String(s.row.cat))); case 10: return !who.states.some((s) => v.includes(String(s.row.cat)));
      case 11: return caster.attr === target.attr; case 12: return caster.attr !== target.attr;
      case 13: return v.some((d) => stacks(who, d) > 0); case 14: return v.some((d) => stacks(who, d) === 0);
      case 15: return stacks(who, g[2][0]) >= n;
      case 16: return v.includes(String(who.line));
      case 17: return v.includes(String(data.characters[who.code]?.id ?? kits.bodies[who.code]?.id)); case 18: return v.includes(String(who.faction));
      case 21: return v.includes(String(who.role));
      default: return true;
    }
  }

  // ---- passive triggers
  function publish(on: number, target: Unit | null, instigator: Unit | null, value?: string) {
    if (depth > 12 || !heard.has(on)) return;
    depth += 1;
    for (let i = 0, n = units.length; i < n; i += 1) {
      const u = units[i];
      if (!u.armed.length || (!alive(u) && u !== target)) continue;
      for (const a of u.armed) {
        const t = a.trig;
        if (t.on !== on) continue;
        if (value !== undefined && t.vals.length && !t.vals.includes(value)) continue;
        if (target && !(t.check === 1 ? target === u : t.check === 2 ? target.side !== u.side : t.check === 3 ? target.side === u.side
          : t.check === 4 ? target.side === u.side && target !== u : t.check === 5)) continue;
        if (a.cd <= 0) attempt(u, a, target, instigator);
      }
    }
    depth -= 1;
  }
  function attempt(u: Unit, a: Armed, target: Unit | null, instigator: Unit | null) {
    const t = a.trig;
    if (t.limit > 0 && a.n >= t.limit) return;
    let ran = false;
    for (const w of t.works) {
      const who = w.check[0] === 7 ? target : w.check[0] === 8 ? instigator : u;
      if (w.check[1] && (!who || !passes(who, w.check))) continue; if (w.rate < 1 && rand() >= w.rate) continue;
      ran = true;
      if (w.type === 1) { cutIn(u); continue; }
      const to = w.on === 2 ? target : w.on === 3 ? instigator : u;
      if (w.type === 2 && to) spawnGroup(w.val, u, to, t.lv ?? u.skillLv[13] ?? 1, 13, new Map());
    }
    if (ran) { a.n += 1; a.cd = t.cd; }
  }

  // hitboxes: where a projectile aimed at the body comes down, relative to the feet
  function bodyOf(u: Unit): [number, number] {
    const clips = kits.body?.[u.code];
    const name = u.run?.clip ?? (u.state === CC ? '00_stun' : u.state === KNOCK ? '00_damage_loop' : u.state === MOVE || u.state === WALK ? '00_run' : '00_idle');
    const xy = clips?.[name] ?? clips?.['00_idle'];
    const scale = (kits.bodies[u.code]?.scale ?? UNIT_SCALE) / 100;
    if (!xy) return [0, BODY_HEIGHT * scale * LEAN];
    const n = xy[1].length;
    const k = u.run ? Math.min(n - 1, Math.floor(u.run.t * 10)) : Math.floor(clock * 10) % n;
    return [xy[0][k] * scale * u.look, xy[1][k] * scale * LEAN];
  }
  function spawnGroup(gid: string, caster: Unit, main: Unit, lv: number, type: number, hit: Hits, at?: [number, number]) {
    for (const o of kits.groups[gid] ?? []) {
      let [tx, tz] = at ?? [main.x, main.z];
      const f = o.fly;
      const thrown = !!f && f.start >= 1;
      if (!at && (thrown ? f!.reach === 2 : o.at && o.attach !== 1)) { const [bx, bz] = bodyOf(main); tx += bx; tz += bz; }
      let arriveAt = 0;
      if (f && f.throwing === 4) {
        const rest = Math.max(0, f.duration - Math.max(0, f.halfDelay));
        arriveAt = f.boomerangGo > 0 ? f.boomerangGo : f.boomerangReturn > 0 ? Math.max(0, rest - f.boomerangReturn) : rest * 0.5;
      } else if (f?.chase) arriveAt = f.chase;
      else if (f && f.duration > 0) arriveAt = f.duration;
      else if (f && f.velocity > 0 && thrown) arriveAt = Math.hypot(tx - caster.x, tz - caster.z) / f.velocity;
      nodes.push({
        o, caster, main, look: caster.look, wait: o.wait, t: 0, rep: 0, n: 0, ended: 0, arriveAt, arrived: false, x: tx, z: tz,
        fx: caster.x + caster.look * (f?.lead ?? 0), fz: caster.z, dead: false, lv, type, hit, moving: thrown && o.works.length > 0, fresh: true,
      });
    }
  }
  function centre(n: Node): [number, number] {
    const { o } = n;
    let { x, z } = n;
    if (o.fly?.chase) { x = n.fx; z = n.fz; } else if (n.moving) {
      const f = o.fly!;
      const go = Math.max(1e-6, n.arriveAt);
      const hang = f.throwing === 4 ? Math.max(0, f.halfDelay) : 0;
      const p = n.t <= go ? n.t / go : f.throwing !== 4 || n.t <= go + hang ? 1
        : Math.max(0, 1 - (n.t - go - hang) / Math.max(1e-6, f.boomerangReturn || go));
      x = n.fx + (n.x - n.fx) * p;
      z = n.fz + (n.z - n.fz) * p;
    } else if (o.attach === 1 && alive(n.main)) { x = n.main.x; z = n.main.z; n.x = x; n.z = z; }
    if (o.off[0] === 1) x += n.look * o.off[1]; else if (o.off[0] === 2) x -= n.look * o.off[1];
    return [x, (o.zt === 2 ? 0 : z) + o.off[2]];
  }
  function detect(n: Node, k: number) {
    const { o, caster, main } = n;
    const [x, z] = centre(n);
    const inside = units.filter((t) => alive(t) && (o.shape === 1 ? Math.abs(t.x - x) - t.r <= o.size * 0.5 + 0.001
      : o.shape === 2 ? Math.hypot(t.x - x, t.z - z) - t.r <= o.size : true));
    for (const w of o.works) {
      const weight = (w.w * (w.ws[k] ?? 0)) / 100;
      let list = w.team === 10 ? inside.filter((t) => t === main) : inside.filter((t) => struck(caster, t, w.team));
      if (!w.ignore) list = list.filter((t) => !t.shielded);
      list = pickUp(order(list, w.sort, x), w.pick, w.n);
      if (w.once) {
        const seen = n.hit.get(w.id) ?? new Set<Unit>();
        n.hit.set(w.id, seen);
        list = list.filter((t) => !seen.has(t));
        for (const t of list) seen.add(t);
      }
      for (const t of list) {
        if (w.type !== 1) spawnGroup(w.val, caster, t, n.lv, n.type, n.hit);
        else if (weight >= 1) give(w.val, caster, t, weight / 100, n.lv, n.type);
      }
    }
  }
  function tickNode(n: Node) {
    const { o } = n;
    if (n.wait > 0) { n.wait -= dt; if (n.wait > 1e-9) return; }
    const done = o.count > 0 && n.n >= o.count;
    if (n.fresh) n.fresh = false;
    else { n.t += dt; if (done) n.ended += dt; else if (n.t >= o.delay) n.rep += dt; }
    // a step toward the living target each frame; the field ends before the hit check once its time is up
    if (o.fly?.chase) {
      if (alive(n.main)) {
        const gap = Math.hypot(n.main.x - n.fx, n.main.z - n.fz);
        const step = Math.min(gap, o.fly.velocity * dt);
        if (gap > 1e-9) { n.fx += ((n.main.x - n.fx) * step) / gap; n.fz += ((n.main.z - n.fz) * step) / gap; }
      }
      if (n.t >= o.fly.chase) { n.dead = true; if (o.next[0] === 3) spawnGroup(o.next[1], n.caster, n.main, n.lv, n.type, n.hit, [n.fx, n.fz]); return; }
    }
    if (o.works.length && !done && n.t >= o.delay && (n.n < 1 || o.cycle <= 0 || n.rep > o.cycle)) {
      if (n.n >= 1) n.rep -= o.cycle;
      const k = o.count === 0 ? 0 : n.n;
      n.n += 1;
      detect(n, k);
    }
    if (!n.arrived && (!o.fly || n.t >= n.arriveAt)) {
      n.arrived = true;
      if (o.next[0] === 3) spawnGroup(o.next[1], n.caster, n.main, n.lv, n.type, n.hit, [n.x, n.z]);
    }
    if (o.rm === 2) n.dead = n.t >= o.life;
    else if (o.rm === 5) n.dead = n.arrived && (!o.works.length || o.count === 0 || n.n >= o.count);
    else n.dead = !o.works.length ? n.arrived : o.count > 0 ? n.n >= o.count : n.t >= Math.max(o.life, 0.3);
    if (n.dead && o.next[0] === 4) spawnGroup(o.next[1], n.caster, n.main, n.lv, n.type, n.hit, [n.x, n.z]);
  }
  const cancelNodes = (u: Unit, why: number) => { for (const n of nodes) if (n.caster === u && n.o.cancel.includes(why)) n.dead = true; };

  // ---- effects
  function give(id: string, caster: Unit, target: Unit, weight: number, lv: number, type: number) {
    const e = kits.effects[id];
    if (!e || !alive(target) || (e.gate && !gateOpen(e.gate, caster, target))) return;
    if (e.one) instant(e.one, caster, e.one.to === 1 ? caster : target, weight, lv, type);
    else if (e.dur) lasting(e.dur, caster, e.dur.to === 1 ? caster : target, lv, type);
  }
  function scaleOf(mt: number, who: Unit, live: boolean): number {
    if (!mt) return 1;
    if (mt === 204) return who.life;
    const s = SCALE[mt];
    return s ? (live || mt >= 400 ? who.stat[s] : who.base[s]) : 0;
  }
  function instant(o: One, caster: Unit, to: Unit, weight: number, lv: number, type: number) {
    if (!alive(to)) return;
    if ((to.has[403] || to.has[404]) && to.states.some((s) => s.row.f.some((f) => (f.op === 403 && f.ids.includes(o.def)) || (f.op === 404 && f.ids.includes(String(o.cat)))))) return;
    const p = periodOf(type);
    let rate = grow(o.rate, lv, p, 0);
    if (o.cat === 3) rate *= 1 - to.stat[RES];
    if (rate < 1 && rand() >= rate) return;
    const m0 = grow(o.mul, lv, p, 0);
    const value = m0 * scaleOf(o.mt, o.mo === 2 ? to : caster, true);
    if (o.op === 2 || o.op === 4 || o.op === 5) strike(o.op, caster, to, Math.max(1, value * weight), grow(o.mul, lv, p, 1), type);
    else if (o.op === 3) mend(caster, to, Math.trunc(Math.max(1, value * weight * Math.max(0, to.stat[RECV]))));
    else if (o.op === 6) { if (to.burstId) to.burstCd -= value; }
    else if (o.op === 7) { for (const pet of [...to.pets]) unsummon(pet); if (to.kind === 3) unsummon(to); }
    else if (o.op === 44) die(to, caster, type);
    else if (o.op === 100) for (const d of o.ids) dispel(to, (s) => s.row.def === d, Math.floor(m0), caster);
    else if (o.op === 101) dispel(to, (s) => s.row.dispel && o.ids.includes(String(s.row.cat)), Math.floor(m0), caster);
    else if (o.op === 1000) knock(caster, to, m0, grow(o.mul, lv, p, 1));
    else if (o.op === 1001) flinch(to);
    publish(420, to, caster, String(o.cat));
    publish(421, to, caster, o.def);
  }
  const guard = (t: Unit) => {
    const k = C.BATTLE_FORMULA_DAMAGE_DEFEND_CONSTANT;
    const d = t.stat[DEF];
    return d + k <= 0 ? C.MINUS_DEF_DAMAGE_AMP_CAP : Math.min(C.MINUS_DEF_DAMAGE_AMP_CAP, k / (k + d));
  };
  const edge = (a: Unit, t: Unit) => (STRONG[a.attr] === t.attr ? 1.3 : 1);
  const gapRate = (a: Unit, t: Unit) => 1 - Math.min(C.BATTLE_FORMULA_DAMAGE_REDUCE_LEVEL_GAP_RATE_MAX,
    Math.max(0, C.BATTLE_FORMULA_DAMAGE_REDUCE_LEVEL_GAP_RATE * (t.level - a.level)));
  function strike(op: number, caster: Unit, t: Unit, raw: number, extra: number, type: number) {
    if (flag(t, IMMUNE)) return;
    const gap = t.stat[EVA] - caster.stat[ACC];
    if (gap > 0 && rand() < Math.min(C.BATTLE_FORMULA_EVASION_RATE_MAX, 1 / (1 + C.BATTLE_FORMULA_EVASION_RATE_CONSTANT / Math.max(1, gap)))) return;
    const chance = op === 4 ? extra : Math.max(0, caster.stat[CRIT] - t.stat[CRES]) * C.BATTLE_FORMULA_CRITICAL_RATE_CONSTANT * 0.01;
    const crit = rand() < chance;
    const c = crit ? Math.min(C.BATTLE_FORMULA_CRITICAL_DAMAGE_RATE_MAX, Math.max(C.BATTLE_FORMULA_CRITICAL_DAMAGE_RATE_MIN, caster.stat[CDMG] - t.stat[CDRES])) : 1;
    const pen = caster.stat[PEN] - t.stat[PENRES];
    const p = op === 5 ? extra : pen <= 0 ? 0 : (C.BATTLE_FORMULA_DAMAGE_PIERCE_RATE_MAX * pen) / (pen + C.BATTLE_FORMULA_DAMAGE_PIERCE_CONSTANT);
    const damage = Math.trunc((raw * guard(t) * c + raw * p) * edge(caster, t) * Math.max(0, 1 - t.stat[0]) * gapRate(caster, t) * (caster.rate[type] ?? 1));
    hurt(caster, t, damage, type, () => {
      const s = String(type);
      publish(220, t, caster, s); publish(210, caster, t, s);
      if (crit) { publish(221, t, caster, s); publish(211, caster, t, s); }
    });
  }
  const credit = (u: Unit) => (u.summon ?? u).out;
  function hurt(caster: Unit, t: Unit, damage: number, type: number, after?: () => void) {
    let left = damage;
    let broke = false;
    for (const s of t.states) {
      if (left <= 0) break;
      if (s.pool <= 0) continue;
      const take = Math.min(s.pool, left);
      s.pool -= take; left -= take; t.out.shield += take;
      if (s.pool <= 0) { s.gone = true; broke = true; }
    }
    if (broke) { t.states = t.states.filter((s) => !s.gone); refresh(t); publish(430, t, caster); }
    if (caster.side !== t.side) credit(caster).damage += damage - left + (t.bar ? left : Math.min(left, Math.max(0, t.life)));
    t.out.taken += left;
    opts.onHit?.(caster, t, damage, type);
    const over = left - t.life;
    t.life = Math.max(0, t.life - left);
    if (t.bar) t.life = t.maxLife - ((t.maxLife - t.life) % t.bar);
    // a linked pair shares the overflow and neither falls while the other still has life
    const link = t.linked;
    if (link && t.life <= 0) {
      t.zero = caster;
      const other = units.find((x) => x !== t && x.linked === link);
      if (other && over > 0) other.life = Math.max(0, other.life - over);
      if (!other || other.life <= 0) { endLink(link); if (other) die(other, caster, type); }
    }
    after?.();
    if (t.life <= 0 && alive(t) && !t.linked) die(t, caster, type);
  }
  function mend(caster: Unit, t: Unit, amount: number) {
    if (!alive(t) || amount <= 0) return;
    const got = Math.min(amount, t.maxLife - t.life);
    t.life += got;
    if (t.life > 0) t.zero = null;
    credit(caster).heal += got;
    publish(230, t, caster);
  }
  function endLink(link: State) { for (const u of units) if (u.linked === link) u.linked = null; }
  function die(u: Unit, by: Unit, type: number) {
    if (!alive(u)) return;
    if (owner === u) { owner = null; freeze = 0; }
    u.state = DEAD;
    u.life = 0;
    u.run = null;
    u.slide = null;
    u.out.diedAt = clock;
    u.out.deathWave = wave;
    if (opts.onControl && u.side === 1) u.out.defeatedBy = by.code;
    const link = u.linked;
    if (link) { const other = units.find((x) => x !== u && x.linked === link); endLink(link); if (other && other.life <= 0) die(other, by, type); }
    cancelNodes(u, 2);
    for (const pet of [...u.pets]) unsummon(pet);
    const boss = u.summon;
    if (boss) boss.pets = boss.pets.filter((p) => p !== u);
    publish(310, u, by);
    publish(300, by, u, String(type));
    if (boss) publish(520, boss, u);
    u.states = [];
    refresh(u);
  }
  function unsummon(pet: Unit) {
    if (!alive(pet)) return;
    pet.state = DEAD;
    pet.states = [];
    pet.run = null;
    const boss = pet.summon;
    if (boss) { boss.pets = boss.pets.filter((p) => p !== pet); if (alive(boss)) publish(510, boss, pet); }
  }

  // ---- lasting states
  function lasting(d: Dur, caster: Unit, to: Unit, lv: number, type: number) {
    if (!alive(to)) return;
    if ((to.has[401] || to.has[402]) && to.states.some((s) => s.row.f.some((f) => (f.op === 401 && f.ids.includes(d.def)) || (f.op === 402 && f.ids.includes(String(d.cat)))))) return;
    const p = periodOf(type);
    let rate = grow(d.rate, lv, p, 0);
    if (d.cat === 2 || d.cat === 3) rate *= 1 - to.stat[RES];
    if (rate < 1 && rand() >= rate) return;
    const time = grow(d.time, lv, p, 0);
    let s: State | undefined;
    if (d.apply === 1) {
      s = to.states.find((x) => x.row.id === d.id);
      if (s) { if (!d.max || s.stacks < d.max) s.stacks += 1; s.caster = caster; s.lv = lv; }
    } else if (d.apply === 2) {
      const old = to.states.find((x) => x.row.def === d.def);
      if (old) {
        if (time <= old.left) return;
        to.states = to.states.filter((x) => x !== old);
        if (to.linked === old) endLink(old);
      }
    }
    if (!s) { s = { row: d, caster, left: time, stacks: 1, vals: [], pool: 0, tick: 0, lv, gone: false }; to.states.push(s); }
    const state = s;
    state.left = time;
    state.tick = 0;
    state.vals = d.f.map((f) => grow(d.mul, lv, p, f.slot) * scaleOf(f.mt, f.mo === 2 ? to : caster, false));
    state.pool = 0;
    d.f.forEach((f, k) => { if (f.op === SHIELD) state.pool += state.vals[k]; });
    refresh(to);
    if (d.f.some((f) => f.op === LINK) && caster !== to) { caster.linked = state; to.linked = state; }
    if (d.cat === 3 && caster.side !== to.side) credit(caster).cc += time;
    if (d.f.some((f) => CC_HARD.has(f.op))) control(to, state);
    else if (d.f.some((f) => f.op === CHARM)) charm(to);
    publish(400, to, caster, String(d.cat));
    publish(410, to, caster, d.def);
  }
  function dispel(u: Unit, test: (s: State) => boolean, amount: number, by: Unit) {
    let left = amount > 0 ? amount : Infinity;
    const hit: State[] = [];
    for (const s of u.states) {
      if (left <= 0) break;
      if (!test(s)) continue;
      hit.push(s);
      const take = Math.min(left, s.stacks);
      left -= take;
      if (take < s.stacks) s.stacks -= take; else s.gone = true;
    }
    if (!hit.length) return;
    u.states = u.states.filter((s) => !s.gone);
    refresh(u);
    for (const s of hit) if (s.gone) ended(u, s);
    for (const cat of new Set(hit.map((s) => s.row.cat))) publish(401, u, by, String(cat));
    for (const s of hit) publish(411, u, by, s.row.def);
  }
  function ended(u: Unit, s: State) {
    if (u.linked === s) {
      endLink(s);
      for (const x of units) if (alive(x) && x.life <= 0) die(x, x.zero ?? x, 0);
    }
    if (!alive(u)) return;
    const held = u.states.some((x) => x.row.f.some((f) => CC_HARD.has(f.op)));
    const out = kits.clips[u.code]?.['00_groggy_out']?.s;
    const rise = !held && out && s.row.f.some((f) => f.op === GROGGY) ? out : undefined;
    if (u.state === CC && rise) { u.ko = rise * 1.1; u.kq = []; u.state = KNOCK; }
    else if (u.state === CC) { if (!held) { u.look = u.side; toSelect(u); } }
    // a burst outlives the charm that ends during it
    else if (u.state !== KNOCK && u.state !== BURST && !(u.state === READY && u.ready === u.burstId) && s.row.f.some((f) => f.op === CHARM) && !flag(u, CHARM)) { u.look = u.side; stop(u); toSelect(u); }
  }
  // the interrupted rotation step is lost
  function stop(u: Unit) {
    if (owner === u) { owner = null; freeze = 0; }
    u.run = null;
    u.slide = null;
    u.ready = null;
  }
  function toSelect(u: Unit) { if (alive(u)) { u.state = playing ? SELECT : IDLE; u.ready = null; } }
  function recordControl(caster: Unit, target: Unit, effect: string) {
    if (opts.onControl && clock - waveStart < 5 && caster.side === 1 && target.side === -1) {
      opts.onControl(wave, caster.code, effect, target.code);
    }
  }
  function control(u: Unit, s: State) {
    if (opts.onControl) recordControl(s.caster, u, s.row.def);
    if (s.row.force) { const n = u.states.length; u.states = u.states.filter((x) => x === s || !x.row.force); if (u.states.length !== n) refresh(u); }
    stop(u);
    cancelNodes(u, 1);
    u.ko = 0;
    u.state = CC;
  }
  function charm(u: Unit) {
    if (u.state === BURST || (u.state === READY && u.ready === u.burstId)) return;
    cancelNodes(u, 1);
    if (u.state === CC || u.state === KNOCK) return;
    stop(u);
    toSelect(u);
  }
  // height is always 2, so x follows EaseOutQuint; flight, then the sit, then 1.1 x the knockdown-out clip
  function knock(caster: Unit, u: Unit, power: number, sit: number) {
    if (!alive(u)) return;
    const dist = Math.max(0.01, power / u.stat[WEIGHT]);
    u.states = u.states.filter((s) => !s.row.force);
    refresh(u);
    stop(u);
    cancelNodes(u, 1);
    const tx = Math.max(lo, Math.min(hi, u.x + (u.x >= caster.x ? dist : -dist)));
    u.slide = { fx: u.x, fz: u.z, tx, tz: u.z, t: 0, d: dist / KNOCK_SPEED, face: 0, ease: (p) => 1 - (1 - p) ** 5 };
    u.ko = dist / KNOCK_SPEED;
    u.kq = [sit, (kits.clips[u.code]?.['00_knockdown_out']?.s ?? 0) * 1.1];
    u.state = KNOCK;
    if (opts.onControl) recordControl(caster, u, 'KNOCKBACK');
  }
  // every hit-reaction row is forced: it also lands on summons and ends all crowd control (category 3) without dispel triggers
  function flinch(u: Unit) {
    if (!alive(u)) return;
    const cc = u.states.filter((s) => s.row.cat === 3);
    if (cc.length) {
      for (const s of cc) s.gone = true;
      u.states = u.states.filter((s) => !s.gone);
      refresh(u);
      for (const s of cc) ended(u, s);
    }
    stop(u);
    cancelNodes(u, 1);
    // a hit reaction ends past 1.1 x the damage clip; without one the next frame
    u.ko = (kits.clips[u.code]?.['00_damage']?.s ?? 0) * 1.1;
    u.kq = [];
    u.state = KNOCK;
  }
  function timers(u: Unit) {
    for (const a of u.armed) {
      if (a.cd > 0) a.cd -= dt;
      if (playing && a.trig.on === 120 && a.cd <= 0) { a.cd = a.trig.cd; attempt(u, a, null, u); }
    }
    let gone: State[] | null = null;
    const list = u.states;
    for (let i = 0, n = list.length; i < n; i += 1) {
      const s = list[i];
      if (s.gone) continue;
      if (s.row.every > 0) {
        s.tick += dt;
        if (s.tick >= s.row.every) {
          s.tick -= s.row.every;
          s.row.f.forEach((f, k) => {
            if (!alive(u)) return;
            if (f.op === DOT) {
              hurt(s.caster, u, Math.trunc(Math.max(1, s.vals[k] * s.stacks) * guard(u) * edge(s.caster, u) * Math.max(0, 1 - u.stat[0]) * gapRate(s.caster, u)), 0);
            } else if (f.op === HOT) mend(s.caster, u, Math.trunc(s.vals[k] * s.stacks * Math.max(0, u.stat[RECV])));
          });
          if (!alive(u)) return;
        }
      }
      s.left -= dt;
      if (s.left <= 0 && !s.gone) { s.gone = true; (gone ??= []).push(s); }
    }
    if (!gone) return;
    u.states = u.states.filter((s) => !s.gone);
    refresh(u);
    for (const s of gone) {
      ended(u, s);
      publish(402, u, s.caster, String(s.row.cat));
      publish(412, u, s.caster, s.row.def);
    }
  }

  // ---- skill choice
  function holds(u: Unit, p: Pattern): boolean {
    const [def = '', raw] = p.conditionValue;
    const v = Number(raw) || 0;
    switch (p.condition) {
      case 0: return true; case 1: return phase === Number(def);
      case 10: case 12: return hp(u) > Number(def); case 11: case 13: return hp(u) < Number(def);
      case 20: return stacks(u, def) >= v; case 21: return stacks(u, def) <= v;
      case 22: return stacks(u, def) > 0; case 23: return stacks(u, def) === 0;
      default: return false;
    }
  }
  // a triggered skill drops the current action and starts at once; crowd control swallows it
  function cutIn(u: Unit) {
    const id = u.skills.get(14);
    if (!id || !playing || !alive(u) || u.state === CC || u.state === KNOCK) return;
    stop(u);
    u.ready = flag(u, CHARM) || flag(u, SILENCE) ? u.skills.get(1) ?? id : id;
    u.state = READY;
  }
  function nextSkill(u: Unit): string | null {
    if (!u.open) u.open = [...(u.opening.find((p) => holds(u, p))?.ids ?? [])];
    if (u.open.length) return u.open.shift()!;
    const k = u.loops.findIndex((p) => holds(u, p));
    if (k < 0) return null;
    if (k !== u.loop) { u.loop = k; u.step = 0; }
    const { ids } = u.loops[k];
    u.step += 1;
    return ids[(u.step - 1) % ids.length];
  }
  const enemies = (u: Unit) => units.filter((t) => alive(t) && t.side !== u.side && !t.summon);
  const marked = (u: Unit, def: string, most: number) => { const list = enemies(u); return list.length > 0 && list.filter((t) => stacks(t, def) > 0).length >= Math.min(most, list.length); };
  // the current action has landed all its hits and is not mid-move
  const landed = (u: Unit) => u.state !== CAST || (!!u.run && u.run.i >= u.run.list.length && !u.slide);
  const casting = (u: Unit, type: number) => u.state === CAST && !!u.run && u.run.id === u.skills.get(type);
  // each rule says when a held burst is tapped; Victoria's drops Sweetly! before it takes Heavenly Taste off
  const TIMED: Record<string, (u: Unit) => boolean> = {
    CH0019: (u) => (stacks(u, 'define_trigger_ch0019') === 0 ? landed(u) : casting(u, 3) && u.run!.i === 0),
    CH0040: (u) => marked(u, 'define_trigger_ch0040_skill02_debuff', 3) && landed(u),
    CH0057: (u) => marked(u, 'define_trigger_ch0057', 2) && landed(u),
    CH0036: (u) => units.some((t) => alive(t) && t.side === u.side && !t.summon && hp(t) <= 0.4) && landed(u),
  };
  // in a single wave Victoria's burst is never back before Sweetly! lands, so she stays on auto
  const timed = (u: Unit) => opts.bursts === 'timed' && u.side === 1 && !u.summon && TIMED_UNITS.includes(u.code) && !!TIMED[u.code] && (m.waves.length > 1 || u.code !== 'CH0019');
  // a tapped burst starts at once and drops the current action; refused in crowd control, knockback, charm and another burst
  function tapBursts() {
    for (const u of lefts) {
      if (!timed(u) || !alive(u) || !u.burstId || !u.pending || owner || teamCd[u.side + 1] > 0) continue;
      if (u.state === BURST || u.state === CC || u.state === KNOCK || u.state === APPEAR || u.state === IDLE || u.state === WALK) continue;
      if (BURST_BLOCK.some((op) => flag(u, op)) || flag(u, CHARM) || !nearest(u) || !TIMED[u.code](u)) continue;
      stop(u);
      begin(u, u.burstId, true);
    }
  }
  // a chosen burst starts on the next frame and no other unit can take one meanwhile
  function hold(u: Unit) { u.ready = u.burstId; u.state = READY; owner = u; }
  const inReach = (u: Unit) => { const t = nearest(u); return !!t && Math.abs(t.x - u.x) - t.r - u.approach <= 1e-6; };
  function select(u: Unit) {
    if (!playing || holding) return;
    if (u.pending && u.burstId && !timed(u) && teamCd[u.side + 1] <= 0 && !BURST_BLOCK.some((op) => flag(u, op))) {
      if (owner) return;
      const t = nearest(u);
      if (!t) return;
      if (Math.abs(t.x - u.x) - t.r <= u.approach + 1e-6) { hold(u); return; }
      // out of reach: the burst stays chosen and the unit walks up to use it
      u.ready = u.burstId;
      u.state = MOVE;
      return;
    }
    let id = nextSkill(u);
    if (!id) return;
    const type = kits.base[id].type;
    if (flag(u, CHARM) || (flag(u, SILENCE) && type >= 2)) id = u.skills.get(1) ?? id;
    u.ready = id;
    u.state = inReach(u) ? READY : MOVE;
  }
  function begin(u: Unit, id: string, burst: boolean) {
    const base = kits.base[id];
    const t = nearest(u);
    if (t) u.look = t.x >= u.x ? 1 : -1;
    const alt = base.alt && passes(u, base.alt.check) ? base.alt.data : base.data;
    const row = kits.data[alt];
    const clip = row ? kits.clips[u.code]?.[row.clip] : undefined;
    if (!row || !clip) { toSelect(u); return; }
    const list = timeline(`${u.code}|${alt}`, row.events, clip);
    const seconds = burst ? Math.max(clip.s, list.length ? list[list.length - 1].at : 0, clip.pause?.[1] ?? 0) : clip.s;
    u.run = { id, clip: row.clip, type: base.type, lv: u.skillLv[base.type] ?? 1, seconds, t: 0, i: 0, list, pause: burst ? clip.pause : undefined, saved: [u.x, u.z], hit: new Map() };
    u.ready = null;
    u.state = burst ? BURST : CAST;
    u.out.casts += 1;
    if (burst) {
      u.pending = false;
      u.burstCd = base.cd;
      u.out.bursts += 1;
      u.out.burstAt!.push(clock);
      owner = u;
      teamCd[u.side + 1] = C.BATTLE_SKILL_BUST_GLOBAL_COOLTIME;
      cancelNodes(u, 3);
    }
    publish(200, u, u, String(base.type));
  }
  function fire(u: Unit, run: Running, ev: Ev) {
    if (ev.type === 1) {
      const list = findTargets(u, ev.cast);
      for (const t of list) spawnGroup(ev.val, u, t, run.lv, run.type, run.hit);
    } else if (ev.type === 2 || ev.type === 3) summon(u, ev);
    else if (ev.type === 20) { const t = findTargets(u, ev.cast)[0]; if (t && t !== u) u.look = t.x >= u.x ? 1 : -1; }
    else if (ev.move) {
      const mv = ev.move;
      let tx = u.x; let tz = u.z; let face = 0;
      if (ev.type === 10) {
        const t = findTargets(u, ev.cast)[0];
        if (!t || t === u) return;
        tx = t.x + (u.x < t.x ? mv.x : -mv.x);
        tz = t.z + mv.z;
        if (mv.face) face = t.x >= tx ? 1 : -1;
      } else if (ev.type === 11) tx = u.x + u.look * mv.x;
      else if (ev.type === 12) [tx, tz] = run.saved;
      tx = Math.max(lo + 0.1, Math.min(hi - 0.1, tx));
      if (mv.time > 0) u.slide = { fx: u.x, fz: u.z, tx, tz, t: 0, d: mv.time, face, ease: EASE[mv.ease] };
      else { u.x = tx; u.z = tz; if (face) u.look = face as 1 | -1; }
    }
  }
  function summon(u: Unit, ev: Ev) {
    if (ev.type === 3) for (const p of [...u.pets]) unsummon(p);
    const plan = m.plans.get(`${u.side}${u.code}`);
    publish(500, u, u);
    for (const s of kits.summons[ev.val] ?? []) {
      if (s.check[1] && !passes(u, s.check)) continue;
      const e = data.summons?.[String(s.unit)] as unknown as (CharacterEntry & { code: string }) | undefined;
      const guest = kits.guests[String(s.unit)];
      if (!guest && (!e || !plan)) continue;
      const lv = u.skillLv[13] ?? 1;
      const code = guest ? guest.code : e!.code;
      const pet = enter(guest ? foeBlank(guest, guest.base.map((v, i) => v + guest.per[i] * (u.level - 1)), u.level, lv, u.attr, guest.start, guest.repeat, kits, 3)
        : blank(e!, code, plan!, u.side, data, kits, true));
      pet.summon = u;
      pet.x = u.x + u.look * s.off[1];
      pet.z = u.z + s.off[2];
      pet.look = u.look;
      pet.state = APPEAR;
      pet.wait = s.delay + (kits.clips[code]?.['00_summon']?.s ?? 0);
      pet.expire = s.delay + s.life;
      u.pets.push(pet);
      publish(501, u, pet);
    }
  }

  // ---- frame
  function advance(u: Unit, run: Running) {
    const from = run.t;
    run.t += dt;
    if (run.pause && from < run.pause[0] && run.t >= run.pause[0]) freeze = run.pause[1] - run.pause[0];
    while (u.run === run && run.i < run.list.length && run.list[run.i].at <= run.t) { const { ev } = run.list[run.i]; run.i += 1; fire(u, run, ev); }
    if (u.run !== run) return;
    if (owner === u && run.t >= (run.pause?.[1] ?? run.seconds)) owner = null;
    if (run.t >= run.seconds) {
      if (owner === u) owner = null;
      u.run = null;
      // a skill's own delay counts from its cast; trigger skills and bursts go straight on
      if (run.type === 12 || run.type === 14) toSelect(u); else { u.wait = kits.base[run.id].cd - run.t; u.state = REST; }
    }
  }
  function update(u: Unit) {
    if (!alive(u)) return;
    // a burst cut-in stops everyone but its caster
    if (freeze > 0) return;
    if (u.summon) { u.expire -= dt; if (u.expire <= 0) { unsummon(u); return; } }
    if (u.state === APPEAR) { u.wait -= dt; if (u.wait <= 0) toSelect(u); return; }
    // nothing runs down while a unit walks in or waits for the fight
    const was = u.state;
    if (was !== WALK && was !== IDLE) timers(u);
    if (!alive(u)) return;
    // the burst cooldown restarts when the burst ends or is cut short
    if (playing && u.burstId && u.state !== BURST) { u.burstCd -= dt; if (u.burstCd <= 0) u.pending = true; }
    if (u.slide) {
      const s = u.slide;
      s.t += dt;
      const p = Math.min(1, s.t / s.d);
      const way = s.ease ? s.ease(p) : p;
      u.x = s.fx + (s.tx - s.fx) * way;
      u.z = s.fz + (s.tz - s.fz) * way;
      if (p >= 1) { u.slide = null; if (s.face) u.look = s.face as 1 | -1; }
    }
    // a state that ended this frame acts from the next one
    if (u.state !== was) return;
    switch (u.state) {
      case WALK: case MOVE: {
        const t = nearest(u);
        if (!t) return;
        const room = Math.abs(t.x - u.x) - t.r - u.approach;
        if (room <= 1e-6) {
          if (u.state === MOVE && u.ready && u.ready === u.burstId) {
            if (owner || teamCd[u.side + 1] > 0 || BURST_BLOCK.some((op) => flag(u, op))) toSelect(u); else hold(u);
            return;
          }
          u.state = u.state === WALK ? IDLE : READY;
          return;
        }
        u.look = t.x >= u.x ? 1 : -1;
        u.x += u.look * Math.min(MOVE_SPEED * dt * (m.waves && u.side === -1 && u.state === WALK ? DASH_RATE : 1), room);
        return;
      }
      case REST: u.wait -= dt; if (u.wait < 0) toSelect(u); return;
      case SELECT: select(u); return;
      case READY: if (!u.ready) toSelect(u); else if (nearest(u)) begin(u, u.ready, u.ready === u.burstId); return;
      case CAST: case BURST: if (!u.run) toSelect(u); return;
      case CC: if (flag(u, FEAR)) u.x = Math.max(lo, Math.min(hi, u.x - u.side * FEAR_SPEED * dt)); return;
      case KNOCK:
        u.ko -= dt;
        if (u.ko <= 0 && u.kq.length) { u.ko = u.kq.shift()!; return; }
        // only crowd control (category 3) holds a unit after a knockback; a stagger (category 0) does not
        if (u.ko <= 0) { u.look = u.side; if (u.states.some((s) => s.row.cat === 3 && s.row.f.some((f) => CC_HARD.has(f.op)))) u.state = CC; else toSelect(u); }
        return;
      default:
    }
  }
  const step = () => {
    const held = freeze > 0;
    for (let i = 0, n = units.length; i < n; i += 1) update(units[i]);
    for (let i = 0, n = units.length; i < n; i += 1) { const u = units[i]; if (u.run && alive(u) && (!held || owner === u)) advance(u, u.run); }
  };
  const ticks = () => {
    const list = nodes;
    for (let i = 0, n = list.length; i < n; i += 1) if (!list[i].dead) tickNode(list[i]);
    for (let i = 0; i < nodes.length; i += 1) if (nodes[i].dead) { nodes = nodes.filter((n) => !n.dead); break; }
  };
  const fallen = (list: Unit[]) => { for (let i = 0; i < list.length; i += 1) if (list[i].state !== DEAD) return false; return true; };

  for (const b of [...m.left, ...m.right]) enter(b);
  const lefts = units.filter((u) => u.side === 1);
  let rights = units.filter((u) => u.side === -1);
  const foes = [...rights];
  let wave = 0;
  let waveStart = 0;
  // the field edges are measured where both teams stand when the fight starts
  const edges = () => {
    const { row } = m.waves![wave];
    const last = Math.max(...rights.map((u) => row.point === 3 ? u.x - u.r : u.x));
    const mid = (Math.max(...lefts.filter(alive).map((u) => u.x)) + Math.min(...rights.map((u) => u.x))) / 2;
    lo = row.point === 1 ? mid - row.left : last - row.left - row.right;
    hi = row.point === 1 ? mid + row.right : last;
  };
  // our team runs in from its slots; from the encounter distance a running wave comes to meet it, a placed one stands still
  const place = () => {
    const { row } = m.waves![wave];
    for (const u of lefts) { if (alive(u)) { u.x = -u.slot; u.z = u.home; u.look = 1; u.state = WALK; } }
    for (const u of rights) { u.x += row.dist; u.state = IDLE; }
    dt = frame;
    let met = row.enc === 1 || !!row.prep;
    for (let i = 0; i < 6000 && (!met || units.some((u) => u.state === WALK)); i += 1) {
      if (!met && Math.min(...rights.map((u) => u.x - u.r)) - Math.max(...lefts.filter(alive).map((u) => u.x)) <= ENCOUNTER) { met = true; for (const u of rights) u.state = WALK; }
      step();
    }
    edges();
    phase = 0;
  };
  place();
  publish(100, null, null);
  publish(110, null, null);
  // hitboxes wait for the fight, only their first check runs
  dt = 0; ticks(); dt = frame;
  publish(101, null, null);
  playing = true;
  for (const u of units) if (u.state === IDLE) u.state = SELECT;

  let lost: 'left' | 'right' | null = null;
  const taken: number[] = [];
  const share = () => 1 - rights.reduce((n, u) => n + (alive(u) ? u.life : 0), 0) / rights.reduce((n, u) => n + u.maxLife, 0);
  // the waves share one time budget
  const until = m.waves.reduce((n, w) => n + w.row.time, 0);
  while (clock < until) {
    dt = frame;
    step();
    if (freeze > 0) { freeze = owner ? freeze - dt : 0; continue; }
    if (opts.bursts === 'timed') tapBursts();
    ticks();
    clock += dt;
    teamCd[2] -= dt;
    teamCd[0] -= dt;
    // the player's side is checked first, so a double wipe is a loss
    lost = fallen(lefts) ? 'left' : fallen(rights) ? 'right' : null;
    if (!lost) {
      const step0 = m.waves[wave].row.phases[phase];
      const boss = rights[0];
      if (step0 && boss && passes(rights.find((u) => u.code === m.waves[wave].row.foes[m.waves[wave].row.boss].code) ?? boss, step0)) phase += 1;
    }
    if (lost === 'right' && wave + 1 < m.waves.length) {
      taken.push(1);
      lost = null;
      // everyone ends the action it is in before the team runs on; crowd control is lifted
      holding = true;
      for (const u of lefts) {
        if (!alive(u)) continue;
        if (u.states.some((s) => s.row.cat === 3)) { u.states = u.states.filter((s) => s.row.cat !== 3); refresh(u); }
        if (u.state === CC) toSelect(u);
      }
      for (let w = 0; w < FINISH_WAIT; w += dt / opts.speed) {
        for (const u of lefts) if (u.state === MOVE || u.state === READY) toSelect(u);
        if (!lefts.some((u) => alive(u) && u.state !== SELECT)) break;
        dt = frame;
        step();
        if (freeze > 0) { freeze = owner ? freeze - dt : 0; continue; }
        // hitboxes keep running until the run starts, so pending heals and heal zones land
        ticks();
      }
      // 1 s of battle time with the team waiting in formation, hitboxes still running, then they are cleared
      for (let w = 0; w < WAVE_PAUSE; w += dt) { dt = frame; ticks(); }
      holding = false;
      playing = false;
      wave += 1;
      waveStart = clock;
      nodes = [];
      owner = null; freeze = 0;
      for (const u of lefts) {
        for (const pet of [...u.pets]) unsummon(pet);
        if (!alive(u)) continue;
        u.states = u.states.filter((s) => s.row.cat !== 3);
        refresh(u);
        stop(u);
        // the rotation starts over with each wave
        u.open = null; u.loop = -1; u.step = 0;
      }
      for (let i = units.length - 1; i >= 0; i -= 1) if (units[i].side === -1 || units[i].summon) units.splice(i, 1);
      rights = m.waves[wave].foes.map(enter);
      foes.push(...rights);
      place();
      teamCd[0] = 0; teamCd[2] = 0;
      publish(110, null, null);
      dt = 0; ticks(); dt = frame;
      playing = true;
      for (const u of units) if (u.state === IDLE) u.state = SELECT;
    }
    if (lost) break;
  }
  taken.push(lost === 'right' ? 1 : share());
  for (const u of units) u.out.life = alive(u) ? hp(u) : 0;
  return { win: lost === 'right', timeout: !lost, seconds: clock, units: [...lefts, ...foes].map((u) => u.out), waves: taken };
}

// the highest gear tier the live game has; T6 is worn only when a plan names it
export const LIVE_TIER = 5;
export function maxPlan(code: string, data: CharacterData): UnitPlan {
  const e = data.characters[code];
  const gear = Object.fromEntries(equipmentSlotsOf(e, data.equipment).flatMap((s) => {
    const top = (s.tiers ?? []).filter((t) => t.tier <= LIVE_TIER).sort((a, b) => b.tier - a.tier)[0];
    return top ? [[String(s.type), { tier: top.tier, level: top.maxLevel }]] : [];
  }));
  const count = (path: string) => (e.infusion?.nodes ?? []).filter((n) => n.path === path).length;
  return {
    code, star: data.statCaps.star, level: data.statCaps.level, skill1: 10, skill2: 10, burst: 5,
    gear, surface: count('surface'), deep: count('deep'), love: data.statCaps.love,
  };
}
