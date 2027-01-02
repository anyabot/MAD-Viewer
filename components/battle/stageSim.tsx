import { useMemo, useRef, useState } from 'react';
import NextLink from '@/components/appLink';
import { Box, Button, Checkbox, Flex, HStack, Select, Text, VStack } from '@altterisk/game-hub/ui';
import { Panel } from '@altterisk/game-hub';
import { GameIcon } from '@/components/gameIcon';
import { Mission } from '@/components/stageWave';
import { subMissionText, subMissionsOf, stageName, groupLabel, groupWindow } from '@/lib/stages';
import { typeLabel } from '@/lib/characters';
import { PARTY_FIELD, openingImmune, opensWithControl, partyFits, type BattleStage, type BurstMode, type Goal, type UnitPlan } from '@/lib/battle/engine';
import { maxTemplate, minimumTemplate, type Template } from '@/lib/battle/builds';
import { SOLO_RUNS, bonusOf, clearOnly, findStory, measureStory, sure, type Bonus, type Runner, type StoryFound, type StoryStep, type Told } from '@/lib/battle/run';
import type { Progress } from '@/lib/battle/finder';
import type { QuestCell } from '@/lib/battle/worker';
import type { StageEntry } from '@/lib/data';
import { useT } from '@/lib/i18n';
import { BurstSelect, CellView, Face, unitName, Foes, L, Note, Status, TeamEditor, TeamLine, TemplateEditor, TimedRules, num, pct, type Ctx, type Member } from '@/components/battle/parts';

export type Builds = { template: Template; planner: 'off' | 'use' | 'higher'; boxOnly: boolean };
type Result = { stage: number; solo?: QuestCell; found?: StoryFound; prefer?: boolean };
export type EventBonus = { groups: Record<string, Record<string, number>>; max: number; prefer: boolean; setPrefer: (v: boolean) => void };

const teamKey = (t: string[]) => [...t].sort().join();

function goalFallback(ctx: Ctx, [type, n, most]: Goal): string {
  if (type === 10) return L(ctx, 'All partners survive', '파트너 전원 생존', 'パートナー全員生存', '伙伴全员存活');
  if (type === 11) return L(ctx, `Clear within ${n}s`, `${n}초 이내 클리어`, `${n}秒以内にクリア`, `${n}秒内通关`);
  if (type in PARTY_FIELD) {
    const table = { 102: 'division', 104: 'role', 106: 'position', 108: 'attribute' }[type as 102] as 'attribute';
    const kind = typeLabel(ctx.chars.types[table]?.[String(n)] ?? null, ctx.lang) || String(n);
    return most ? L(ctx, `At most ${most} ${kind}`, `${kind} ${most}명 이하`, `${kind}${most}人以下`, `${kind}最多${most}名`) : L(ctx, `No ${kind}`, `${kind} 없이`, `${kind}なし`, `不带${kind}`);
  }
  return L(ctx, 'Clear', '클리어', 'クリア', '通关');
}

export function goalTexts(ctx: Ctx, entry: StageEntry | undefined, stage: BattleStage): string[] {
  const rows = entry ? subMissionsOf(ctx.stages, entry) : [];
  const same = rows.length === stage.goals.length && rows.every((m, i) => m.type === stage.goals[i][0]);
  return stage.goals.map((g, i) => (same
    ? subMissionText(rows[i], ctx.lang, (table, value) => typeLabel(ctx.chars.types[table]?.[String(value)] ?? null, ctx.lang)) || goalFallback(ctx, g)
    : goalFallback(ctx, g)));
}

export function progressText(ctx: Ctx, p?: Progress): string {
  if (!p) return '';
  if (p.kind === 'all') return L(ctx, `Trying every team: ${p.done} of ${p.total}`, `모든 팀 시도: ${p.done} / ${p.total}`, `全チームを試行中: ${p.done} / ${p.total}`, `尝试所有队伍: ${p.done} / ${p.total}`);
  if (p.kind === 'round') {
    const tried = num(p.tried, ctx.lang); const total = num(p.total, ctx.lang);
    return L(ctx, `Round ${p.round} of ${p.rounds}: ${tried} of ${total} teams tried`, `${p.round} / ${p.rounds} 라운드: ${total}개 중 ${tried}개 팀 시도`, `ラウンド ${p.round} / ${p.rounds}: ${total}チーム中 ${tried}チームを試行`, `第${p.round}/${p.rounds}轮: 已尝试${total}支队伍中的${tried}支`);
  }
  return p.fights
    ? L(ctx, `Checking the best teams: ${p.fights} fights each for the top ${p.top}`, `상위 팀 확인: 상위 ${p.top}팀 각 ${p.fights}회`, `上位チームを確認中: 上位${p.top}チームを各${p.fights}回`, `复查最佳队伍: 前${p.top}名各${p.fights}场`)
    : L(ctx, 'Checking the best teams…', '상위 팀 확인 중…', '上位チームを確認中…', '复查最佳队伍…');
}

function stepText(ctx: Ctx, s: StoryStep, goals: string[], stage: BattleStage): string {
  const rule = stage.goals.findIndex(([t]) => t in PARTY_FIELD);
  const head = {
    plain: '',
    rule: L(ctx, `Teams that fit “${goals[rule]}”. `, `“${goals[rule]}”에 맞는 팀. `, `「${goals[rule]}」に合うチーム。`, `符合“${goals[rule]}”的队伍。`),
    any: L(ctx, 'None of those clears, trying any team. ', '조건에 맞는 팀으로는 클리어 불가, 모든 팀 시도. ', '条件に合うチームではクリアできないため全チームを試行。', '符合条件的队伍都无法通关，尝试任意队伍。'),
    weaker: L(ctx, `Nothing clears, trying enemies at ${Math.round((s.foe ?? 1) * 100)}%. `, `클리어 불가, 적 능력 ${Math.round((s.foe ?? 1) * 100)}%로 시도. `, `クリア不可のため敵を${Math.round((s.foe ?? 1) * 100)}%にして試行。`, `无法通关，以${Math.round((s.foe ?? 1) * 100)}%强度的敌人尝试。`),
    survive: L(ctx, 'Team that survives. ', '생존 팀. ', '生存チーム。', '存活队伍。'),
    third: stage.goals[2]?.[0] === 11 ? L(ctx, 'Team that is fast. ', '빠른 팀. ', '速いチーム。', '速度队伍。') : L(ctx, `Team that fits “${goals[2]}”. `, `“${goals[2]}”에 맞는 팀. `, `「${goals[2]}」に合うチーム。`, `符合“${goals[2]}”的队伍。`),
    near: L(ctx, 'Checking how close they are…', '얼마나 근접한지 확인 중…', 'どこまで迫れるか確認中…', '检查差距…'),
    check: L(ctx, 'Checking the finalists…', '최종 후보 확인 중…', '最終候補を確認中…', '复查候选队伍…'),
    straight: L(ctx, `Opening crowd control: teams with ${s.unit ? unitName(ctx, s.unit) : ''}. `, `초반 제어: ${s.unit ? unitName(ctx, s.unit) : ''} 포함 팀. `, `序盤の行動阻害: ${s.unit ? unitName(ctx, s.unit) : ''}を入れたチーム。`, `开场控制：含${s.unit ? unitName(ctx, s.unit) : ''}的队伍。`),
  }[s.step];
  const pass = s.pass ? L(ctx, `Search ${s.pass[0]} of ${s.pass[1]}. `, `검색 ${s.pass[0]}/${s.pass[1]}. `, `検索 ${s.pass[0]}/${s.pass[1]}。`, `第${s.pass[0]}/${s.pass[1]}次搜索。`) : '';
  return pass + head + progressText(ctx, s.progress);
}

function Verdict({ ctx, stage, cell, extra }: { ctx: Ctx; stage: BattleStage; cell: QuestCell; extra?: string }) {
  const weaker = cell.near ? Math.round(100 * (1 - cell.near)) : 0;
  if (extra && sure(cell) > 0) {
    return <Text fontSize="sm" fontWeight="bold">{L(ctx, 'Best simulated result', '최고 시뮬레이션 결과', '最良のシミュレーション結果', '最佳模拟结果')} · {L(ctx, 'Clear', '클리어', 'クリア', '通关')} {pct(sure(cell))} · {extra}</Text>;
  }
  if (cell.full > 0) {
    return <Text fontSize="sm" fontWeight="bold">{clearOnly(stage)
      ? L(ctx, `Best simulated result · Clear ${pct(cell.full)}`, `최고 시뮬레이션 결과 · 클리어 ${pct(cell.full)}`, `最良のシミュレーション結果・クリア ${pct(cell.full)}`, `最佳模拟结果·通关 ${pct(cell.full)}`)
      : L(ctx, `Best simulated result · 3 stars ${pct(cell.full)} · Clear ${pct(sure(cell))}`, `최고 시뮬레이션 결과 · 별 3개 ${pct(cell.full)} · 클리어 ${pct(sure(cell))}`, `最良のシミュレーション結果・星3 ${pct(cell.full)}・クリア ${pct(sure(cell))}`, `最佳模拟结果·三星 ${pct(cell.full)}·通关 ${pct(sure(cell))}`)}</Text>;
  }
  if (sure(cell) > 0) {
    return <Text fontSize="sm" color="orange.200">{L(ctx, `No team found gets 3 stars. The best one clears the stage in ${pct(sure(cell))} of tries.`, `별 3개를 얻는 팀을 찾지 못했습니다. 최고 팀의 클리어율은 ${pct(sure(cell))}입니다.`, `星3を取れるチームは見つかりませんでした。最良のチームのクリア率は${pct(sure(cell))}です。`, `未找到能拿三星的队伍。最佳队伍的通关率为${pct(sure(cell))}。`)}
      {weaker ? ` ${L(ctx, `It would win half of them if the enemies had ${weaker}% less ATK and HP.`, `적의 공격력과 체력이 ${weaker}% 낮으면 절반을 이깁니다.`, `敵の攻撃力と体力が${weaker}%低ければ半分勝てます。`, `若敌人攻击与生命降低${weaker}%，可赢一半。`)}` : ''}</Text>;
  }
  return <Text fontSize="sm" color="orange.200">{L(ctx, 'No team found clears this stage.', '이 스테이지를 클리어하는 팀을 찾지 못했습니다.', 'このステージをクリアできるチームは見つかりませんでした。', '未找到能通关此关卡的队伍。')} {weaker
    ? L(ctx, `The closest one would win half of its tries if the enemies had ${weaker}% less ATK and HP.`, `가장 근접한 팀은 적의 공격력과 체력이 ${weaker}% 낮으면 절반을 이깁니다.`, `最も近いチームは、敵の攻撃力と体力が${weaker}%低ければ半分勝てます。`, `最接近的队伍在敌人攻击与生命降低${weaker}%时可赢一半。`)
    : L(ctx, `The closest one gets ${pct(cell.reached / stage.waves.length)} of the way through on average.`, `가장 근접한 팀의 평균 진행도는 ${pct(cell.reached / stage.waves.length)}입니다.`, `最も近いチームの平均進行度は${pct(cell.reached / stage.waves.length)}です。`, `最接近的队伍平均推进${pct(cell.reached / stage.waves.length)}。`)}</Text>;
}

function Row({ ctx, stage, told, label, goals, effect, onUse }: {
  ctx: Ctx; stage: BattleStage; told: Told; label: string; goals: string[]; effect: (d: string) => string; onUse: () => void;
}) {
  return (
    <Box borderWidth="1px" borderColor="whiteAlpha.200" borderRadius="md" p={2}>
      <Flex gap={2} align="center" justify="space-between" wrap="wrap" mb={1}>
        <TeamLine ctx={ctx} team={told.team} />
        <HStack spacing={2}><Text fontSize="sm" fontWeight="bold">{label}</Text><Button size="xs" variant="outline" onClick={onUse}>{L(ctx, 'Use', '사용', '使う', '使用')}</Button></HStack>
      </Flex>
      <details className="mad-battle-wave">
        <summary>
          <Flex gap={3} wrap="wrap" fontSize="xs" color="gray.300">
            {goals.map((g, i) => <Text as="span" key={i}>{g}: <b>{pct(told.cell.goals[i] ?? 0)}</b></Text>)}
            <Text as="span" color="gray.400">{L(ctx, 'Average time', '평균 시간', '平均時間', '平均时间')} {told.cell.seconds.toFixed(0)}s ▾</Text>
          </Flex>
        </summary>
        <Box pt={2}><CellView ctx={ctx} cell={told.cell} goals={goals} waves={stage.waves.length} effect={effect} summed /></Box>
      </details>
    </Box>
  );
}

function Pair({ ctx, stage, one, pair, split, goals, effect, onUse }: {
  ctx: Ctx; stage: BattleStage; one: QuestCell; pair: [Told, Told]; split: boolean; goals: string[]; effect: (d: string) => string; onUse: (t: string[]) => void;
}) {
  const third = stage.goals[2] ?? stage.goals[0];
  const alive = stage.goals.findIndex(([t]) => t === 10);
  const rate = pair.map((x, i) => x.cell.goals[i ? 2 : alive]);
  const label = third[0] === 11 ? L(ctx, 'Fast', '빠름', '速さ', '速度') : goals[2];
  const survive = L(ctx, 'All survive', '전원 생존', '全員生存', '全员存活');
  const missing = rate.map((x, i) => (x ? '' : i ? label : survive)).filter(Boolean);
  const tries = 1 / rate[0] + 1 / rate[1];
  const same = teamKey(pair[0].team) === teamKey(pair[1].team);
  if (!split && !missing.length && (same || (one.full && tries >= 1 / one.full))) {
    return <Note>{L(ctx, 'Best simulated clears by star', '별별 최고 시뮬레이션 달성률', '星ごとの最良シミュレーション達成率', '各星最佳模拟达成率')} · {survive} {pct(rate[0])} · {label} {pct(rate[1])}</Note>;
  }
  const text = missing.length
    ? L(ctx, `No team found gets the “${missing.join(' / ')}” star.`, `“${missing.join(' / ')}” 별을 얻는 팀을 찾지 못했습니다.`, `「${missing.join(' / ')}」の星を取れるチームは見つかりませんでした。`, `未找到能拿“${missing.join(' / ')}”星的队伍。`)
    : same ? L(ctx, 'The same team is best for both stars.', '두 별 모두 같은 팀이 최적입니다.', '両方の星で同じチームが最適です。', '两颗星的最佳队伍相同。')
      : L(ctx, `About ${num(Math.max(2, tries), ctx.lang)} tries for both${one.full ? `, against ${num(Math.max(1, 1 / one.full), ctx.lang)} for all 3 stars with one team` : ''}.`,
        `두 별에 약 ${num(Math.max(2, tries), ctx.lang)}회${one.full ? ` (한 팀으로 별 3개는 ${num(Math.max(1, 1 / one.full), ctx.lang)}회)` : ''}.`,
        `両方で約${num(Math.max(2, tries), ctx.lang)}回${one.full ? `（1チームで星3は${num(Math.max(1, 1 / one.full), ctx.lang)}回）` : ''}。`,
        `两颗星约需${num(Math.max(2, tries), ctx.lang)}次${one.full ? `（单队三星需${num(Math.max(1, 1 / one.full), ctx.lang)}次）` : ''}。`);
  return (
    <VStack align="stretch" spacing={2} borderWidth="1px" borderColor="accent.700" borderRadius="md" p={2}>
      <Text fontSize="sm" fontWeight="bold">{L(ctx, 'Two teams, one star each', '두 팀, 별 하나씩', '2チームで星を分担', '两队各拿一星')}</Text>
      <Note>{L(ctx, 'Stars are kept between tries.', '별은 재도전해도 유지됩니다.', '星は挑戦ごとに保持されます。', '星数在多次挑战间保留。')} {text}</Note>
      {pair.map((x, i) => (rate[i] && !(same && i) ? (
        <Row key={i} ctx={ctx} stage={stage} told={x} goals={goals} effect={effect} onUse={() => onUse(x.team)}
          label={same ? `${survive} ${pct(rate[0])} · ${label} ${pct(rate[1])}` : `${i ? label : survive} ${pct(rate[i])}`} />
      ) : null))}
    </VStack>
  );
}

export function StageSim({ ctx, kind, battle, stageId, setStageId, team, setTeam, builds, setBuilds, split, setSplit, fps, setFps, bursts, setBursts, roster, planOf, autoPlan, planned, runner, effect, bonus }: {
  ctx: Ctx; kind: 'conquest' | 'archive' | 'event'; bonus?: EventBonus; battle: Record<string, Omit<BattleStage, 'id'>>; stageId: number; setStageId: (id: number) => void;
  team: Member[]; setTeam: (m: Member[]) => void; builds: Builds; setBuilds: (b: Builds) => void; split: boolean; setSplit: (v: boolean) => void;
  fps: 30 | 60; setFps: (v: 30 | 60) => void; bursts: BurstMode; setBursts: (v: BurstMode) => void; roster: string[]; planOf: (m: Member) => UnitPlan; autoPlan: (code: string) => UnitPlan; planned: string[];
  runner: () => Promise<Runner>; effect: (def: string) => string;
}) {
  const t = useT();
  const job = useRef(0);
  const [busy, setBusy] = useState('');
  const [result, setResult] = useState<Result | null>(null);
  const [live, setLive] = useState<Told[] | null>(null);
  const mode = kind === 'conquest' ? 'story' : kind === 'archive' ? 'ascent' : 'event';
  const today = new Date().toISOString().slice(0, 10);
  const entries = useMemo(() => ctx.stages.stages.filter((s) => s.mode === mode && battle[String(s.id)]
    && !(kind !== 'conquest' && (ctx.stages.groups[s.group]?.from ?? '') > today)), [ctx, mode, battle, kind, today]);
  const newest = kind === 'event' ? [...entries].sort((a, b) => (ctx.stages.groups[b.group]?.from ?? '').localeCompare(ctx.stages.groups[a.group]?.from ?? '') || (a.order ?? 0) - (b.order ?? 0))[0] : undefined;
  const entry = entries.find((s) => s.id === stageId) ?? newest ?? entries[0];
  if (!entry) return <Note>{L(ctx, 'No stages.', '스테이지가 없습니다.', 'ステージがありません。', '没有关卡。')}</Note>;
  const stage: BattleStage = { id: entry.id, ...battle[String(entry.id)] };
  const goals = goalTexts(ctx, entry, stage);
  const group = ctx.stages.groups[entry.group];
  const zone = entry.zoneId != null ? ctx.stages.zones[String(entry.zoneId)] : undefined;
  const hard = zone?.difficulty === 'hard';
  const weak = entry.weakAttribute != null ? ctx.chars.types.attribute[String(entry.weakAttribute)] : null;
  const limit = stage.waves.reduce((n, w) => n + w.time, 0);
  const fits = (t: string[]) => stage.goals.every((g) => partyFits(t, g, ctx.chars));
  const top = clearOnly(stage) ? L(ctx, 'Clear', '클리어', 'クリア', '通关') : L(ctx, '3 stars', '별 3개', '星3', '三星');
  const rates = bonus?.groups[entry.group];
  const drop: Bonus | undefined = bonus && rates && Object.keys(rates).length ? { rates, max: bonus.max } : undefined;
  const preferring = !!(drop && bonus?.prefer);
  const bonusText = (t0: string[]) => (drop ? `${L(ctx, 'Bonus', '보너스', 'ボーナス', '加成')} +${bonusOf(drop, t0)}%` : '');

  const chapters = [...new Set(entries.map((s) => ctx.stages.groups[s.group]?.chapter ?? 0))].sort((a, b) => a - b);
  const sameChapter = entries.filter((s) => (ctx.stages.groups[s.group]?.chapter ?? 0) === (group?.chapter ?? 0));
  const diffOf = (s: StageEntry) => (s.zoneId != null ? ctx.stages.zones[String(s.zoneId)]?.difficulty : undefined) ?? 'normal';
  const zones = [...new Set(entries.map((s) => s.group))].map((k) => ctx.stages.groups[k]).filter(Boolean)
    .sort((a, b) => (a.from ? 1 : 0) - (b.from ? 1 : 0) || (b.from ?? '').localeCompare(a.from ?? ''));
  const siblings = entries.filter((s) => (kind === 'conquest' ? s.group === entry.group && diffOf(s) === diffOf(entry) : s.group === entry.group))
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  const pickChapter = (c: number, d = diffOf(entry)) => {
    const list = entries.filter((s) => (ctx.stages.groups[s.group]?.chapter ?? 0) === c);
    const inD = list.filter((s) => diffOf(s) === d);
    const next = (inD.length ? inD : list).sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
    setStageId((next.find((s) => s.order === entry.order) ?? next[0]).id);
  };

  const start = (text: string) => { job.current += 1; setBusy(text); return job.current; };
  const stop = () => { job.current += 1; setBusy(''); setLive(null); };
  const simulate = async () => {
    const id = start(L(ctx, 'Simulating…', '시뮬레이션 중…', 'シミュレーション中…', '模拟中…'));
    const alive = () => id === job.current;
    const r = await runner();
    const [cell] = await measureStory(r, alive, id, stage, [team.map(planOf)], SOLO_RUNS, 500_000, { breakdown: true, fps, bursts });
    if (!alive()) return;
    setBusy(''); setResult({ stage: stage.id, solo: cell });
  };
  const search = async () => {
    const id = start(L(ctx, 'Searching…', '검색 중…', '検索中…', '搜索中…'));
    const alive = () => id === job.current;
    const r = await runner();
    const pool = builds.boxOnly ? roster.filter((c) => planned.includes(c)) : roster;
    const must = team.filter((m) => m.pin && pool.includes(m.code)).map((m) => m.code);
    const plans: Record<string, UnitPlan> = Object.fromEntries(pool.map((c) => [c, autoPlan(c)]));
    for (const m of team) if (m.plan && plans[m.code]) plans[m.code] = m.plan;
    setResult((x) => (x?.stage === stage.id ? { stage: stage.id, solo: x.solo } : null));
    const found = await findStory(r, alive, id, { stage, plans, pool, must, openers: openingImmune(stage, ctx.kits) ? [] : pool.filter((c) => opensWithControl(c, ctx.chars, ctx.kits)), split, fps, bursts, fits, bonus: preferring ? drop : undefined }, (s, told) => { if (alive()) { setBusy(stepText(ctx, s, goals, stage)); setLive(told); } });
    if (!alive() || !found) return;
    setBusy(''); setLive(null);
    setResult((x) => ({ stage: stage.id, solo: x?.stage === stage.id ? x.solo : undefined, found, prefer: preferring }));
  };
  const use = (t: string[]) => { setTeam(t.map((c) => team.find((m) => m.code === c) ?? { code: c })); };
  const shown = result?.stage === stage.id ? result : null;
  const list = live ?? shown?.found?.told ?? null;
  const ranked = live ? preferring : !!shown?.prefer;

  return (
    <VStack align="stretch" spacing={4}>
      <Panel title={L(ctx, 'Stage', '스테이지', 'ステージ', '关卡')}>
        <VStack align="stretch" spacing={3}>
          <Flex gap={2} wrap="wrap">
            {kind === 'conquest' ? (
              <>
                <Select size="sm" w="auto" aria-label={L(ctx, 'Chapter', '챕터', '章', '章节')} value={group?.chapter ?? 0} onChange={(e) => pickChapter(Number(e.target.value))}>
                  {chapters.map((c) => <option key={c} value={c}>{L(ctx, `Chapter ${c}`, `${c}장`, `第${c}章`, `第${c}章`)}</option>)}
                </Select>
                <Select size="sm" w="auto" aria-label={L(ctx, 'Difficulty', '난이도', '難易度', '难度')} value={diffOf(entry)} onChange={(e) => pickChapter(group?.chapter ?? 0, e.target.value)}>
                  {[...new Set(sameChapter.map(diffOf))].map((d) => (
                    <option key={d} value={d}>{d === 'hard' ? L(ctx, 'Hard', '하드', 'ハード', '困难') : L(ctx, 'Normal', '노멀', 'ノーマル', '普通')}</option>
                  ))}
                </Select>
              </>
            ) : (
              <Select size="sm" w="auto" maxW="100%" aria-label={kind === 'event' ? L(ctx, 'Event', '이벤트', 'イベント', '活动') : L(ctx, 'Archive', '아카이브', 'アーカイブ', '档案')} value={entry.group}
                onChange={(e) => { const next = entries.filter((s) => s.group === e.target.value).sort((a, b) => (a.order ?? 0) - (b.order ?? 0)); setStageId((next.find((s) => s.order === entry.order) ?? next[0]).id); }}>
                {zones.map((g) => <option key={g.key} value={g.key}>{[groupLabel(ctx.stages, g, ctx.lang), groupWindow(g)].filter(Boolean).join(' · ')}</option>)}
              </Select>
            )}
            <Select size="sm" w="auto" maxW="100%" aria-label={L(ctx, 'Stage', '스테이지', 'ステージ', '关卡')} value={entry.id} onChange={(e) => setStageId(Number(e.target.value))}>
              {siblings.map((s) => <option key={s.id} value={s.id}>{kind === 'archive' ? L(ctx, `Floor ${s.order}`, `${s.order}층`, `${s.order}階`, `第${s.order}层`) : stageName(ctx.stages, s, ctx.lang)}</option>)}
            </Select>
          </Flex>
          <Flex gap={3} wrap="wrap" align="center" fontSize="sm">
            <Text as={NextLink} href={`/stage?id=${entry.id}`} color="accent.200" fontWeight="bold">{stageName(ctx.stages, entry, ctx.lang)}</Text>
            {entry.recommendLevel && <Text>{L(ctx, 'Recommended', '권장', '推奨', '推荐')} Lv{entry.recommendLevel}</Text>}
            {weak && (
              <HStack spacing={1}>
                <Text>{L(ctx, 'Weak to', '약점', '弱点', '弱点')}</Text>
                <GameIcon manifest={ctx.icons} group="ui" name={weak.icon} size={4} tint={weak.color} reserve={false} />
                <Text>{typeLabel(weak, ctx.lang)}</Text>
              </HStack>
            )}
            <Text>{L(ctx, `${limit}s in total`, `총 ${limit}초`, `合計${limit}秒`, `共${limit}秒`)}</Text>
          </Flex>
          <VStack align="stretch" spacing={1}>
            {(() => {
              const rows = subMissionsOf(ctx.stages, entry);
              return rows.length === stage.goals.length
                ? rows.map((m) => <Mission key={m.id} mission={m} chars={ctx.chars} icons={ctx.icons} lang={ctx.lang} />)
                : goals.map((g) => <Text key={g} fontSize="sm" color="gray.300">★ {g}</Text>);
            })()}
          </VStack>
          <Foes ctx={ctx} waves={stage.waves} />
          {drop && (
            <VStack align="stretch" spacing={1}>
              <Text fontSize="sm" fontWeight="bold">{t('eventsBonusUnits')}</Text>
              <Flex gap={3} wrap="wrap">
                {Object.entries(drop.rates).sort((a, b) => b[1] - a[1]).map(([code, rate]) => (
                  <HStack key={code} spacing={1}><Face ctx={ctx} code={code} size={8} /><Text fontSize="sm">{unitName(ctx, code)} +{rate}%</Text></HStack>
                ))}
              </Flex>
              <Note>{t('eventsBonusNote', { max: drop.max })}</Note>
            </VStack>
          )}
          {kind === 'conquest' && hard && group?.chapter === 16 && (
            <Text fontSize="xs" color="orange.200">{L(ctx, 'In Chapter 16 Hard the simulator has shown higher survival than real runs: a partner can fall in the first wave.', '16장 하드에서는 시뮬레이터의 생존율이 실제보다 높게 나왔습니다. 첫 웨이브에서 파트너가 쓰러질 수 있습니다.', '第16章ハードでは、シミュレーターの生存率が実際より高く出ています。最初のウェーブでパートナーが倒れることがあります。', '第16章困难中，模拟器的存活率高于实战：伙伴可能在第一波倒下。')}</Text>
          )}
        </VStack>
      </Panel>

      <Panel title={L(ctx, 'Builds', '육성', '育成', '养成')}>
        <VStack align="stretch" spacing={3}>
          <Flex gap={2} wrap="wrap" align="center">
            <Button size="xs" variant="outline" onClick={() => setBuilds({ ...builds, template: minimumTemplate() })}>{L(ctx, 'Minimum', '최소', '最低', '最低')}</Button>
            <Button size="xs" variant="outline" onClick={() => setBuilds({ ...builds, template: maxTemplate(ctx.chars) })}>{L(ctx, 'Maxed', '최대', '最大', '满级')}</Button>
            <Select size="sm" w="auto" maxW="100%" aria-label={L(ctx, 'Planner builds', '플래너 육성', 'プランナーの育成', '规划器养成')} value={builds.planner}
              onChange={(e) => setBuilds({ ...builds, planner: e.target.value as Builds['planner'] })}>
              <option value="off">{L(ctx, 'Everyone at these builds', '모두 이 육성으로', '全員この育成で', '全部使用此养成')}</option>
              <option value="use">{L(ctx, 'My Planner builds where I have them', '플래너에 있으면 내 육성', 'プランナーにあれば自分の育成', '规划器中有的用我的养成')}</option>
              <option value="higher">{L(ctx, 'The higher of these and my Planner builds', '이 육성과 플래너 중 높은 쪽', 'この育成とプランナーの高い方', '取此养成与规划器的较高者')}</option>
            </Select>
          </Flex>
          <TemplateEditor ctx={ctx} value={builds.template} onChange={(t) => setBuilds({ ...builds, template: t })} />
          <Checkbox size="sm" isChecked={builds.boxOnly} onChange={(e) => setBuilds({ ...builds, boxOnly: e.target.checked })}>
            {L(ctx, `Search only partners in my Planner (${planned.length})`, `플래너에 있는 파트너만 검색 (${planned.length})`, `プランナーにいるパートナーだけ検索（${planned.length}）`, `只搜索规划器中的伙伴（${planned.length}）`)}
          </Checkbox>
          <Note>{L(ctx, 'The Planner keeps no affection: partners from it use the affection above.', '플래너에는 호감도가 없어 위의 호감도를 씁니다.', 'プランナーにはアフェクションがないため、上の値を使います。', '规划器不记录好感，使用上方的好感值。')}</Note>
        </VStack>
      </Panel>

      <Panel title={L(ctx, 'My team', '내 팀', '自分のチーム', '我的队伍')}>
        <VStack align="stretch" spacing={3}>
          <TeamEditor ctx={ctx} members={team} onChange={setTeam} planOf={planOf} roster={roster} pinnable />
          <Flex gap={2} wrap="wrap" align="center">
            <Button size="sm" colorScheme="accent" isDisabled={!!busy || !team.length} onClick={() => { void simulate(); }}>{L(ctx, 'Simulate', '시뮬레이션', 'シミュレーション', '模拟')}</Button>
            <Button size="sm" variant="outline" isDisabled={!!busy} onClick={() => { void search(); }}>{L(ctx, 'Find the best team', '최적 팀 찾기', '最適なチームを探す', '寻找最佳队伍')}</Button>
            {drop && bonus && (
              <Checkbox size="sm" isChecked={bonus.prefer} onChange={(e) => bonus.setPrefer(e.target.checked)}>{L(ctx, 'Prefer bonus units', '보너스 대상 우선', 'ボーナス対象を優先', '优先加成单位')}</Checkbox>
            )}
            {!clearOnly(stage) && !preferring && (
              <Checkbox size="sm" isChecked={split} onChange={(e) => setSplit(e.target.checked)}>{L(ctx, 'Split stars between two teams', '두 팀으로 별 나눠 얻기', '2チームで星を分担', '两队分别拿星')}</Checkbox>
            )}
            <Select size="sm" w="auto" aria-label={L(ctx, 'Frame rate', '프레임', 'フレームレート', '帧率')} value={fps} onChange={(e) => setFps(Number(e.target.value) === 30 ? 30 : 60)}>
              <option value={60}>60 fps</option>
              <option value={30}>30 fps</option>
            </Select>
            <BurstSelect ctx={ctx} value={bursts} onChange={setBursts} />
          </Flex>
          {bursts === 'timed' && team.length > 0 && <TimedRules ctx={ctx} team={team.map((m) => m.code)} waves={stage?.waves.length ?? 1} />}
          {busy && <Status ctx={ctx} text={busy} onStop={stop} />}
        </VStack>
      </Panel>

      {shown?.solo && (
        <Panel title={L(ctx, 'My team, simulated', '내 팀 시뮬레이션', '自分のチームのシミュレーション', '我的队伍模拟结果')}>
          <VStack align="stretch" spacing={2}>
            <Text fontSize="md" fontWeight="bold">{[`${top} ${pct(shown.solo.full)}`, bonusText(team.map((m) => m.code))].filter(Boolean).join(' · ')}</Text>
            <CellView ctx={ctx} cell={shown.solo} goals={goals} waves={stage.waves.length} effect={effect} />
            <Note>{L(ctx, `${SOLO_RUNS} simulated runs.`, `${SOLO_RUNS}회 시뮬레이션.`, `${SOLO_RUNS}回のシミュレーション。`, `模拟${SOLO_RUNS}次。`)}</Note>
          </VStack>
        </Panel>
      )}

      {list && (
        <Panel title={L(ctx, 'Best teams found', '찾은 최적 팀', '見つかった最適なチーム', '找到的最佳队伍')}>
          <VStack align="stretch" spacing={2}>
            {!live && list[0] && <Verdict ctx={ctx} stage={stage} cell={list[0].cell} extra={shown?.prefer ? bonusText(list[0].team) : undefined} />}
            {!live && shown?.prefer && <Note>{L(ctx, 'Ranked by clear rate × drop bonus.', '클리어율 × 드롭 보너스 순.', 'クリア率 × ドロップボーナス順。', '按通关率×掉落加成排序。')}</Note>}
            {!live && shown?.found?.pair && list[0] && (
              <Pair ctx={ctx} stage={stage} one={list[0].cell} pair={shown.found.pair} split={split} goals={goals} effect={effect} onUse={use} />
            )}
            {list.filter((x) => x.cell).map((x, k) => (
              <Row key={teamKey(x.team)} ctx={ctx} stage={stage} told={x} goals={goals} effect={effect} onUse={() => use(x.team)}
                label={[`${k + 1}. ${ranked ? `${L(ctx, 'Clear', '클리어', 'クリア', '通关')} ${pct(sure(x.cell))}` : `${top} ${pct(x.cell.full)}`}`, bonusText(x.team)].filter(Boolean).join(' · ')} />
            ))}
            {!live && !list.length && <Note>{L(ctx, 'No team fits: check the kept partners and the Planner filter.', '맞는 팀이 없습니다. 고정한 파트너와 플래너 필터를 확인하세요.', '条件に合うチームがありません。固定したパートナーとプランナーの絞り込みを確認してください。', '没有符合的队伍：请检查保留的伙伴和规划器筛选。')}</Note>}
          </VStack>
        </Panel>
      )}
    </VStack>
  );
}
