import { useEffect, useMemo, useState } from 'react';
import { Seo } from '@/components/seo';
import {
  Box, Button, Checkbox, HStack, Select, SimpleGrid, Table, Tbody, Td, Text, Th, Thead, Tr, VStack, Wrap, WrapItem,
} from '@altterisk/game-hub/ui';
import { LoadState, PageHeader, Panel } from '@altterisk/game-hub';
import { loadCharacters, loadSkillTiming, type CharacterData, type SkillTiming } from '@/lib/data';
import { dataText, useLang, useT, type Lang } from '@/lib/i18n';
import { skillLabel } from '@/lib/skillProse';
import { useSpoilerUnit } from '@/lib/spoilers';
import { useParty } from '@/lib/partyStore';
import { planStar } from '@/lib/farm';
import {
  DEFAULT_ENEMIES, teamTimeline, timelineEvents, type EnemyLines, type Line, type TimelineCast, type TimelineEvent,
  type TimelineLane, type TimelineUnit,
} from '@/lib/timeline';

const PX = 64;
const MIN_GUTTER = 128;
const LANE = 52;
const TOP = 22;
const SECONDS = [10, 20, 30, 45, 60, 90];
const KIND_COLOR: Record<number, string> = { 1: '#8a93a6', 2: '#78beff', 3: '#ffd25a', 5: '#c58bff' };
const LAND_COLOR = '#ff7a5a';
const DEFAULT_UNITS = ['CH0003', 'CH0075', 'CH0015'];
const LINES: Line[] = [1, 2, 3];

type Say = (en: string, ko: string, ja: string, zh: string) => string;

function sayer(lang: Lang): Say {
  return (en, ko, ja, zh) => (lang === 'ko' ? ko : lang === 'ja' ? ja : lang === 'zh' ? zh : en);
}

function secondsText(t: number): string {
  return `${t.toFixed(2)}s`;
}

export default function TimelinePage() {
  const t = useT();
  return <><Seo title={t('navTimeline')} description={t('seoDescTimeline')} /><TimelineContent /></>;
}

function TimelineContent() {
  const t = useT();
  const lang = useLang();
  const L = sayer(lang);
  const spoilerUnit = useSpoilerUnit();
  const general = useParty((s) => s.general);
  const arena = useParty((s) => s.arena);
  const [chars, setChars] = useState<CharacterData | null>(null);
  const [timing, setTiming] = useState<Record<string, SkillTiming> | null>(null);
  const [appear, setAppear] = useState<Record<string, number>>({});
  const [error, setError] = useState<string | null>(null);
  const [units, setUnits] = useState<TimelineUnit[]>([]);
  const [seconds, setSeconds] = useState(20);
  const [burst, setBurst] = useState(true);
  const [enemies, setEnemies] = useState<EnemyLines>(DEFAULT_ENEMIES);

  useEffect(() => {
    loadCharacters().then((data) => {
      setChars(data);
      setUnits((u) => (u.length ? u : DEFAULT_UNITS.filter((code) => data.characters[code])
        .map((code) => ({ code, star: data.statCaps.star }))));
    }).catch((e) => setError(String(e)));
    loadSkillTiming().then((d) => { setTiming(Object.assign({}, ...Object.values(d.characters))); setAppear(d.appear ?? {}); })
      .catch((e) => setError(String(e)));
  }, []);

  const roster = useMemo(() => (chars ? Object.entries(chars.characters)
    .filter(([code, e]) => e.characterType === 1 && !e.unreleased && !spoilerUnit(code) && e.battlePatterns?.repeat?.length)
    .map(([code, e]) => ({ code, name: dataText(lang, e.name, e.nameEn) }))
    .sort((a, b) => a.name.localeCompare(b.name)) : []), [chars, lang, spoilerUnit]);

  const lanes = useMemo(() => (chars && timing && units.length
    ? teamTimeline(units, chars, timing, appear, { seconds, burst, enemies }) : []), [chars, timing, appear, units, seconds, burst, enemies]);
  const events = useMemo(() => timelineEvents(lanes, seconds), [lanes, seconds]);

  if (error || !chars || !timing) {
    return <LoadState loading={!error} error={error} labels={{ loading: t('loading'), error }} />;
  }
  const name = (code: string) => dataText(lang, chars.characters[code]?.name, chars.characters[code]?.nameEn);
  const skillName = (id: string) => (chars.skills[id] ? skillLabel(chars.skills[id], [], lang) : id);
  const teams = [...general, ...arena].filter((team) => team.units.length);
  const loadTeam = (id: string) => {
    const team = teams.find((x) => x.id === id);
    if (!team) return;
    setUnits(team.units.filter((m) => chars.characters[m.code] && roster.some((r) => r.code === m.code)).slice(0, 5)
      .map((m) => ({ code: m.code, star: planStar(m.plan, chars.characters[m.code]) })));
  };

  return (
    <VStack align="stretch" spacing={4}>
      <PageHeader title={t('navTimeline')}
        subtitle={L('When each skill starts and when it goes off', '스킬 시작과 효과 발동 시점', 'スキルの開始と効果の発動時点', '每个技能何时开始、何时生效')} />

      <SimpleGrid columns={{ base: 1, lg: 2 }} spacing={4}>
        <Panel title={L('Your team', '내 팀', '自分のチーム', '你的队伍')}>
          <VStack align="stretch" spacing={2}>
            {units.map((u, i) => (
              <HStack key={i} spacing={2}>
                <Select size="sm" aria-label={`${L('Unit', '유닛', 'ユニット', '单位')} ${i + 1}`} value={u.code}
                  onChange={(e) => setUnits(units.map((x, j) => (j === i ? { code: e.target.value, star: chars.statCaps.star } : x)))}>
                  {roster.filter((r) => r.code === u.code || !units.some((x) => x.code === r.code))
                    .map((r) => <option key={r.code} value={r.code}>{r.name}</option>)}
                </Select>
                <Text fontSize="xs" color="gray.400" whiteSpace="nowrap">{u.star}★</Text>
                <Button size="xs" variant="ghost" aria-label={L('Remove', '제거', '削除', '移除')}
                  onClick={() => setUnits(units.filter((_, j) => j !== i))}>×</Button>
              </HStack>
            ))}
            <Wrap spacing={2}>
              {units.length < 5 && (
                <WrapItem>
                  <Button size="xs" variant="outline" onClick={() => {
                    const next = roster.find((r) => !units.some((x) => x.code === r.code));
                    if (next) setUnits([...units, { code: next.code, star: chars.statCaps.star }]);
                  }}>{L('Add unit', '유닛 추가', 'ユニットを追加', '添加单位')}</Button>
                </WrapItem>
              )}
              {teams.length > 0 && (
                <WrapItem>
                  <Select size="xs" w="auto" aria-label={L('Load a saved team', '저장한 팀 불러오기', '保存したチームを読み込む', '载入已保存的队伍')} value=""
                    onChange={(e) => loadTeam(e.target.value)}>
                    <option value="">{L('Load a saved team', '저장한 팀 불러오기', '保存したチームを読み込む', '载入已保存的队伍')}</option>
                    {teams.map((team) => <option key={team.id} value={team.id}>{team.name}</option>)}
                  </Select>
                </WrapItem>
              )}
            </Wrap>
          </VStack>
        </Panel>

        <Panel title={L('Battle', '전투', 'バトル', '战斗')}>
          <VStack align="stretch" spacing={2}>
            <Wrap spacing={3} align="center">
              <WrapItem>
                <HStack spacing={2}>
                  <Text fontSize="sm">{L('Length', '길이', '長さ', '时长')}</Text>
                  <Select size="xs" w="auto" aria-label={L('Length', '길이', '長さ', '时长')} value={seconds}
                    onChange={(e) => setSeconds(Number(e.target.value))}>
                    {SECONDS.map((s) => <option key={s} value={s}>{s}s</option>)}
                  </Select>
                </HStack>
              </WrapItem>
              <WrapItem>
                <Checkbox size="sm" isChecked={burst} onChange={(e) => setBurst(e.target.checked)}>
                  {L('Burst when ready', '쿨마다 버스트', '準備でき次第バースト', '就绪即爆发')}
                </Checkbox>
              </WrapItem>
            </Wrap>
            <Wrap spacing={3} align="center">
              <WrapItem><Text fontSize="sm">{L('Enemies', '적', '敵', '敌人')}</Text></WrapItem>
              {LINES.map((line) => (
                <WrapItem key={line}>
                  <HStack spacing={1}>
                    <Text fontSize="xs" color="gray.400">{[L('Front', '전열', '前衛', '前排'), L('Center', '중열', '中衛', '中排'), L('Back', '후열', '後衛', '后排')][line - 1]}</Text>
                    <Select size="xs" w="auto" value={enemies[line]}
                      aria-label={`${L('Enemies', '적', '敵', '敌人')} ${[L('Front', '전열', '前衛', '前排'), L('Center', '중열', '中衛', '中排'), L('Back', '후열', '後衛', '后排')][line - 1]}`}
                      onChange={(e) => setEnemies({ ...enemies, [line]: Number(e.target.value) })}>
                      {[0, 1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n}</option>)}
                    </Select>
                  </HStack>
                </WrapItem>
              ))}
            </Wrap>
            <Text fontSize="xs" color="gray.500">
              {L('Enemy positions set how long a projectile flies.', '적 위치는 투사체 비행 시간에 쓰입니다.', '敵の位置は弾の飛行時間に使います。', '敌人位置决定弹道的飞行时间。')}
            </Text>
          </VStack>
        </Panel>
      </SimpleGrid>

      {lanes.length > 0 && (
        <Panel title={L('Timeline', '타임라인', 'タイムライン', '时间轴')}>
          <Legend L={L} />
          <Box overflowX="auto" mt={2}>
            <Chart lanes={lanes} seconds={seconds} name={name} skillName={skillName} L={L} />
          </Box>
        </Panel>
      )}

      {events.length > 0 && (
        <Panel title={L('In order', '순서', '順番', '顺序')}>
          <Box overflowX="auto" maxH="28rem" overflowY="auto">
            <EventTable events={events} name={name} skillName={skillName} L={L} />
          </Box>
        </Panel>
      )}
    </VStack>
  );
}

function Legend({ L }: { L: Say }) {
  const items: [string, string][] = [
    [KIND_COLOR[1], L('Normal attack', '일반 공격', '通常攻撃', '普通攻击')],
    [KIND_COLOR[2], L('Skill', '스킬', 'スキル', '技能')],
    [KIND_COLOR[3], L('Burst', '버스트', 'バースト', '爆发')],
    [KIND_COLOR[5], L('Trigger skill', '발동 스킬', '発動スキル', '触发技能')],
  ];
  return (
    <Wrap spacing={3} fontSize="xs" color="gray.300">
      {items.map(([color, label]) => (
        <WrapItem key={label}>
          <HStack spacing={1}><Box w="0.9rem" h="0.6rem" borderRadius="sm" style={{ background: color }} /><Text>{label}</Text></HStack>
        </WrapItem>
      ))}
      <WrapItem>
        <HStack spacing={1}><Box w="2px" h="0.9rem" bg="white" /><Text>{L('Goes off', '발동', '発動', '生效')}</Text></HStack>
      </WrapItem>
      <WrapItem>
        <HStack spacing={1}><Box w="0.6rem" h="0.6rem" style={{ background: LAND_COLOR, transform: 'rotate(45deg)' }} /><Text>{L('Projectile lands', '투사체 적중', '弾の着弾', '弹道命中')}</Text></HStack>
      </WrapItem>
    </Wrap>
  );
}

function castTitle(c: TimelineCast, skillName: (id: string) => string, L: Say): string {
  const parts = [`${skillName(c.id)} ${secondsText(c.start)}–${secondsText(c.end)}`];
  for (const e of c.effects) {
    parts.push(`${L('goes off', '발동', '発動', '生效')} ${secondsText(e.at)}`);
    if (e.landing) {
      parts.push('at' in e.landing
        ? `${L('lands', '적중', '着弾', '命中')} ${secondsText(e.landing.at)}`
        : `${L('lands', '적중', '着弾', '命中')} ${secondsText(e.landing.from)}–${secondsText(e.landing.to)}`);
    }
  }
  return parts.join('\n');
}

function Chart({ lanes, seconds, name, skillName, L }: {
  lanes: TimelineLane[]; seconds: number; name: (code: string) => string; skillName: (id: string) => string; L: Say;
}) {
  // a CJK glyph is about as wide as the font size, a Latin one just over half
  const textWidth = (s: string) => [...s].reduce((n, c) => n + (c.charCodeAt(0) > 0x2e80 ? 12 : 7), 0);
  const gutter = Math.max(MIN_GUTTER, ...lanes.map((lane) => textWidth(name(lane.code)) + 12));
  const width = gutter + seconds * PX + 16;
  const height = TOP + lanes.length * LANE + 4;
  const x = (s: number) => gutter + s * PX;
  const ticks = Array.from({ length: seconds + 1 }, (_, i) => i);
  return (
    <svg width={width} height={height} role="img" aria-label={L('Skill timeline', '스킬 타임라인', 'スキルタイムライン', '技能时间轴')}
      style={{ display: 'block', minWidth: width }}>
      {ticks.map((s) => (
        <g key={s}>
          <line x1={x(s)} x2={x(s)} y1={TOP - 4} y2={height} stroke="rgba(255,255,255,0.08)" />
          <text x={x(s)} y={12} fill="#9aa3b5" fontSize={10} textAnchor="middle">{s}</text>
        </g>
      ))}
      {lanes.map((lane, i) => {
        const y = TOP + i * LANE;
        const own = lane.casts.filter((c) => !c.summon);
        const summons = lane.casts.filter((c) => c.summon);
        return (
          <g key={lane.code}>
            <text x={4} y={y + 20} fill="#e6e9f0" fontSize={12}>{name(lane.code)}</text>
            {own.map((c, k) => <CastBar key={k} c={c} x={x} y={y + 6} h={22} skillName={skillName} L={L} seconds={seconds} />)}
            {summons.map((c, k) => <CastBar key={`s${k}`} c={c} x={x} y={y + 32} h={10} skillName={skillName} L={L} seconds={seconds} />)}
          </g>
        );
      })}
    </svg>
  );
}

function CastBar({ c, x, y, h, skillName, L, seconds }: {
  c: TimelineCast; x: (s: number) => number; y: number; h: number; skillName: (id: string) => string; L: Say; seconds: number;
}) {
  const end = Math.min(c.end, seconds);
  const w = Math.max(2, x(end) - x(c.start) - 1);
  const label = skillName(c.id);
  return (
    <g>
      <title>{castTitle(c, skillName, L)}</title>
      <rect x={x(c.start)} y={y} width={w} height={h} rx={3} fill={KIND_COLOR[c.categorize] ?? KIND_COLOR[1]} fillOpacity={c.summon ? 0.45 : 0.75} />
      {c.pause && (
        <rect x={x(c.pause.from)} y={y} width={Math.max(1, x(c.pause.to) - x(c.pause.from))} height={h} fill="rgba(0,0,0,0.35)" />
      )}
      {h >= 20 && w > 40 && (
        <text x={x(c.start) + 4} y={y + 15} fill="#0b0f17" fontSize={11} style={{ pointerEvents: 'none' }}>
          {label.length * 6 > w - 8 ? `${label.slice(0, Math.max(1, Math.floor((w - 8) / 6) - 1))}…` : label}
        </text>
      )}
      {c.effects.filter((e) => e.at <= seconds).map((e, k) => (
        <g key={k}>
          <line x1={x(e.at)} x2={x(e.at)} y1={y - 3} y2={y + h + 3} stroke="#ffffff" strokeWidth={2} />
          {e.landing && ('at' in e.landing
            ? <rect x={x(e.landing.at) - 4} y={y + h / 2 - 4} width={8} height={8} fill={LAND_COLOR}
              transform={`rotate(45 ${x(e.landing.at)} ${y + h / 2})`} />
            : <rect x={x(e.landing.from)} y={y + h / 2 - 3} width={Math.max(2, x(e.landing.to) - x(e.landing.from))} height={6}
              rx={3} fill={LAND_COLOR} fillOpacity={0.8} />)}
        </g>
      ))}
    </g>
  );
}

function EventTable({ events, name, skillName, L }: {
  events: TimelineEvent[]; name: (code: string) => string; skillName: (id: string) => string; L: Say;
}) {
  const what = (e: TimelineEvent) => {
    if (e.kind === 'start') return L('starts', '시작', '開始', '开始');
    if (e.kind === 'effect') return L('goes off', '발동', '発動', '生效');
    return e.until != null
      ? `${L('lands', '적중', '着弾', '命中')} (${L('until', '최대', '最大', '直到')} ${secondsText(e.until)})`
      : L('lands', '적중', '着弾', '命中');
  };
  return (
    <Table size="sm" minW="28rem">
      <Thead>
        <Tr>
          <Th>{L('Time', '시간', '時間', '时间')}</Th>
          <Th>{L('Unit', '유닛', 'ユニット', '单位')}</Th>
          <Th>{L('Skill', '스킬', 'スキル', '技能')}</Th>
          <Th>{L('Event', '이벤트', 'イベント', '事件')}</Th>
        </Tr>
      </Thead>
      <Tbody>
        {events.map((e, i) => (
          <Tr key={i}>
            <Td fontVariantNumeric="tabular-nums">{secondsText(e.at)}</Td>
            <Td>{name(e.code)}{e.summon ? ` · ${e.summon}` : ''}</Td>
            <Td>{skillName(e.id)}</Td>
            <Td color={e.kind === 'start' ? 'gray.400' : undefined}>{what(e)}</Td>
          </Tr>
        ))}
      </Tbody>
    </Table>
  );
}
