import { useMemo, useRef, useState } from 'react';
import { Box, Button, Checkbox, Flex, HStack, Select, Table, Tbody, Td, Text, Th, Thead, Tr, VStack } from '@altterisk/game-hub/ui';
import { Panel } from '@altterisk/game-hub';
import type { Augment, BurstMode, UnitPlan, WaveRow } from '@/lib/battle/engine';
import { archEarly, archFind, archPick, archSimulate, blindPacks, earlyOf, type ArchBattle, type ArchRow, type ArchTeam, type Runner } from '@/lib/battle/run';
import type { ArchiveIndex } from '@/lib/data';
import { gameText, type GameLang } from '@/lib/gameText';
import { isFuture } from '@/lib/spoilers';
import { BurstSelect, Face, Foes, L, Note, Status, TeamLine, TimedRules, byLine, pct, unitName, type Ctx } from '@/components/battle/parts';
import { progressText } from '@/components/battle/stageSim';

export type BattleArchive = { stages: Record<string, { group: number; waves: WaveRow[] }>; augments: Record<string, Augment> };
export type InfState = { season: number; diff: number; team: string[]; packs: string[]; battle: number; variant: number; offers: string[]; lift: boolean; blind: boolean };
type View = { kind: 'battle' | 'early' | 'pick'; title: string; note?: string; rows?: ArchRow[]; labels?: Record<string, string> } | { kind: 'teams'; title: string; note?: string; teams: ArchTeam[] };

export function InfinitySim({ ctx, site, battle, state, set, roster, planFor, runner, gameLang, hide, fps, bursts, setBursts }: {
  ctx: Ctx; site: ArchiveIndex; battle: BattleArchive; state: InfState; set: (s: InfState) => void; roster: (codes: string[]) => string[];
  planFor: (code: string, m: ArchiveIndex['seasons'][number]['minimum']) => UnitPlan; runner: () => Promise<Runner>; gameLang: GameLang; hide: boolean; fps: 30 | 60; bursts: BurstMode; setBursts: (v: BurstMode) => void;
}) {
  const job = useRef(0);
  const [busy, setBusy] = useState('');
  const [view, setView] = useState<View | null>(null);
  const seasons = useMemo(() => site.seasons.filter((s) => !(hide && isFuture(s.open?.start))).sort((a, b) => b.id - a.id), [site, hide]);
  const byGroup = useMemo(() => {
    const out = new Map<number, number[]>();
    for (const [id, s] of Object.entries(battle.stages)) out.set(s.group, [...(out.get(s.group) ?? []), Number(id)].sort((a, b) => a - b));
    return out;
  }, [battle]);
  const now = Date.now();
  const season = seasons.find((s) => s.id === state.season)
    ?? seasons.find((s) => s.open && Date.parse(s.open.start) <= now && now <= Date.parse(s.open.end)) ?? seasons[0];
  if (!season) return <Note>{L(ctx, 'No seasons.', '시즌이 없습니다.', 'シーズンがありません。', '没有赛季。')}</Note>;
  const difficulty = season.difficulties.find((d) => d.difficulty === state.diff) ?? season.difficulties[0];
  const nodes = [...(difficulty?.nodes ?? [])].sort((a, b) => a.order - b.order);
  const picks: string[][] = [];
  const bs: ArchBattle[] = [];
  for (const n of nodes) {
    if (n.type === 'augment') { picks.push([...new Set((n.pools ?? []).flatMap((p) => (site.pools[p] ?? []).map(String)))].filter((x) => battle.augments[x])); continue; }
    const stages = (n.groups ?? []).flatMap((g) => byGroup.get(Number(g.split(':')[1])) ?? []);
    if (stages.length) bs.push({ n: bs.length + 1, picks: picks.length, stages, boss: stages.length === 1, last: false });
  }
  if (bs.length) bs[bs.length - 1].last = true;
  const b = bs[state.battle - 1] ?? bs[0];
  const early = earlyOf(bs);
  const team = state.team.filter((c) => season.support.includes(c));
  const partners = roster(season.support).sort(byLine(ctx));
  const all = [...new Set(picks.flat())];
  const next = picks[state.packs.length];
  const packName = (id: string) => gameText(site.augments[id]?.name, gameLang) || id;
  const packText = (id: string) => (gameText(site.augments[id]?.desc, gameLang) || '').replace(/<[^>]+>/g, '');
  const stageText = (id: number) => (battle.stages[String(id)]?.waves[0]?.foes ?? []).map((f) => unitName(ctx, f.code)).join(', ');
  const q = { plan: (code: string) => planFor(code, season.minimum), fps, bursts };
  const packsAt = (x: ArchBattle, seed: number) => (state.blind ? blindPacks(picks, seed, x.picks) : state.packs.slice(0, x.picks));
  const put = (patch: Partial<InfState>) => { job.current += 1; setBusy(''); setView(null); set({ ...state, ...patch }); };
  const battleLabel = (x: ArchBattle) => `${L(ctx, `Battle ${x.n}`, `전투 ${x.n}`, `戦闘${x.n}`, `战斗${x.n}`)}${x.last ? L(ctx, ', final boss', ', 최종 보스', '・最終ボス', '，最终首领') : x.boss ? L(ctx, ', boss', ', 보스', '・ボス', '，首领') : ''} · ${L(ctx, `${x.picks} pack${x.picks === 1 ? '' : 's'} by then`, `그때까지 팩 ${x.picks}개`, `その時点でパック${x.picks}個`, `届时${x.picks}个卡包`)}`;
  const shown = state.variant && b ? b.stages.filter((s) => s === state.variant) : b?.stages ?? [];
  const m = season.minimum;

  const start = (text: string) => { job.current += 1; setBusy(text); setView(null); return job.current; };
  const finish = (id: number, v: View) => { if (id !== job.current) return; setBusy(''); setView(v); };
  const simulate = async () => {
    if (!b || !team.length) return;
    const id = start(L(ctx, 'Simulating…', '시뮬레이션 중…', 'シミュレーション中…', '模拟中…'));
    const rows = await archSimulate(await runner(), () => id === job.current, id, q, b, shown, team, state.packs);
    finish(id, { kind: 'battle', title: `${battleLabel(b)}`, rows, labels: Object.fromEntries(shown.map((s) => [String(s), shown.length > 1 ? stageText(s) : L(ctx, 'This battle', '이 전투', 'この戦闘', '本场战斗')])) });
  };
  const checkEarly = async () => {
    if (!team.length || !early.length) return;
    const id = start(L(ctx, 'Simulating the early game…', '초반 시뮬레이션 중…', '序盤をシミュレーション中…', '模拟前期…'));
    const rows = await archEarly(await runner(), () => id === job.current, id, q, early, team, packsAt);
    const whole = rows.reduce((x, r) => x * r.score, 1);
    finish(id, {
      kind: 'early', title: L(ctx, `Battles 1–${early.length}`, `전투 1–${early.length}`, `戦闘1–${early.length}`, `战斗1–${early.length}`) + (state.blind ? L(ctx, ', random packs', ', 무작위 팩', '・ランダムなパック', '，随机卡包') : ''),
      note: L(ctx, `All of them with everyone alive: ${pct(whole)} (each battle counted on its own).`, `모두 전원 생존: ${pct(whole)} (전투별 독립 계산).`, `すべて全員生存: ${pct(whole)}（戦闘ごとに独立して計算）。`, `全部全员存活: ${pct(whole)}（各战斗独立计算）。`),
      rows, labels: Object.fromEntries(early.map((x) => [String(x.n), battleLabel(x)])),
    });
  };
  const find = async (isEarly: boolean) => {
    const list = isEarly ? early : b ? [b] : [];
    if (!list.length) return;
    const id = start(L(ctx, 'Searching…', '검색 중…', '検索中…', '搜索中…'));
    const alive = () => id === job.current;
    const teams = await archFind(await runner(), alive, id, q, list, partners, isEarly ? packsAt : () => state.packs, (p) => setBusy(`${L(ctx, 'Searching…', '검색 중…', '検索中…', '搜索中…')} ${progressText(ctx, p)}`));
    finish(id, {
      kind: 'teams', teams,
      title: isEarly ? L(ctx, `Best starting teams for battles 1–${list.length}`, `전투 1–${list.length} 최적 시작 팀`, `戦闘1–${list.length}の最適な初期チーム`, `战斗1–${list.length}的最佳初始队伍`) : L(ctx, `Best teams for battle ${b!.n}`, `전투 ${b!.n} 최적 팀`, `戦闘${b!.n}の最適なチーム`, `战斗${b!.n}的最佳队伍`),
      note: list.some((x) => x.last) ? L(ctx, 'Ranked by wins on the final battle.', '최종 전투 승률 순.', '最終戦闘の勝率順。', '按最终战斗胜率排序。') : L(ctx, 'Ranked by fights won with everyone alive.', '전원 생존 승리 비율 순.', '全員生存での勝率順。', '按全员存活的胜率排序。'),
    });
  };
  const compare = async () => {
    if (!team.length || !state.offers.length) return;
    const id = start(L(ctx, 'Comparing the packs…', '팩 비교 중…', 'パックを比較中…', '比较卡包…'));
    const out = await archPick(await runner(), () => id === job.current, id, q, bs, team, state.packs, state.offers);
    if (!out) { finish(id, { kind: 'pick', title: '', rows: [] }); return; }
    finish(id, {
      kind: 'pick', rows: out.rows, labels: Object.fromEntries(state.offers.map((o) => [o, packName(o)])),
      title: L(ctx, `Pick ${state.packs.length + 1}: battles ${out.from}–${out.to} and the final battle`, `${state.packs.length + 1}번째 선택: 전투 ${out.from}–${out.to}와 최종 전투`, `${state.packs.length + 1}回目の選択: 戦闘${out.from}–${out.to}と最終戦闘`, `第${state.packs.length + 1}次选择: 战斗${out.from}–${out.to}与最终战斗`),
      note: L(ctx, `My team with each pack added to the ${state.packs.length} I have. “Battles ahead” = fights won with everyone alive.`, `보유한 팩 ${state.packs.length}개에 각 팩을 더한 내 팀. “앞의 전투” = 전원 생존 승리 비율.`, `所持パック${state.packs.length}個に各パックを加えた自分のチーム。「この先の戦闘」= 全員生存での勝率。`, `在已有${state.packs.length}个卡包上分别加入每个卡包的我的队伍。“后续战斗” = 全员存活胜率。`),
    });
  };
  const stop = () => { job.current += 1; setBusy(''); };

  const packSelect = (label: string, list: string[], onPick: (id: string) => void) => (
    <Select size="sm" w="auto" maxW="100%" aria-label={label} value="" onChange={(e) => { if (e.target.value) onPick(e.target.value); }}>
      <option value="">{label}</option>
      {[...list].sort((x, y) => packName(x).localeCompare(packName(y))).map((x) => <option key={x} value={x}>{packName(x)}</option>)}
    </Select>
  );
  const chips = (list: string[], onRemove: (i: number) => void, from = false) => (
    <VStack align="stretch" spacing={1}>
      {list.map((x, i) => (
        <Flex key={x} gap={2} align="start" borderWidth="1px" borderColor="whiteAlpha.200" borderRadius="md" p={2}>
          <Box flex="1">
            <Text fontSize="sm" fontWeight="bold">{from ? `${i + 1}. ` : ''}{packName(x)}
              {from && <Text as="span" fontWeight="normal" fontSize="xs" color="gray.400"> · {L(ctx, `from battle ${bs.find((y) => y.picks > i)?.n ?? '–'}`, `전투 ${bs.find((y) => y.picks > i)?.n ?? '–'}부터`, `戦闘${bs.find((y) => y.picks > i)?.n ?? '–'}から`, `从战斗${bs.find((y) => y.picks > i)?.n ?? '–'}起`)}</Text>}
            </Text>
            <Text fontSize="xs" color="gray.400">{packText(x)}</Text>
          </Box>
          <Button size="xs" variant="ghost" aria-label={`${L(ctx, 'Remove', '제거', '外す', '移除')} ${packName(x)}`} onClick={() => onRemove(i)}>×</Button>
        </Flex>
      ))}
    </VStack>
  );
  const ok = !busy && team.length > 0;

  return (
    <VStack align="stretch" spacing={4}>
      <Panel title={L(ctx, 'Season', '시즌', 'シーズン', '赛季')}>
        <VStack align="stretch" spacing={2}>
          <Flex gap={2} wrap="wrap">
            <Select size="sm" w="auto" aria-label={L(ctx, 'Season', '시즌', 'シーズン', '赛季')} value={season.id} onChange={(e) => put({ season: Number(e.target.value), packs: [], offers: [], team: [], battle: 1, variant: 0 })}>
              {seasons.map((s) => <option key={s.id} value={s.id}>{L(ctx, `Season ${s.id}`, `시즌 ${s.id}`, `シーズン${s.id}`, `第${s.id}赛季`)}{s.open ? ` · ${s.open.start.slice(0, 10)} – ${s.open.end.slice(0, 10)}` : ''}</option>)}
            </Select>
            <Select size="sm" w="auto" aria-label={L(ctx, 'Difficulty', '난이도', '難易度', '难度')} value={difficulty?.difficulty ?? 1} onChange={(e) => put({ diff: Number(e.target.value), battle: 1, variant: 0 })}>
              {season.difficulties.map((d) => <option key={d.difficulty} value={d.difficulty}>{L(ctx, `Difficulty ${d.difficulty}`, `난이도 ${d.difficulty}`, `難易度${d.difficulty}`, `难度${d.difficulty}`)}</option>)}
            </Select>
          </Flex>
          <Note>{L(ctx, `Only the season's ${season.support.length} partners, at the season minimum: ${m.star}★ Lv${m.level}, skills ${m.normalSkill}, burst ${m.burstSkill}, T${m.equipmentTier} gear, affection 1, no infusion. ${bs.length} battles, ${picks.length} pack picks.`,
            `시즌 파트너 ${season.support.length}명만, 시즌 최소 육성: ${m.star}★ Lv${m.level}, 스킬 ${m.normalSkill}, 버스트 ${m.burstSkill}, T${m.equipmentTier} 장비, 호감도 1, 주입 없음. 전투 ${bs.length}회, 팩 선택 ${picks.length}회.`,
            `シーズンのパートナー${season.support.length}人のみ、シーズン最低育成: ${m.star}★ Lv${m.level}、スキル${m.normalSkill}、バースト${m.burstSkill}、T${m.equipmentTier}装備、アフェクション1、注入なし。戦闘${bs.length}回、パック選択${picks.length}回。`,
            `仅限本赛季的${season.support.length}名伙伴，按赛季最低养成: ${m.star}★ Lv${m.level}，技能${m.normalSkill}，爆发${m.burstSkill}，T${m.equipmentTier}装备，好感1，无注入。${bs.length}场战斗，${picks.length}次卡包选择。`)}</Note>
          <Checkbox size="sm" isChecked={state.lift} onChange={(e) => put({ lift: e.target.checked })}>{L(ctx, 'Keep my Planner build where it is higher', '플래너 육성이 더 높으면 그대로', 'プランナーの育成が高ければそちらを使う', '规划器养成更高时保留')}</Checkbox>
        </VStack>
      </Panel>

      <Panel title={L(ctx, 'Packs I have', '보유 팩', '所持パック', '已有卡包')} note={L(ctx, 'In pick order: each one counts from the battle after its pick.', '선택 순서대로. 각 팩은 선택 다음 전투부터 적용됩니다.', '選択順。各パックは選択後の戦闘から有効。', '按选择顺序：每个卡包从选择后的战斗起生效。')}>
        <VStack align="stretch" spacing={2}>
          {chips(state.packs, (i) => put({ packs: state.packs.filter((_, k) => k !== i), offers: [] }), true)}
          {state.packs.length < picks.length && (
            packSelect(L(ctx, 'Add a pack…', '팩 추가…', 'パックを追加…', '添加卡包…'), all.filter((x) => !state.packs.includes(x)), (x) => put({ packs: [...state.packs, x], offers: [] }))
          )}
        </VStack>
      </Panel>

      <Panel title={L(ctx, 'Battle', '전투', '戦闘', '战斗')}>
        <VStack align="stretch" spacing={3}>
          <Flex gap={2} wrap="wrap">
            <Select size="sm" w="auto" maxW="100%" aria-label={L(ctx, 'Battle', '전투', '戦闘', '战斗')} value={b?.n ?? 1} onChange={(e) => put({ battle: Number(e.target.value), variant: 0 })}>
              {bs.map((x) => <option key={x.n} value={x.n}>{battleLabel(x)}</option>)}
            </Select>
            {b && b.stages.length > 1 && (
              <Select size="sm" w="auto" maxW="100%" aria-label={L(ctx, 'Stage', '스테이지', 'ステージ', '关卡')} value={state.variant} onChange={(e) => put({ variant: Number(e.target.value) })}>
                <option value={0}>{L(ctx, `Any of ${b.stages.length}`, `${b.stages.length}개 중 아무거나`, `${b.stages.length}個のいずれか`, `${b.stages.length}个中任意`)}</option>
                {b.stages.map((s, i) => <option key={s} value={s}>{`${i + 1}. ${stageText(s)}`}</option>)}
              </Select>
            )}
          </Flex>
          {shown.length === 1 && <Foes ctx={ctx} waves={battle.stages[String(shown[0])].waves} />}
          {shown.length > 1 && <Note>{L(ctx, `One of ${shown.length} stages is played.`, `${shown.length}개 스테이지 중 하나가 나옵니다.`, `${shown.length}個のステージのうち1つが出ます。`, `${shown.length}个关卡中随机一个。`)}</Note>}
          <Text fontSize="sm" fontWeight="bold">{L(ctx, `My team (${team.length} / 5)`, `내 팀 (${team.length} / 5)`, `自分のチーム（${team.length} / 5）`, `我的队伍（${team.length} / 5）`)}</Text>
          <Flex wrap="wrap" gap={1}>
            {partners.map((c) => {
              const on = team.includes(c);
              return (
                <Box key={c} as="button" type="button" aria-pressed={on} aria-label={unitName(ctx, c)} title={unitName(ctx, c)} borderRadius="md" p={0.5}
                  borderWidth="2px" borderColor={on ? 'accent.400' : 'transparent'} opacity={on || team.length < 5 ? 1 : 0.4}
                  onClick={() => put({ team: on ? team.filter((x) => x !== c) : team.length < 5 ? [...team, c] : team })}>
                  <Face ctx={ctx} code={c} size={10} />
                </Box>
              );
            })}
          </Flex>
          {team.length ? <TeamLine ctx={ctx} team={team} /> : <Note>{L(ctx, 'Pick up to 5.', '최대 5명 선택.', '最大5人まで選択。', '最多选5名。')}</Note>}
          <Flex gap={2} wrap="wrap">
            <Button size="sm" colorScheme="accent" isDisabled={!ok} onClick={() => { void simulate(); }}>{L(ctx, 'Simulate', '시뮬레이션', 'シミュレーション', '模拟')}</Button>
            <Button size="sm" variant="outline" isDisabled={!!busy} onClick={() => { void find(false); }}>{L(ctx, 'Best team for this battle', '이 전투의 최적 팀', 'この戦闘の最適なチーム', '本场战斗的最佳队伍')}</Button>
            <BurstSelect ctx={ctx} value={bursts} onChange={(v) => { job.current += 1; setBusy(''); setView(null); setBursts(v); }} />
          </Flex>
          {bursts === 'timed' && team.length > 0 && <TimedRules ctx={ctx} team={team} waves={1} />}
        </VStack>
      </Panel>

      <Panel title={L(ctx, `Early game: battles 1–${early.length}`, `초반: 전투 1–${early.length}`, `序盤: 戦闘1–${early.length}`, `前期: 战斗1–${early.length}`)}>
        <VStack align="stretch" spacing={2}>
          <Checkbox size="sm" isChecked={state.blind} onChange={(e) => put({ blind: e.target.checked })}>{L(ctx, 'Blind: one random pack per pick instead of mine', '블라인드: 내 팩 대신 선택마다 무작위 팩', 'ブラインド: 自分のパックの代わりに選択ごとにランダム', '盲选: 每次选择随机一个卡包代替我的')}</Checkbox>
          <Flex gap={2} wrap="wrap">
            <Button size="sm" variant="outline" isDisabled={!ok} onClick={() => { void checkEarly(); }}>{L(ctx, 'Check my team', '내 팀 확인', '自分のチームを確認', '检查我的队伍')}</Button>
            <Button size="sm" variant="outline" isDisabled={!!busy} onClick={() => { void find(true); }}>{L(ctx, 'Find the best starting team', '최적 시작 팀 찾기', '最適な初期チームを探す', '寻找最佳初始队伍')}</Button>
          </Flex>
        </VStack>
      </Panel>

      <Panel title={L(ctx, `Pick ${Math.min(state.packs.length + 1, picks.length)}: which pack`, `${Math.min(state.packs.length + 1, picks.length)}번째 선택: 어떤 팩`, `${Math.min(state.packs.length + 1, picks.length)}回目の選択: どのパック`, `第${Math.min(state.packs.length + 1, picks.length)}次选择: 选哪个卡包`)}>
        {next ? (
          <VStack align="stretch" spacing={2}>
            <Note>{L(ctx, 'Add the packs on offer. Each is tried with my team and the packs I have.', '제시된 팩을 추가하세요. 각 팩을 내 팀과 보유 팩으로 시험합니다.', '提示されたパックを追加してください。各パックを自分のチームと所持パックで試します。', '添加可选的卡包。每个都会与我的队伍和已有卡包一起测试。')}</Note>
            {chips(state.offers, (i) => put({ offers: state.offers.filter((_, k) => k !== i) }))}
            {state.offers.length < 4 && (
              packSelect(L(ctx, 'Add a pack on offer…', '제시된 팩 추가…', '提示されたパックを追加…', '添加可选卡包…'), next.filter((x) => !state.packs.includes(x) && !state.offers.includes(x)), (x) => put({ offers: [...state.offers, x] }))
            )}
            <Button size="sm" colorScheme="accent" alignSelf="start" isDisabled={!ok || !state.offers.length} onClick={() => { void compare(); }}>{L(ctx, 'Which is best', '어느 것이 최선인지', 'どれが最適か', '哪个最好')}</Button>
          </VStack>
        ) : <Note>{L(ctx, 'Every pick is taken.', '모든 선택을 마쳤습니다.', 'すべて選択済みです。', '已完成所有选择。')}</Note>}
      </Panel>

      {busy && <Status ctx={ctx} text={busy} onStop={stop} />}
      {view && (
        <Panel title={view.title} note={view.note}>
          {view.kind === 'teams' ? (
            <VStack align="stretch" spacing={2}>
              {view.teams.map((t, k) => (
                <Flex key={t.team.join()} gap={2} align="center" justify="space-between" wrap="wrap" borderWidth="1px" borderColor="whiteAlpha.200" borderRadius="md" p={2}>
                  <TeamLine ctx={ctx} team={t.team} />
                  <HStack spacing={2}>
                    <Text fontSize="sm" fontWeight="bold">{k + 1}. {pct(t.score)}</Text>
                    <Text fontSize="xs" color="gray.400">{L(ctx, 'won', '승리', '勝利', '胜')} {pct(t.win)}</Text>
                    <Button size="xs" variant="outline" onClick={() => put({ team: t.team })}>{L(ctx, 'Use', '사용', '使う', '使用')}</Button>
                  </HStack>
                </Flex>
              ))}
            </VStack>
          ) : (
            <Box overflowX="auto">
              <Table size="sm" minW="26rem">
                <Thead><Tr>
                  <Th>{view.kind === 'pick' ? L(ctx, 'Pack', '팩', 'パック', '卡包') : L(ctx, 'Stage', '스테이지', 'ステージ', '关卡')}</Th>
                  <Th isNumeric>{view.kind === 'pick' ? L(ctx, 'Battles ahead', '앞의 전투', 'この先の戦闘', '后续战斗') : L(ctx, 'Everyone alive', '전원 생존', '全員生存', '全员存活')}</Th>
                  <Th isNumeric>{view.kind === 'pick' ? L(ctx, 'Final battle won', '최종 전투 승리', '最終戦闘の勝利', '最终战斗胜利') : L(ctx, 'Won', '승리', '勝利', '胜利')}</Th>
                </Tr></Thead>
                <Tbody>
                  {(view.rows ?? []).map((r) => (
                    <Tr key={r.key}>
                      <Td fontSize="xs">{view.labels?.[r.key] ?? r.key}</Td>
                      <Td isNumeric>{pct(view.kind === 'pick' ? r.score : r.clean)}</Td>
                      <Td isNumeric>{pct(r.win)}</Td>
                    </Tr>
                  ))}
                </Tbody>
              </Table>
            </Box>
          )}
        </Panel>
      )}
    </VStack>
  );
}
