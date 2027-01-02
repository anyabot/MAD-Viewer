// A team member is a unit code, or `code+kind` for the one unit that gets the investment.
export type Found = { team: string[]; win: number; edge: number; each: number[] };
export type Progress = { kind: 'all'; done: number; total: number } | { kind: 'round'; round: number; rounds: number; tried: number; total: number } | { kind: 'check'; fights: number; top: number };
export type Scorer = (teams: string[][], count: number, from: number) => Promise<[win: number, edge: number, each: number[]][]>;
// `enough` stops once this many teams won every fight; teams `allow` refuses are never built or fought; `rounds` shortens the search
export type Pool = { plain: string[]; extra: string[]; must: string[]; enough?: number; allow?: (team: string[]) => boolean; rounds?: number };

const SIZE = 5;
const EXHAUST = 5000;
const ROUNDS = 12;
const KEEP = 24;
const TRIED = 420;
const GROUPS = 6;
const TRIES = [1, 1, 2];
const APART = 8;

export const codeOf = (member: string) => member.split(/[+@]/)[0];
const key = (t: string[]) => [...t].sort().join();
// wins first; the HP lead gives a direction while every candidate still loses, or already wins
const rank = (f: Found) => f.win + 0.5 * f.edge;
// the final order: win rate in steps of 2 points, then the HP lead
const byOdds = (a: Found, b: Found) => Math.round(b.win * 50) - Math.round(a.win * 50) || b.edge - a.edge;
const choose = (n: number, k: number) => { let r = 1; for (let i = 1; i <= k; i += 1) r = (r * (n - k + i)) / i; return Math.round(r); };

function combos(list: string[], k: number): string[][] {
  if (k <= 0) return [[]];
  return list.flatMap((c, i) => combos(list.slice(i + 1), k - 1).map((rest) => [c, ...rest]));
}

// small pools are tried completely, larger ones by changing the best teams so far; with extras every team holds exactly one
export async function findTeams(
  pool: Pool, foes: number, score: Scorer, alive: () => boolean, report: (progress: Progress, best: Found[] | null) => void, random: () => number = Math.random,
): Promise<Found[]> {
  const { plain } = pool;
  // fights per scored set: fewer each when there are many sets
  const quick = foes >= 5 ? 1 : foes >= 2 ? 2 : 4;
  const mid = Math.max(6, Math.ceil(60 / foes));
  const full = Math.max(100, Math.ceil(1000 / foes));
  const owned = new Set(plain);
  const raised = new Set(pool.extra.map(codeOf).filter((c) => !owned.has(c)));
  const must = pool.must.filter((c) => owned.has(c) || raised.has(c));
  const needed = must.filter((c) => !owned.has(c));
  const size = Math.min(SIZE, plain.length + (raised.size ? 1 : 0));
  if (!size || must.length > size || needed.length > 1) return [];
  const extras = needed.length ? pool.extra.filter((e) => codeOf(e) === needed[0])
    : must.length === size ? pool.extra.filter((e) => must.includes(codeOf(e)))
      // a box that cannot fill the team on its own needs the new unit to fill it
      : plain.length < size ? pool.extra.filter((e) => raised.has(codeOf(e))) : pool.extra;
  const any = <T>(list: T[]): T => list[Math.floor(random() * list.length)];
  const allow = pool.allow ?? (() => true);

  // the extra, then the required units, then as many of `keep` as fit, then random ones
  const compose = (extra: string | null, keep: string[]): string[] => {
    const taken = new Set(extra ? [codeOf(extra)] : []);
    const team = extra ? [extra] : [];
    const put = (c: string) => { if (team.length < size && owned.has(c) && !taken.has(c)) { team.push(c); taken.add(c); } };
    must.forEach(put);
    keep.forEach(put);
    const rest = plain.filter((c) => !taken.has(c));
    while (team.length < size && rest.length) put(rest.splice(Math.floor(random() * rest.length), 1)[0]);
    return team;
  };
  // a refused team is rebuilt with fewer of `keep`
  const build = (extra: string | null, keep: string[]): string[] => {
    let team = compose(extra, keep);
    for (let i = 1; i <= 40 && !allow(team); i += 1) team = compose(extra, keep.filter(() => random() > i / 40));
    return team;
  };
  const change = (team: string[]): string[] => {
    let extra = team.find((c) => c.includes('+')) ?? null;
    let keep = team.map(codeOf).filter((c) => c !== (extra && codeOf(extra)));
    if (extra && random() < 0.35) {
      const old = codeOf(extra);
      extra = any(extras);
      // moving the investment usually keeps the unit that had it
      if (random() < 0.7) keep = [old, ...keep];
      return build(extra, keep);
    }
    const loose = keep.filter((c) => !must.includes(c));
    for (let n = random() < 0.25 ? 2 : 1; n > 0 && loose.length; n -= 1) {
      const out = loose.splice(Math.floor(random() * loose.length), 1)[0];
      const fresh = plain.filter((c) => !keep.includes(c) && c !== (extra && codeOf(extra)));
      if (fresh.length) keep = keep.map((c) => (c === out ? any(fresh) : c));
    }
    return build(extra, keep);
  };

  const seen = new Map<string, Found>();
  const measure = async (teams: string[][], count: number, from: number) => {
    const s = await score(teams, count, from);
    return teams.map((team, i): Found => ({ team, win: s[i]?.[0] ?? 0, edge: s[i]?.[1] ?? -1, each: s[i]?.[2] ?? [] }));
  };
  const top = (n: number) => [...seen.values()].sort((a, b) => rank(b) - rank(a)).slice(0, n);
  // `a` from n fights and the same teams' `more` from m other fights
  const pooled = (a: Found, n: number, more: Found, m: number): Found => {
    const mix = (x: number, y: number) => (x * n + y * m) / (n + m);
    return { team: a.team, win: mix(a.win, more.win), edge: mix(a.edge, more.edge), each: a.each.map((x, i) => mix(x, more.each[i])) };
  };
  const add = async (teams: string[][]) => {
    const fresh = new Map<string, string[]>();
    for (const t of teams) { const k = key(t); if (!seen.has(k) && allow(t)) fresh.set(k, t); }
    if (!fresh.size) return;
    const list = await measure([...fresh.values()], TRIES[0], 1);
    const depth = list.map(() => TRIES[0]);
    let fought = TRIES[0];
    // only teams that could still be among the best get more fights
    for (const count of TRIES.slice(1)) {
      if (fought >= quick || !alive()) break;
      const bar = [...seen.values(), ...list].map(rank).sort((a, b) => b - a)[KEEP * 3] ?? -Infinity;
      const near = list.flatMap((f, i) => (depth[i] === fought && rank(f) >= bar - 0.1 ? [i] : []));
      const more = await measure(near.map((i) => list[i].team), count, 1 + fought);
      near.forEach((i, k) => { list[i] = pooled(list[i], fought, more[k], count); depth[i] += count; });
      fought += count;
    }
    for (const f of list) seen.set(key(f.team), f);
  };
  const settled = () => { if (!pool.enough) return false; const best = top(pool.enough); return best.length === pool.enough && best.every((f) => f.win >= 1); };
  const heads: (string | null)[] = extras.length ? extras : [null];
  const open = (e: string | null) => {
    const code = e && codeOf(e);
    const fixed = must.filter((c) => c !== code);
    return { fixed, free: plain.filter((c) => c !== code && !fixed.includes(c)), k: size - fixed.length - (e ? 1 : 0) };
  };
  const total = heads.reduce((n, e) => { const o = open(e); return n + choose(o.free.length, o.k); }, 0);
  if (total <= EXHAUST) {
    const all = heads.flatMap((e) => { const o = open(e); return combos(o.free, o.k).map((t) => [...(e ? [e] : []), ...o.fixed, ...t]); }).filter(allow);
    for (let i = 0; i < all.length && alive() && !settled(); i += 400) {
      await add(all.slice(i, i + 400));
      report({ kind: 'all', done: Math.min(i + 400, all.length), total: all.length }, top(5));
    }
  } else {
    // separate groups first, so one good team does not pull the whole search to itself
    const groups = Array.from({ length: GROUPS }, () => new Set<string>());
    const grow = async (g: Set<string>, teams: string[][]) => { for (const t of teams) { const k = key(t); if (!seen.has(k) && allow(t)) g.add(k); } await add(teams); };
    for (const g of groups) await grow(g, Array.from({ length: Math.ceil((TRIED * 2) / GROUPS) }, () => build(extras.length ? any(extras) : null, [])));
    const rounds = pool.rounds ?? ROUNDS;
    for (let round = 1; round <= rounds && alive() && !settled(); round += 1) {
      const apart = round <= APART;
      const teams = (apart ? groups : [null]).map((g) => {
        const best = g ? [...g].map((k) => seen.get(k)!).sort((x, y) => rank(y) - rank(x)).slice(0, KEEP) : top(KEEP * 2);
        // better teams are varied more often
        return Array.from({ length: Math.ceil(TRIED / (apart ? GROUPS : 1)) }, () => (best.length ? change(best[Math.floor(best.length * random() ** 1.7)].team) : build(extras.length ? any(extras) : null, [])));
      });
      if (apart) { teams.forEach((list, i) => { for (const t of list) { const k = key(t); if (!seen.has(k) && allow(t)) groups[i].add(k); } }); }
      await add(teams.flat());
      if (!alive()) break;
      report({ kind: 'round', round, rounds, tried: seen.size, total }, top(5));
    }
  }
  if (!alive()) return top(10);
  // fresh fights for the finalists, so a lucky early score does not decide
  report({ kind: 'check', fights: 0, top: 0 }, top(5));
  const steps: [teams: number, fights: number][] = [[80, Math.ceil(mid * 0.4)], [32, Math.ceil(mid * 1.2)], [12, Math.ceil(full * 0.15)], [5, Math.ceil(full * 0.4)]];
  let ranked = top(steps[0][0]);
  let fought = 0;
  for (const [n, count] of steps) {
    const head = ranked.slice(0, n);
    const more = await measure(head.map((f) => f.team), count, 10_000 + fought);
    if (!alive()) break;
    const next = head.map((f, i) => (fought ? pooled(f, fought, more[i], count) : more[i])).sort(byOdds);
    fought += count;
    ranked = [...next, ...ranked.slice(n)];
    report({ kind: 'check', fights: fought * foes, top: Math.min(n, next.length) }, ranked.slice(0, 5));
  }
  return ranked.slice(0, 10);
}
