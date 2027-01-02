import { fight, partyFits, prepareArchive, prepareStage, type Augment, type BattleStage, type Kits, type Options, type UnitPlan, type WaveRow } from '@/lib/battle/engine';
import type { CharacterData } from '@/lib/data';

// `foe` scales the enemies' ATK and HP; `aim` is the goal type (10 survive, 11 speed) that `edge` leads to, else all three stars; `alive` makes `edge` how far a run got with everyone alive
export type Quest = { id: number; first: number; stage: BattleStage; aim?: number; foe?: number; alive?: boolean; breakdown?: boolean; teams: UnitPlan[][]; from: number; count: number; options: Partial<Options> };
// losses: "fallen codes|source codes" -> runs; controls: "caster|effect|target" -> [runs it happened, runs the wave was cleared with everyone alive]
export type WaveStats = { losses: Record<string, number>; controls: Record<string, [attempts: number, intact: number]> };
// `cleared` / `deathless`: runs that got past each wave, and got past it with everyone alive
export type QuestCell = { breakdown?: WaveStats[]; deathless: number[]; cleared: number[]; runs: number; full: number; goals: number[]; edge: number; seconds: number; reached: number; near?: number; units: [code: string, damage: number, alive: number][] };
export type Quested = { id: number; first: number; quests: QuestCell[] };
export type ArchStage = { id: number; group: number; waves: WaveRow[] };
export type ArchFight = { team: UnitPlan[]; stage: number; packs: string[]; seed: number; count: number };
export type Arch = { id: number; first: number; items: ArchFight[]; options: Partial<Options> };
// `clean` = won with every team member alive
export type ArchOut = { wins: number; clean: number; seconds: number };
export type Arched = { id: number; first: number; arch: ArchOut[] };
export type Setup = { data: CharacterData; kits: Kits };
export type ArchSetup = { stages: Record<number, ArchStage>; augments: Record<string, Augment> };

let data: CharacterData;
let kits: Kits;
let archive: ArchSetup | null = null;
const post = (m: Quested | Arched) => (self as unknown as Worker).postMessage(m);

function quest(q: Quest): QuestCell[] {
  const { count, foe = 1 } = q;
  const stage = foe === 1 ? q.stage : { ...q.stage, waves: q.stage.waves.map((w) => ({ ...w, foes: w.foes.map((f) => ({ ...f, stats: f.stats.map((v, i) => (i === 1 || i === 3 ? v * foe : v)) })) })) };
  const limit = stage.waves.reduce((n, w) => n + w.time, 0);
  return q.teams.map((team): QuestCell => {
    const breakdown = q.breakdown ? stage.waves.map((): WaveStats => ({ losses: {}, controls: {} })) : undefined;
    const events = breakdown?.map(() => new Set<string>());
    const options: Partial<Options> = events ? { ...q.options, onControl: (wave, caster, effect, target) => { events[wave].add(`${caster}|${effect}|${target}`); } } : q.options;
    const m = prepareStage(team, stage, data, kits, options);
    const deathless = stage.waves.map(() => 0);
    const cleared = stage.waves.map(() => 0);
    const fits = stage.goals.map((g) => partyFits(team.map((u) => u.code), g, data));
    const out: QuestCell = { breakdown, deathless, cleared, runs: count, full: 0, goals: stage.goals.map(() => 0), edge: 0, seconds: 0, reached: 0, units: team.map((u) => [u.code, 0, 0]) };
    for (let i = 0; i < count; i += 1) {
      if (events) for (const group of events) group.clear();
      const r = fight(m, q.from + i);
      const ours = r.units.filter((u) => u.side === 1 && team.some((p) => p.code === u.code));
      const dead = ours.filter((u) => u.diedAt !== null).length;
      const passed = r.win ? stage.waves.length : r.waves.length - 1;
      for (let wave = 0; wave < passed; wave += 1) cleared[wave] += 1;
      let intact = passed;
      for (const u of ours) if (u.deathWave !== undefined) intact = Math.min(intact, u.deathWave);
      for (let wave = 0; wave < intact; wave += 1) deathless[wave] += 1;
      if (events && breakdown) {
        const first = Math.min(...ours.map((u) => u.diedAt ?? Infinity));
        if (Number.isFinite(first)) {
          const fallen = ours.filter((u) => u.diedAt === first);
          const source = [...new Set(fallen.map((u) => u.defeatedBy).filter(Boolean))].join('+');
          const key = `${fallen.map((u) => u.code).join('+')}|${source}`;
          const losses = breakdown[fallen[0].deathWave!].losses;
          losses[key] = (losses[key] ?? 0) + 1;
        }
        for (let wave = 0; wave <= intact && wave < events.length; wave += 1) {
          for (const action of events[wave]) {
            const counts = breakdown[wave].controls[action] ??= [0, 0];
            counts[0] += 1;
            if (wave < intact) counts[1] += 1;
          }
        }
      }
      const stars = stage.goals.map(([type, most], k) => r.win && fits[k] && (type === 10 ? dead < most : type === 11 ? r.seconds <= most : true));
      const reached = r.waves.reduce((n, x) => n + x, 0);
      stars.forEach((ok, k) => { if (ok) out.goals[k] += 1 / count; });
      if (stars.every(Boolean)) out.full += 1 / count;
      // later waves weigh five times the one before, and the wave of the first death counts half of the HP taken off it
      const weight = (w: number) => 5 ** w;
      const whole = stage.waves.reduce((n, _w, w) => n + weight(w), 0);
      const alive = q.alive ? (stars.every(Boolean) ? 1 + 0.1 * (1 - r.seconds / limit)
        : (0.9 * (stage.waves.slice(0, intact).reduce((n, _w, w) => n + weight(w), 0) + (intact < stage.waves.length ? 0.5 * weight(intact) * (r.waves[intact] ?? 0) : 0))) / whole) : 0;
      // every clear beats every loss, then stars, survivors and speed
      out.edge += q.alive ? alive / count : (r.win ? q.aim === 10 ? 0.2 + 0.7 * (1 - dead / team.length) : q.aim === 11 ? 0.2 + 0.7 * (1 - r.seconds / limit) : 0.1 * stars.filter(Boolean).length + 0.4 * (1 - dead / team.length) + 0.2 * (1 - r.seconds / limit) : (0.9 * reached) / stage.waves.length - 1) / count;
      out.seconds += r.seconds / count;
      out.reached += reached / count;
      for (const u of ours) { const row = out.units.find((x) => x[0] === u.code)!; row[1] += u.damage / count; row[2] += (u.diedAt === null ? 1 : 0) / count; }
    }
    return out;
  });
}

function arch(a: Arch, from: ArchSetup): ArchOut[] {
  return a.items.map((x): ArchOut => {
    const m = prepareArchive(x.team, from.stages[x.stage], x.packs.map((p) => from.augments[p]), data, kits, a.options);
    const r: ArchOut = { wins: 0, clean: 0, seconds: 0 };
    for (let i = 0; i < x.count; i += 1) {
      const f = fight(m, x.seed + i);
      r.seconds += f.seconds;
      if (!f.win) continue;
      r.wins += 1;
      if (!f.units.some((u) => u.side === 1 && x.team.some((p) => p.code === u.code) && u.diedAt !== null)) r.clean += 1;
    }
    return r;
  });
}

self.onmessage = (e: MessageEvent<{ setup?: Setup; archive?: ArchSetup; quest?: Quest; arch?: Arch }>) => {
  const { setup, quest: q, arch: a } = e.data;
  if (setup) { ({ data, kits } = setup); return; }
  if (e.data.archive) { archive = e.data.archive; return; }
  if (q) { post({ id: q.id, first: q.first, quests: quest(q) }); return; }
  if (a && archive) post({ id: a.id, first: a.first, arch: arch(a, archive) });
};
