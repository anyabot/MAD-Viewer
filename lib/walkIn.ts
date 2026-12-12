import { ALLY_SLOTS, DEFAULT_APPROACH, ENEMY_SLOTS, FIELD } from '@/lib/battleField';
import { skillsAtGrade } from '@/lib/characters';
import type { CharacterData, SkillEntry } from '@/lib/data';

export type Line = 1 | 2 | 3;
export type Side = 1 | -1;

export type Standing = { code: string; line: Line; side: Side; x: number; z: number; slot: number; r: number; approach: number };

export type Moment = { at: number; x: number[]; stopped: number[] };

export type WalkIn = { units: Standing[]; moments: Moment[] };

export const MAX_TEAM = 5;

// Units this near each other can swap order on the game's frame timing.
export const CLOSE_CALL = 0.05;

// Any gap wider than the longest range gives the same final order.
const START_GAP = 20;
const EPS = 1e-9;

export function lineOf(data: CharacterData, code: string): Line {
  const p = data.characters[code]?.positionType;
  return p === 1 || p === 2 || p === 3 ? p : 1;
}

export function lineUnits(codes: string[], line: Line, data: CharacterData): string[] {
  return codes.filter((c) => lineOf(data, c) === line)
    .sort((a, b) => (data.characters[a].approach ?? 0) - (data.characters[b].approach ?? 0)
      || (data.characters[a].id ?? 0) - (data.characters[b].id ?? 0));
}

function stand(codes: string[], side: Side, data: CharacterData): Standing[] {
  const table = side === 1 ? ALLY_SLOTS : ENEMY_SLOTS;
  return ([1, 2, 3] as Line[]).flatMap((line) => {
    const members = lineUnits(codes, line, data);
    if (!members.length) return [];
    const slots = table[line][members.length as 1 | 2 | 3 | 4 | 5];
    return members.map((code, i): Standing => ({
      code, line, side, x: slots[i][0] - side * START_GAP / 2, z: slots[i][1], slot: Math.abs(slots[i][0]),
      r: data.characters[code].hitRadius ?? FIELD.hitRadius,
      approach: data.characters[code].approach ?? DEFAULT_APPROACH.ally[line],
    }));
  });
}

// Solved stop by stop instead of frame by frame; a stopped unit never walks again, as no enemy steps back.
export function walkIn(left: string[], right: string[], data: CharacterData): WalkIn {
  const units = [...stand(left, 1, data), ...stand(right, -1, data)];
  if (!left.length || !right.length) return { units, moments: [] };
  const x = units.map((u) => u.x);
  const walking = units.map(() => true);
  const moments: Moment[] = [];
  let now = 0;
  while (walking.some(Boolean)) {
    const wait = units.map((u, i) => (walking[i]
      ? Math.min(...units.flatMap((o, j) => (o.side === u.side ? [] : [
        Math.max(0, Math.abs(x[j] - x[i]) - o.r - u.approach) / (FIELD.moveSpeed * (walking[j] ? 2 : 1)),
      ]))) : Infinity));
    const step = Math.min(...wait);
    units.forEach((u, i) => { if (walking[i]) x[i] += u.side * FIELD.moveSpeed * step; });
    now += step;
    const stopped = wait.flatMap((w, i) => (w <= step + EPS ? [i] : []));
    stopped.forEach((i) => { walking[i] = false; });
    moments.push({ at: now, x: [...x], stopped });
  }
  const last = moments[moments.length - 1].x;
  const edge = (side: Side) => Math.max(...units.flatMap((u, i) => (u.side === side ? [side * last[i]] : []))) * side;
  const centre = (edge(1) + edge(-1)) / 2;
  const first = moments[0].at;
  return {
    units: units.map((u, i) => ({ ...u, x: last[i] - centre })),
    moments: moments.map((m) => ({ ...m, at: m.at - first, x: m.x.map((v) => v - centre) })),
  };
}

export type Furthest = { index: number; next: number | null; margin: number };

// Furthest unit of `side` as the other team measures it, from its position at `moment`.
export function furthestOf(walk: WalkIn, side: Side, moment = walk.moments.length - 1): Furthest | null {
  const at = walk.moments[moment];
  if (!at) return null;
  const order = walk.units.flatMap((u, i) => (u.side === side ? [{ i, depth: -side * at.x[i] }] : []))
    .sort((a, b) => b.depth - a.depth);
  if (!order.length) return null;
  return { index: order[0].i, next: order[1]?.i ?? null, margin: order[1] ? order[0].depth - order[1].depth : Infinity };
}

export function furthestSkills(code: string, data: CharacterData): SkillEntry[] {
  return skillsAtGrade(data.characters[code], data, data.statCaps.star)
    .filter((s) => s.behaviour?.hits?.some((h) => h.cast?.team === 'ENEMY' && h.cast.sort === 'DISTANCE_HIGHEST'));
}
