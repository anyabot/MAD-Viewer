import { ALLY_SLOTS, DEFAULT_APPROACH, ENEMY_SLOTS, FIELD, RUN_IN_GAP, settle, type Walker } from '@/lib/battleField';
import { skillLevelCaps, unitYield, type Build, type Target, type TraceCast } from '@/lib/dps';
import type { CharacterData, CharacterEntry, Flight, SkillHit, SkillTiming } from '@/lib/data';

export type Line = 1 | 2 | 3;
export type EnemyLines = Record<Line, number>;

export type TimelineUnit = { code: string; star: number };

export type Landing = { at: number } | { from: number; to: number };

export type TimelineEffect = { at: number; landing?: Landing };

export type TimelineCast = {
  id: string; start: number; end: number; categorize: number; summon?: string;
  effects: TimelineEffect[]; pause?: { from: number; to: number };
};

export type TimelineLane = { code: string; casts: TimelineCast[]; missingTiming: boolean };

export const DEFAULT_ENEMIES: EnemyLines = { 1: 2, 2: 2, 3: 1 };

type Placed = { code: string | null; x: number; z: number; side: 1 | -1 };

function lineOf(entry: CharacterEntry | undefined): Line {
  const p = entry?.positionType;
  return p === 1 || p === 2 || p === 3 ? p : 1;
}

// Party order within a line is approach, then id; each side's lead stands RUN_IN_GAP / 2 from centre, as on /field.
export function placeTeams(codes: string[], data: CharacterData, enemies: EnemyLines): Placed[] {
  const allies: (Walker & { code: string | null })[] = [];
  const foes: (Walker & { code: string | null })[] = [];
  for (const line of [1, 2, 3] as Line[]) {
    const members = codes
      .filter((c) => lineOf(data.characters[c]) === line)
      .sort((a, b) => (data.characters[a].approach ?? 0) - (data.characters[b].approach ?? 0)
        || (data.characters[a].id ?? 0) - (data.characters[b].id ?? 0));
    const slots = members.length ? ALLY_SLOTS[line][members.length as 1 | 2 | 3 | 4 | 5] : [];
    members.forEach((code, i) => {
      const e = data.characters[code];
      allies.push({
        code, x: slots[i][0], z: slots[i][1], side: 1,
        r: e.hitRadius ?? FIELD.hitRadius, approach: e.approach ?? DEFAULT_APPROACH.ally[line],
      });
    });
    const count = Math.max(0, Math.min(5, Math.round(enemies[line] ?? 0)));
    const enemySlots = count ? ENEMY_SLOTS[line][count as 1 | 2 | 3 | 4 | 5] : [];
    enemySlots.forEach(([x, z]) => foes.push({
      code: null, x, z, side: -1, r: FIELD.hitRadius, approach: DEFAULT_APPROACH.enemy[line],
    }));
  }
  const align = (list: typeof allies, side: 1 | -1) => {
    if (!list.length) return;
    const lead = side === 1 ? Math.max(...list.map((u) => u.x)) : Math.min(...list.map((u) => u.x));
    for (const u of list) u.x = -side * RUN_IN_GAP / 2 + (u.x - lead);
  };
  align(allies, 1);
  align(foes, -1);
  const walkers = [...allies, ...foes];
  if (!allies.length || !foes.length) return walkers;
  const { units } = settle(walkers);
  return units.map((u, i) => ({ code: walkers[i].code, x: u.x, z: u.z, side: u.side }));
}

// Projectiles fly centre to centre here; the game measures from the caster's start bone to the target's reach point.
function landingOf(flight: Flight, at: number, hit: SkillHit | undefined, from: Placed | undefined, foes: Placed[]): Landing | undefined {
  if (flight.seconds != null) return { at: at + flight.seconds };
  if (!flight.speed || !from || !foes.length) return undefined;
  const ahead = foes.filter((f) => (f.x - from.x) * from.side >= 0);
  const pool = ahead.length ? ahead : foes;
  const d = pool.map((f) => Math.hypot(f.x - from.x, f.z - from.z)).sort((a, b) => a - b);
  const sort = hit?.cast?.sort;
  if (sort === 'DISTANCE_LOWEST') return { at: at + d[0] / flight.speed };
  if (sort === 'DISTANCE_HIGHEST') return { at: at + d[d.length - 1] / flight.speed };
  return d.length === 1 || d[0] === d[d.length - 1]
    ? { at: at + d[0] / flight.speed }
    : { from: at + d[0] / flight.speed, to: at + d[d.length - 1] / flight.speed };
}

function arrivingHits(data: CharacterData, id: string): SkillHit[] {
  const skill = data.skills[id];
  return [...(skill?.behaviour?.hits ?? []), ...(skill?.variant?.behaviour?.hits ?? [])].filter((h) => h.arrive);
}

function sameFlight(a?: Flight, b?: Flight): boolean {
  return !!a && !!b && a.speed === b.speed && a.seconds === b.seconds;
}

export function maxBuild(data: CharacterData, star: number): Build {
  const levels = skillLevelCaps(data);
  return {
    level: data.statCaps.level, star, skillLevel: levels.skill, burstLevel: levels.burst,
    gearTier: 0, gearLevel: 0, infusion: true, love: true,
  };
}

export function teamTimeline(
  units: TimelineUnit[], data: CharacterData, timing: Record<string, SkillTiming>, appear: Record<string, number>,
  opts: { seconds: number; burst: boolean; enemies: EnemyLines },
): TimelineLane[] {
  const placed = placeTeams(units.map((u) => u.code), data, opts.enemies);
  const foes = placed.filter((p) => p.side === -1);
  const target: Target = {
    defense: 300, evasion: 50, critResist: 0, critDamageResist: 0, penetrationResist: 0,
    levelGap: 0, advantage: false, maxLife: 10000, hpRate: 1, marked: false, seconds: opts.seconds,
  };
  return units.map(({ code, star }) => {
    const trace: TraceCast[] = [];
    const y = unitYield(code, data, maxBuild(data, star), target, timing, undefined, opts.burst ? 'full' : 'noBurst', {}, appear, trace);
    const from = placed.find((p) => p.code === code);
    const casts = trace.filter((c) => c.start < opts.seconds).map((c): TimelineCast => {
      const t = timing[c.id] ?? {};
      const arriving = arrivingHits(data, c.id);
      const effects = (t.effects ?? (t.hits ?? []).map((at) => ({ at }))).map((e): TimelineEffect => {
        const at = c.start + e.at;
        const flight = 'flight' in e ? e.flight : undefined;
        const landing = flight && !c.summon
          ? landingOf(flight, at, arriving.find((h) => sameFlight(h.flight, flight)), from, foes) : undefined;
        return landing ? { at, landing } : { at };
      });
      const pause = t.pause?.from != null && t.pause?.to != null
        ? { from: c.start + t.pause.from, to: c.start + t.pause.to } : undefined;
      return {
        id: c.id, start: c.start, end: c.start + (t.seconds ?? 0), categorize: data.skills[c.id]?.categorize ?? 0,
        ...(c.summon ? { summon: c.summon } : {}), effects, ...(pause ? { pause } : {}),
      };
    });
    return { code, casts, missingTiming: !!y?.missingTiming };
  });
}

export type TimelineEvent = { at: number; code: string; id: string; kind: 'start' | 'effect' | 'landing'; until?: number; summon?: string };

// One chronological list across the team: cast starts, effect events and projectile landings.
export function timelineEvents(lanes: TimelineLane[], seconds: number): TimelineEvent[] {
  const out: TimelineEvent[] = [];
  for (const lane of lanes) {
    for (const c of lane.casts) {
      const base = { code: lane.code, id: c.id, ...(c.summon ? { summon: c.summon } : {}) };
      out.push({ ...base, at: c.start, kind: 'start' });
      for (const e of c.effects) {
        if (e.landing) {
          out.push({ ...base, at: e.at, kind: 'effect' });
          out.push('at' in e.landing
            ? { ...base, at: e.landing.at, kind: 'landing' }
            : { ...base, at: e.landing.from, until: e.landing.to, kind: 'landing' });
        } else {
          out.push({ ...base, at: e.at, kind: 'effect' });
        }
      }
    }
  }
  return out.filter((e) => e.at <= seconds).sort((a, b) => a.at - b.at || a.code.localeCompare(b.code));
}
