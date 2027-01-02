import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/router';
import { Box, Text, VStack } from '@altterisk/game-hub/ui';
import { LoadState, PageHeader, TabPanel, UrlTabs, tabParam } from '@altterisk/game-hub';
import { nextRouterAdapter } from '@altterisk/game-hub/filters';
import { Seo } from '@/components/seo';
import { L, useEffectNames, type Ctx, type Member } from '@/components/battle/parts';
import { StageSim, type Builds } from '@/components/battle/stageSim';
import { InfinitySim, type BattleArchive, type InfState } from '@/components/battle/infinitySim';
import { usable, type BattleStage, type BurstMode, type Kits, type UnitPlan } from '@/lib/battle/engine';
import { clean, higher, minimumTemplate, plannerPlan, seasonPlan, templatePlan, type Minimum, type Template } from '@/lib/battle/builds';
import { createRunner, type Runner } from '@/lib/battle/run';
import {
  loadArchive, loadBattleData, loadCharacters, loadIcons, loadStages,
  type ArchiveIndex, type CharacterData, type IconManifest, type StageData,
} from '@/lib/data';
import { useFarm } from '@/lib/farmStore';
import { useGameLang } from '@/lib/gameText';
import { useLang, useT } from '@/lib/i18n';
import { useHideSpoilers, useSpoilerUnit } from '@/lib/spoilers';

type Stages = { stages: Record<string, Omit<BattleStage, 'id'>> };
type Events = Stages & { bonus: Record<string, Record<string, number>>; max: number };
type Saved = {
  story: number; ascent: number; event: number; prefer: boolean; teams: { conquest: Member[]; archive: Member[]; event: Member[] }; builds: Builds; split: boolean; fps: 30 | 60; bursts: BurstMode; inf: InfState;
};
const KEY = 'mad.battle';
const blank = (): Saved => ({
  story: 0, ascent: 0, event: 0, prefer: false, teams: { conquest: [], archive: [], event: [] }, builds: { template: minimumTemplate(), planner: 'use', boxOnly: false }, split: false, fps: 60, bursts: 'auto',
  inf: { season: 0, diff: 1, team: [], packs: [], battle: 1, variant: 0, offers: [], lift: true, blind: false },
});
const strings = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []);
const members = (v: unknown): Member[] => (Array.isArray(v) ? v : []).filter((m) => m && typeof m.code === 'string').slice(0, 5)
  .map((m) => ({ code: m.code, ...(m.plan && typeof m.plan === 'object' ? { plan: m.plan } : {}), ...(m.pin ? { pin: true } : {}) }));

function read(): Saved {
  const d = blank();
  try {
    const x = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    if (!x || typeof x !== 'object') return d;
    const n = (v: unknown, f: number) => (typeof v === 'number' && Number.isFinite(v) ? v : f);
    const t = x.builds?.template ?? {};
    const template = Object.fromEntries(Object.entries(d.builds.template).map(([k, v]) => [k, n(t[k], v)])) as Template;
    return {
      story: n(x.story, 0), ascent: n(x.ascent, 0), event: n(x.event, 0), prefer: x.prefer === true,
      teams: { conquest: members(x.teams?.conquest), archive: members(x.teams?.archive), event: members(x.teams?.event) },
      builds: { template, planner: ['off', 'use', 'higher'].includes(x.builds?.planner) ? x.builds.planner : 'use', boxOnly: x.builds?.boxOnly === true },
      split: x.split === true, fps: x.fps === 30 ? 30 : 60, bursts: x.bursts === 'timed' ? 'timed' : 'auto',
      inf: {
        season: n(x.inf?.season, 0), diff: n(x.inf?.diff, 1), team: strings(x.inf?.team).slice(0, 5), packs: strings(x.inf?.packs), battle: n(x.inf?.battle, 1),
        variant: n(x.inf?.variant, 0), offers: strings(x.inf?.offers).slice(0, 4), lift: x.inf?.lift !== false, blind: x.inf?.blind === true,
      },
    };
  } catch { return d; }
}

export default function BattlePage() {
  const t = useT();
  return <><Seo title={t('navBattle')} description={t('seoDescBattle')} /><BattleContent /></>;
}

function BattleContent() {
  const t = useT();
  const lang = useLang();
  const router = useRouter();
  const gameLang = useGameLang();
  const hide = useHideSpoilers();
  const spoilerUnit = useSpoilerUnit();
  const farmUnits = useFarm((s) => s.units);
  const [chars, setChars] = useState<CharacterData | null>(null);
  const [stages, setStages] = useState<StageData | null>(null);
  const [icons, setIcons] = useState<IconManifest | null>(null);
  const [kits, setKits] = useState<Kits | null>(null);
  const [story, setStory] = useState<Stages | null>(null);
  const [ascent, setAscent] = useState<Stages | null>(null);
  const [events, setEvents] = useState<Events | null>(null);
  const [arch, setArch] = useState<BattleArchive | null>(null);
  const [site, setSite] = useState<ArchiveIndex | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState<Saved | null>(null);
  const runner = useRef<Runner | null>(null);
  const archSent = useRef(false);

  const tabs = [
    { id: 'conquest', label: L({ lang }, 'Conquest', '작전', '制覇', '制霸') },
    { id: 'archive', label: L({ lang }, 'Archive', '아카이브', 'アーカイブ', '档案') },
    { id: 'event', label: L({ lang }, 'Event', '이벤트', 'イベント', '活动') },
    { id: 'infinity', label: L({ lang }, 'Infinity Archive', '인피니티 아카이브', 'インフィニティ・アーカイブ', '无限档案') },
  ];
  const [tab, setTab] = tabParam(nextRouterAdapter(router), tabs, 'mode');

  useEffect(() => {
    const fail = (e: unknown) => setError(String(e));
    loadCharacters().then(setChars).catch(fail);
    loadStages().then(setStages).catch(fail);
    loadIcons().then(setIcons).catch(() => setIcons(null));
    loadBattleData<Kits>('kits').then(setKits).catch(fail);
    setSaved(read());
    return () => { runner.current?.close(); runner.current = null; };
  }, []);
  useEffect(() => {
    const fail = (e: unknown) => setError(String(e));
    if (tab === 'conquest' && !story) loadBattleData<Stages>('story').then(setStory).catch(fail);
    if (tab === 'archive' && !ascent) loadBattleData<Stages>('ascent').then(setAscent).catch(fail);
    if (tab === 'event' && !events) loadBattleData<Events>('event').then(setEvents).catch(fail);
    if (tab === 'infinity' && !arch) {
      loadBattleData<BattleArchive>('archive').then(setArch).catch(fail);
      loadArchive().then(setSite).catch(fail);
    }
  }, [tab, story, ascent, events, arch]);
  useEffect(() => { if (saved) localStorage.setItem(KEY, JSON.stringify(saved)); }, [saved]);

  const getRunner = useCallback(async () => {
    if (!runner.current) runner.current = createRunner({ data: chars!, kits: kits! });
    if (arch && !archSent.current) {
      runner.current.archive({ stages: Object.fromEntries(Object.entries(arch.stages).map(([id, s]) => [Number(id), { id: Number(id), ...s }])), augments: arch.augments });
      archSent.current = true;
    }
    return runner.current;
  }, [chars, kits, arch]);

  const effect = useEffectNames(chars ?? ({ skills: {} } as unknown as CharacterData), lang);
  const roster = useMemo(() => (chars && kits ? Object.keys(chars.characters).filter((c) => usable(c, chars, kits) && !spoilerUnit(c)) : []), [chars, kits, spoilerUnit]);
  const planned = useMemo(() => roster.filter((c) => farmUnits[c]), [roster, farmUnits]);

  if (error || !chars || !stages || !kits || !saved) {
    return <LoadState loading={!error} error={error} labels={{ loading: t('loading'), error }} />;
  }
  const ctx: Ctx = { chars, kits, stages, icons, lang };
  const put = (patch: Partial<Saved>) => setSaved({ ...saved, ...patch });
  const autoPlan = (code: string): UnitPlan => {
    const base = templatePlan(chars, code, saved.builds.template);
    if (saved.builds.planner === 'off') return base;
    const own = plannerPlan(chars, kits, code, farmUnits[code], saved.builds.template.love);
    return !own ? base : saved.builds.planner === 'use' ? own : higher(base, own);
  };
  const planOf = (m: Member): UnitPlan => (m.plan ? clean(chars, m.code, m.plan) : autoPlan(m.code));
  const planFor = (code: string, m: Minimum): UnitPlan => {
    const plan = seasonPlan(chars, code, m);
    const own = saved.inf.lift ? plannerPlan(chars, kits, code, farmUnits[code], 1) : null;
    return own ? higher(plan, own) : plan;
  };
  const stageProps = (kind: 'conquest' | 'archive' | 'event') => ({
    ctx, kind, team: saved.teams[kind].filter((m) => roster.includes(m.code)), setTeam: (list: Member[]) => put({ teams: { ...saved.teams, [kind]: list } }),
    builds: saved.builds, setBuilds: (builds: Builds) => put({ builds }), split: saved.split, setSplit: (split: boolean) => put({ split }),
    fps: saved.fps, setFps: (fps: 30 | 60) => put({ fps }), bursts: saved.bursts, setBursts: (bursts: BurstMode) => put({ bursts }), roster, planOf, autoPlan, planned, runner: getRunner, effect,
  });
  const loading = <LoadState loading error={null} labels={{ loading: t('loading'), error: null }} />;

  return (
    <VStack align="stretch" spacing={4}>
      <PageHeader title={t('navBattle')} subtitle={L(ctx, 'Conquest, Archive and event battles, simulated in your browser', '작전, 아카이브, 이벤트 전투를 브라우저에서 시뮬레이션', '制覇、アーカイブ、イベントの戦闘をブラウザでシミュレーション', '在浏览器中模拟制霸、档案与活动战斗')} />
      <Box borderWidth="1px" borderColor="orange.300" borderRadius="md" p={3} role="note">
        <Text fontSize="sm" fontWeight="bold">{L(ctx, 'PvE only', 'PvE 전용', 'PvE専用', '仅限PvE')}</Text>
        <Text fontSize="sm">{L(ctx,
          'This simulator covers Conquest, Archive (Basic, Core and Infinity Archive) and event story battles only. To prevent abuse, no PvP (Arena) simulator will be released.',
          '이 시뮬레이터는 작전, 아카이브(베이직, 코어, 인피니티 아카이브), 이벤트 스토리 전투만 다룹니다. 악용을 막기 위해 PvP(아레나) 시뮬레이터는 공개하지 않습니다.',
          'このシミュレーターは制覇、アーカイブ（ベーシック、コア、インフィニティ・アーカイブ）、イベントストーリーの戦闘のみを扱います。悪用を防ぐため、PvP（アリーナ）のシミュレーターは公開しません。',
          '本模拟器仅涵盖制霸、档案（基础、核心、无限档案）与活动剧情战斗。为防止滥用，PvP（竞技场）模拟器将不会公开。')}</Text>
        <Text fontSize="xs" color="gray.400" mt={1}>{L(ctx,
          'Each run follows the game’s battle rules. Bursts are automatic, or timed by hand for the few units that gain from it (Timed bursts). Results are simulations and can differ from real runs: use them as a guide. Searches use several CPU cores and can take a minute or more, a few minutes on the hardest stages.',
          '각 전투는 게임의 전투 규칙을 따릅니다. 버스트는 자동이며, 타이밍이 중요한 일부 캐릭터는 수동 타이밍으로 쓸 수 있습니다(타이밍 버스트). 결과는 시뮬레이션이며 실제와 다를 수 있으니 참고용으로 쓰세요. 검색은 여러 CPU 코어를 쓰며 1분 이상, 가장 어려운 스테이지에서는 몇 분 걸릴 수 있습니다.',
          '各戦闘はゲームの戦闘ルールに従います。バーストはオートで、タイミングが重要な一部のキャラクターは手動タイミングにできます（タイミングバースト）。結果はシミュレーションで、実際とは異なる場合があります。目安としてご利用ください。検索は複数のCPUコアを使い、1分以上、最も難しいステージでは数分かかることがあります。',
          '每场战斗按游戏的战斗规则进行。爆发为自动，少数讲究时机的角色可改为手动择时（择时爆发）。结果为模拟，可能与实战不同，请作为参考。搜索会占用多个CPU核心，可能需要一分钟以上，最难的关卡需要几分钟。')}</Text>
      </Box>
      <UrlTabs tabs={tabs} active={tab} onChange={setTab} label={t('navBattle')} idBase="battle" />
      <TabPanel tab={tab} idBase="battle">
        {tab === 'conquest' && (story ? <StageSim {...stageProps('conquest')} battle={story.stages} stageId={saved.story} setStageId={(id) => put({ story: id })} /> : loading)}
        {tab === 'archive' && (ascent ? <StageSim {...stageProps('archive')} battle={ascent.stages} stageId={saved.ascent} setStageId={(id) => put({ ascent: id })} /> : loading)}
        {tab === 'event' && (events ? (
          <StageSim {...stageProps('event')} battle={events.stages} stageId={saved.event} setStageId={(id) => put({ event: id })}
            bonus={{ groups: events.bonus, max: events.max, prefer: saved.prefer, setPrefer: (prefer) => put({ prefer }) }} />
        ) : loading)}
        {tab === 'infinity' && (arch && site ? (
          <InfinitySim ctx={ctx} site={site} battle={arch} state={saved.inf} set={(inf) => put({ inf })} gameLang={gameLang} hide={hide} fps={saved.fps} bursts={saved.bursts} setBursts={(bursts) => put({ bursts })}
            roster={(codes) => codes.filter((c) => roster.includes(c))} planFor={planFor} runner={getRunner} />
        ) : loading)}
      </TabPanel>
    </VStack>
  );
}
