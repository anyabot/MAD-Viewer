import { PARTY_FIELD, type Augment, type BattleStage, type BurstMode, type UnitPlan } from '@/lib/battle/engine';
import { codeOf, findTeams, type Found, type Progress } from '@/lib/battle/finder';
import type { Arch, ArchFight, ArchOut, ArchSetup, Arched, Quest, QuestCell, Quested, Setup, WaveStats } from '@/lib/battle/worker';

const PIECE = 24;
const SPLIT_THRESHOLD = 0.5;
const STRAIGHT_BELOW = 0.05;
const STRAIGHT_ROUNDS = 4;
export const SOLO_RUNS = 960;

export type Runner = {
  size: number;
  spread<T, R>(items: T[], most: number, alive: () => boolean, message: (part: T[], first: number) => object, read: (m: never) => R[] | undefined): Promise<R[]>;
  archive(a: ArchSetup): void;
  close(): void;
};

export function createRunner(setup: Setup): Runner {
  const size = Math.max(1, Math.min(8, (navigator.hardwareConcurrency || 4) - 1));
  const pool = Array.from({ length: size }, () => {
    const w = new Worker(new URL('./worker.ts', import.meta.url));
    w.postMessage({ setup });
    return w;
  });
  return {
    size,
    archive: (a) => { for (const w of pool) w.postMessage({ archive: a }); },
    close: () => { for (const w of pool) w.terminate(); },
    spread: (items, most, alive, message, read) => new Promise((done) => {
      const out = new Array(items.length);
      const chunk = Math.max(1, Math.min(most, Math.ceil(items.length / pool.length / 6)));
      let next = 0; let open = 0;
      const feed = (w: Worker) => {
        if (next >= items.length || !alive()) return;
        const first = next;
        const part = items.slice(first, first + chunk);
        next += part.length; open += 1;
        w.postMessage(message(part, first));
      };
      for (const w of pool) {
        w.onmessage = (e: MessageEvent) => {
          const got = read(e.data as never);
          if (!got) return;
          open -= 1;
          got.forEach((x, i) => { out[e.data.first + i] = x; });
          feed(w);
          if (!open) done(out);
        };
        feed(w);
      }
      // two parts each, so a worker never waits for the next one
      for (const w of pool) feed(w);
      if (!open) done(out);
    }),
  };
}

export function combineWaves(parts: QuestCell[]): WaveStats[] | undefined {
  return parts[0]?.breakdown?.map((_, index) => {
    const totals: WaveStats = { losses: {}, controls: {} };
    for (const part of parts) {
      const wave = part?.breakdown?.[index];
      if (!wave) continue;
      for (const [key, count] of Object.entries(wave.losses)) totals.losses[key] = (totals.losses[key] ?? 0) + count;
      for (const [action, [attempts, intact]] of Object.entries(wave.controls)) {
        const sum = totals.controls[action] ??= [0, 0];
        sum[0] += attempts;
        sum[1] += intact;
      }
    }
    return totals;
  });
}

export type Measure = { aim?: number; foe?: number; alive?: boolean; breakdown?: boolean; fps: number; bursts: BurstMode };

export async function measureStory(r: Runner, alive: () => boolean, id: number, stage: BattleStage, teams: UnitPlan[][], count: number, from: number, o: Measure): Promise<QuestCell[]> {
  const each = Math.ceil(count / PIECE);
  const pieces = teams.flatMap((t) => Array.from({ length: each }, (_, k) => ({ t, from: from + k * PIECE, n: Math.min(PIECE, count - k * PIECE) })));
  // one message holds teams with the same seeds
  const got = await r.spread(pieces, each > 1 ? 1 : Math.max(1, Math.floor(PIECE / count)), alive,
    (part, first) => ({ quest: { id, first, breakdown: o.breakdown, from: part[0].from, count: part[0].n, stage, aim: o.aim, foe: o.foe, alive: o.alive, teams: part.map((x) => x.t), options: { fps: o.fps, bursts: o.bursts } } satisfies Quest }),
    (m: Quested) => (m.id === id ? m.quests : undefined));
  return teams.map((_, i) => {
    const part = got.slice(i * each, (i + 1) * each);
    const mean = (f: (c: QuestCell) => number) => part.reduce((n, c, k) => n + (c ? f(c) * pieces[i * each + k].n : 0), 0) / count;
    const deathless = stage.waves.map((_w, wave) => part.reduce((sum, c) => sum + (c?.deathless?.[wave] ?? 0), 0));
    const cleared = stage.waves.map((_w, wave) => part.reduce((sum, c) => sum + (c?.cleared?.[wave] ?? 0), 0));
    return {
      runs: count, deathless, cleared, breakdown: combineWaves(part), full: mean((c) => c.full), goals: stage.goals.map((_g, g) => mean((c) => c.goals[g])),
      edge: mean((c) => c.edge), seconds: mean((c) => c.seconds), reached: mean((c) => c.reached),
      units: (part[0]?.units ?? []).map(([code], u) => [code, mean((c) => c.units[u][1]), mean((c) => c.units[u][2])]),
    };
  });
}

export type Told = { team: string[]; cell: QuestCell };
// what the search is doing: `rule` teams that fit the make-up star, `any` any team, `weaker` enemies at `foe`, `survive` / `third` the two-team split
// `straight`: a short search with `unit`, an opening crowd-control partner, always in the team
export type StoryStep = { step: 'plain' | 'rule' | 'any' | 'weaker' | 'survive' | 'third' | 'near' | 'check' | 'straight'; foe?: number; pass?: [number, number]; unit?: string; progress?: Progress };
// `openers`: pool partners whose opening lands crowd control, empty when the first wave is immune to it
// `bonus`: rank by event currency per try instead of stars
export type StoryQuery = { stage: BattleStage; plans: Record<string, UnitPlan>; pool: string[]; must: string[]; openers: string[]; split: boolean; fps: number; bursts: BurstMode; fits: (team: string[]) => boolean; bonus?: Bonus };
export type StoryFound = { told: Told[]; pair: [Told, Told] | null };

export const clearOnly = (s: BattleStage) => s.goals.length === 1;
export const sure = (c: QuestCell) => c.goals[0] ?? 0;
export const ruleOf = (s: BattleStage) => s.goals.findIndex(([type]) => type in PARTY_FIELD);
const teamKey = (t: string[]) => [...t].sort().join();
// an event's bonus partners by code, and the cap on a team's total
export type Bonus = { rates: Record<string, number>; max: number };
export const bonusOf = (b: Bonus, team: string[]) => Math.min(b.max, team.reduce((n, m) => n + (b.rates[codeOf(m)] ?? 0), 0));
// clear chance times the drop multiplier, 1 = every try cleared with a full bonus
export const dropsOf = (b: Bonus, team: string[], c: QuestCell) => (sure(c) * (100 + bonusOf(b, team))) / (100 + b.max);

export async function findStory(r: Runner, alive: () => boolean, id: number, q: StoryQuery, report: (s: StoryStep, told: Told[] | null) => void): Promise<StoryFound | null> {
  const { stage, plans, bonus } = q;
  const lead = (t: Told) => (bonus ? sure(t.cell) : t.cell.full);
  const step = (x: number) => Math.round(x * 50);
  const tried = new Map<string, string[]>();
  const best = new Map<string, QuestCell>();
  let told: Told[] | null = null;
  const measure = (teams: string[][], count: number, from: number, o: Omit<Measure, 'fps' | 'bursts'> = {}) => measureStory(r, alive, id, stage, teams.map((t) => t.map((m) => plans[m])), count, from, { ...o, fps: q.fps, bursts: q.bursts });
  const rule = ruleOf(stage);
  // aim 0 = all three stars at once
  const search = async (aim: number, s: StoryStep['step'], foe = 1, limited = false, held = false, pass?: [number, number], forced?: string) => {
    const at = stage.goals.findIndex(([type]) => type === aim);
    const cells = new Map<string, QuestCell>();
    const score = async (teams: string[][], count: number, from: number) => {
      const got = await measure(teams, count, from, { aim: aim || undefined, foe, alive: held || undefined });
      if (alive()) teams.forEach((t, i) => cells.set(teamKey(t), got[i]));
      return got.map((c, i): [number, number, number[]] => { const x = aim ? c.goals[at] : bonus ? dropsOf(bonus, teams[i], c) : c.full; return [x, c.edge, [x]]; });
    };
    const must = forced ? [...q.must, forced] : q.must;
    const list = await findTeams({ plain: q.pool, extra: [], must, enough: 40, ...(limited ? { allow: q.fits } : {}), ...(forced ? { rounds: STRAIGHT_ROUNDS } : {}) }, 1, score, alive, (progress, top) => {
      if (!alive()) return;
      if (!aim && foe === 1 && !forced) told = (top ?? []).map((f) => ({ team: f.team, cell: cells.get(teamKey(f.team))! }));
      report({ step: s, foe: foe === 1 ? undefined : foe, pass, unit: forced, progress }, told);
    });
    for (const f of list) tried.set(teamKey(f.team), f.team);
  };
  // fresh fights for every finalist, whichever search found it
  const check = async () => {
    report({ step: 'check' }, told);
    const list = [...tried].filter(([k]) => !best.has(k));
    const got = await measure(list.map(([, t]) => t), 240, 900_000);
    if (!alive()) return;
    list.forEach(([k], i) => best.set(k, got[i]));
    told = [...tried].map(([k, t]): Told => ({ team: t, cell: best.get(k)! }))
      .sort((a, b) => (bonus ? step(dropsOf(bonus, b.team, b.cell)) - step(dropsOf(bonus, a.team, a.cell)) : 0) || step(b.cell.full) - step(a.cell.full) || step(sure(b.cell)) - step(sure(a.cell)) || (b.cell.near ?? 0) - (a.cell.near ?? 0) || b.cell.edge - a.cell.edge);
  };
  // nothing clears: against weaker enemies a search can tell which teams come closest to winning
  const approach = async () => {
    const at = async (foe: number, list: string[][], count: number, from: number) => (await measure(list, count, from, { foe })).map(sure);
    let last = 0;
    for (let foe = 0.9; foe > 0.15 && alive(); foe = Math.round((foe - 0.1) * 100) / 100) {
      if (Math.max(0, ...await at(foe, [...tried.values()], 48, 700_000)) < 0.2) continue;
      if (last) break;
      last = foe;
      await search(0, 'weaker', foe);
      if (!alive()) return;
      // the new teams may hold against stronger ones
      while (last < 0.95 && Math.max(0, ...await at(Math.round((last + 0.1) * 100) / 100, [...tried.values()], 48, 710_000)) >= 0.2) {
        last = Math.round((last + 0.1) * 100) / 100;
        await search(0, 'weaker', last);
        if (!alive()) return;
      }
    }
    report({ step: 'near' }, told);
    const near = new Map<string, number>();
    for (let foe = 0.95; foe > 0.15 && alive(); foe = Math.round((foe - 0.05) * 100) / 100) {
      const list = [...tried].filter(([k]) => !near.has(k));
      if (!list.length || near.size >= 10) break;
      (await at(foe, list.map(([, t]) => t), 120, 720_000)).forEach((x, i) => { if (x >= 0.5) near.set(list[i][0], foe); });
    }
    if (!alive()) return;
    await check();
    for (const [k, foe] of near) { const c = best.get(k); if (c) c.near = foe; }
    await check();
  };
  const ruled = rule >= 0 && !bonus;
  await search(0, ruled ? 'rule' : 'plain', 1, ruled);
  if (!alive()) return null;
  await check();
  if (!alive()) return null;
  const top = () => told as Told[] | null;
  // a hard survive star: one search lands on a good team only about half the time, so more passes, most led by how far runs get with everyone alive
  if (!bonus && stage.goals.some(([type]) => type === 10) && (top()?.[0]?.cell.full ?? 0) < SPLIT_THRESHOLD) {
    const passes = [false, true, true, true];
    for (const [k, held] of passes.entries()) {
      await search(0, ruled ? 'rule' : 'plain', 1, ruled, held, [k + 2, passes.length + 1]);
      if (!alive()) return null;
    }
    await check();
    if (!alive()) return null;
  }
  // still near nothing and the first wave can be controlled: each opening crowd-control partner in turn, the way a player would force one in
  const openers = q.openers.filter((c) => !q.must.includes(c));
  if (openers.length && (top()?.[0] ? lead(top()![0]) : 0) < STRAIGHT_BELOW) {
    const held = !bonus && stage.goals.some(([type]) => type === 10);
    for (const [k, c] of openers.entries()) {
      await search(0, 'straight', 1, ruled, held, [k + 1, openers.length], c);
      if (!alive()) return null;
    }
    await check();
    if (!alive()) return null;
  }
  if (ruled && top()?.length && sure(top()![0].cell) < 0.05) {
    await search(1, 'any');
    if (!alive()) return null;
    await check();
    if (!alive()) return null;
  }
  let pair: [Told, Told] | null = null;
  if (top()?.length && sure(top()![0].cell) < 0.05) {
    await approach();
    if (!alive()) return null;
  } else if (!bonus && top()?.length && (q.split || top()![0].cell.full < SPLIT_THRESHOLD) && !clearOnly(stage)) {
    const third = stage.goals[2][0];
    await search(10, 'survive');
    if (alive()) await search(third, 'third', 1, rule === 2);
    if (alive()) await check();
    if (!alive()) return null;
    const by = (g: number): Told => [...top()!].sort((a, b) => b.cell.goals[g] - a.cell.goals[g] || sure(b.cell) - sure(a.cell) || b.cell.edge - a.cell.edge)[0];
    pair = [by(stage.goals.findIndex(([t]) => t === 10)), by(2)];
  }
  return { told: (top() ?? []).slice(0, 10), pair };
}

export type ArchBattle = { n: number; picks: number; stages: number[]; boss: boolean; last: boolean };
export type ArchRow = { key: string; win: number; clean: number; score: number };
export type ArchTeam = { team: string[]; score: number; win: number };
type Item = { team: string[]; stage: number; packs: string[]; seed: number; count: number };
export type ArchQuery = { plan: (code: string) => UnitPlan; fps: number; bursts: BurstMode };

const archRun = (r: Runner, alive: () => boolean, id: number, items: Item[], q: ArchQuery) => r.spread(items, 6, alive,
  (part, first) => ({ arch: { id, first, items: part.map((x): ArchFight => ({ ...x, team: x.team.map(q.plan) })), options: { fps: q.fps, bursts: q.bursts } } satisfies Arch }),
  (m: Arched) => (m.id === id ? m.arch : undefined));
// the final battle only has to be won; every other one with everyone alive
export const archScore = (b: ArchBattle, o: ArchOut, n: number) => (b.last ? o.wins : o.clean) / n;
export const earlyOf = (bs: ArchBattle[]) => bs.slice(0, (bs.findIndex((b) => b.boss) + 1) || 5);

// one pack per pick, drawn from that pick's pools, the same draw for every team on the same seed
export function blindPacks(picks: string[][], seed: number, upTo: number): string[] {
  const got: string[] = [];
  picks.slice(0, upTo).forEach((list0, i) => {
    const list = list0.filter((x) => !got.includes(x));
    let h = Math.imul(seed ^ 0x9e3779b9, 2654435761) ^ Math.imul(i + 1, 40503);
    h = Math.imul(h ^ (h >>> 15), 2246822507); h ^= h >>> 13;
    if (list.length) got.push(list[(h >>> 0) % list.length]);
  });
  return got;
}

export async function archSimulate(r: Runner, alive: () => boolean, id: number, q: ArchQuery, b: ArchBattle, stages: number[], team: string[], packs: string[]): Promise<ArchRow[]> {
  const n = stages.length > 1 ? 120 : 400;
  const got = await archRun(r, alive, id, stages.map((s) => ({ team, stage: s, packs, seed: 300_000, count: n })), q);
  return stages.map((s, i): ArchRow => ({ key: String(s), win: got[i].wins / n, clean: got[i].clean / n, score: archScore(b, got[i], n) }));
}

export async function archEarly(r: Runner, alive: () => boolean, id: number, q: ArchQuery, early: ArchBattle[], team: string[], packsAt: (b: ArchBattle, seed: number) => string[]): Promise<ArchRow[]> {
  const n = 48;
  const items: Item[] = early.flatMap((b) => b.stages.flatMap((s) => Array.from({ length: n }, (_, k) => ({ team, stage: s, packs: packsAt(b, 400_000 + k), seed: 400_000 + k, count: 1 }))));
  const got = await archRun(r, alive, id, items, q);
  let at = 0;
  return early.map((b): ArchRow => {
    const part = got.slice(at, at + b.stages.length * n); at += part.length;
    const win = part.reduce((x, o) => x + (o?.wins ?? 0), 0) / part.length; const clean = part.reduce((x, o) => x + (o?.clean ?? 0), 0) / part.length;
    return { key: String(b.n), win, clean, score: b.last ? win : clean };
  });
}

export async function archFind(r: Runner, alive: () => boolean, id: number, q: ArchQuery, list: ArchBattle[], pool: string[], packsAt: (b: ArchBattle, seed: number) => string[], report: (p: Progress) => void): Promise<ArchTeam[]> {
  const score = async (teams: string[][], count: number, from: number) => {
    const items: Item[] = teams.flatMap((t) => Array.from({ length: count }, (_, k) => list.map((x) => {
      const seed = 600_000 + from + k;
      return { team: t, stage: x.stages[(from + k) % x.stages.length], packs: packsAt(x, seed), seed, count: 1 };
    })).flat());
    const got = await archRun(r, alive, id, items, q);
    const per = count * list.length;
    return teams.map((_, i): [number, number, number[]] => {
      const part = got.slice(i * per, (i + 1) * per);
      const x = part.reduce((n, o, k) => n + (o ? archScore(list[k % list.length], o, 1) : 0), 0) / per;
      const w = part.reduce((n, o) => n + (o?.wins ?? 0), 0) / per;
      return [x, w, [x]];
    });
  };
  const best: Found[] = await findTeams({ plain: pool, extra: [], must: [] }, 1, score, alive, (p) => { if (alive()) report(p); });
  return best.map((f) => ({ team: f.team, score: f.win, win: f.edge }));
}

// each offer added to the held packs: battles from the next pick to the next boss (everyone alive), and the final battle (won)
export async function archPick(r: Runner, alive: () => boolean, id: number, q: ArchQuery, bs: ArchBattle[], team: string[], held: string[], offers: string[]): Promise<{ rows: ArchRow[]; from: number; to: number; last: boolean } | null> {
  const after = bs.filter((b) => b.picks === held.length + 1);
  const from = after[0] ?? bs.find((b) => b.picks > held.length);
  if (!from) return null;
  const to = bs.find((b) => b.n >= from.n && b.boss) ?? bs[bs.length - 1];
  const ahead = bs.filter((b) => b.n >= from.n && b.n <= to.n);
  const last = bs[bs.length - 1];
  const n = 24;
  const items: Item[] = offers.flatMap((o) => [...ahead.flatMap((b) => b.stages.map((s) => ({ team, stage: s, packs: [...held, o], seed: 700_000, count: n }))), { team, stage: last.stages[0], packs: [...held, o], seed: 710_000, count: 96 }]);
  const got = await archRun(r, alive, id, items, q);
  const per = ahead.reduce((x, b) => x + b.stages.length, 0) + 1;
  const rows = offers.map((o, i): ArchRow => {
    const part = got.slice(i * per, (i + 1) * per);
    let k = 0; let sum = 0; let win = 0;
    for (const b of ahead) {
      let x = 0;
      for (let s = 0; s < b.stages.length; s += 1) { x += archScore(b, part[k], n); win += part[k].wins / n / b.stages.length / ahead.length; k += 1; }
      sum += x / b.stages.length;
    }
    return { key: o, score: sum / ahead.length, win: part[k].wins / 96, clean: win };
  }).sort((a, b) => b.score - a.score || b.win - a.win);
  return { rows, from: from.n, to: to.n, last: to.last };
}

export type { Augment, ArchOut, Found, Progress, QuestCell, WaveStats };
