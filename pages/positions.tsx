import { useEffect, useMemo, useState } from 'react';
import { Seo } from '@/components/seo';
import {
  Box, Button, HStack, Select, SimpleGrid, Table, Tbody, Td, Text, Th, Thead, Tr, VStack, Wrap, WrapItem,
} from '@altterisk/game-hub/ui';
import { LoadState, PageHeader, Panel } from '@altterisk/game-hub';
import { tr } from '@/lib/characters';
import { loadCharacters, type CharacterData } from '@/lib/data';
import { dataText, useLang, useT } from '@/lib/i18n';
import { skillLabel } from '@/lib/skillProse';
import { useSpoilerUnit } from '@/lib/spoilers';
import {
  CLOSE_CALL, MAX_TEAM, furthestOf, furthestSkills, lineOf, lineUnits, walkIn, type Line, type Side, type WalkIn,
} from '@/lib/walkIn';

const LINES: Line[] = [1, 2, 3];
const LINE_COLOR: Record<Line, string> = { 1: '#ff7a5a', 2: '#ffd25a', 3: '#78beff' };
const MARK = '#ffffff';
const DEFAULT_LEFT = ['CH0022', 'CH0015', 'CH0003'];
const DEFAULT_RIGHT = ['CH0022', 'CH0003', 'CH0075'];

type Say = (en: string, ko: string, ja: string, zh: string) => string;

export default function PositionsPage() {
  const t = useT();
  return <><Seo title={t('navPositions')} description={t('seoDescPositions')} /><PositionsContent /></>;
}

function PositionsContent() {
  const t = useT();
  const lang = useLang();
  const L: Say = (en, ko, ja, zh) => tr(lang, en, ko, ja, zh);
  const spoilerUnit = useSpoilerUnit();
  const [chars, setChars] = useState<CharacterData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [left, setLeft] = useState(DEFAULT_LEFT);
  const [right, setRight] = useState(DEFAULT_RIGHT);

  useEffect(() => { loadCharacters().then(setChars).catch((e) => setError(String(e))); }, []);

  const roster = useMemo(() => (chars ? Object.entries(chars.characters)
    .filter(([code, e]) => e.characterType === 1 && !e.unreleased && e.approach != null && !spoilerUnit(code))
    .map(([code, e]) => ({ code, name: dataText(lang, e.name, e.nameEn) }))
    .sort((a, b) => a.name.localeCompare(b.name)) : []), [chars, lang, spoilerUnit]);
  const teams = useMemo(() => {
    const known = new Set(roster.map((r) => r.code));
    return { left: left.filter((c) => known.has(c)), right: right.filter((c) => known.has(c)) };
  }, [roster, left, right]);
  const walk = useMemo(() => (chars ? walkIn(teams.left, teams.right, chars) : null), [chars, teams]);

  if (error || !chars || !walk) {
    return <LoadState loading={!error} error={error} labels={{ loading: t('loading'), error }} />;
  }
  const name = (code: string) => dataText(lang, chars.characters[code]?.name, chars.characters[code]?.nameEn);
  const sideName = (side: Side) => (side === 1
    ? L('Left team', '왼쪽 팀', '左チーム', '左侧队伍') : L('Right team', '오른쪽 팀', '右チーム', '右侧队伍'));

  return (
    <VStack align="stretch" spacing={4}>
      <PageHeader title={t('navPositions')}
        subtitle={L('Where both teams stop, and who is furthest', '양 팀이 멈추는 위치와 가장 먼 유닛', '両チームの停止位置と最も遠いユニット', '双方停下的位置，以及谁最远')} />

      <SimpleGrid columns={{ base: 1, lg: 2 }} spacing={4}>
        <Panel title={sideName(1)}>
          <TeamPicker side={sideName(1)} codes={teams.left} onChange={setLeft} chars={chars} roster={roster} L={L} />
        </Panel>
        <Panel title={sideName(-1)}>
          <TeamPicker side={sideName(-1)} codes={teams.right} onChange={setRight} chars={chars} roster={roster} L={L} />
        </Panel>
      </SimpleGrid>

      {walk.moments.length > 0 ? (
        <>
          <Panel title={L('Furthest unit', '가장 먼 유닛', '最も遠いユニット', '最远单位')}>
            <VStack align="stretch" spacing={3}>
              <SimpleGrid columns={{ base: 1, md: 2 }} spacing={3}>
                {([1, -1] as Side[]).map((side) => (
                  <Result key={side} walk={walk} side={side} label={sideName(side)} chars={chars} name={name} L={L} />
                ))}
              </SimpleGrid>
              <FieldView walk={walk} name={name} L={L} />
            </VStack>
          </Panel>
          <Panel title={L('Walk-in, stop by stop', '이동 과정', '移動の流れ', '走位过程')}>
            <VStack align="stretch" spacing={2}>
              <Text fontSize="sm" color="gray.300">
                {L('A unit stops for good once an enemy is in range. Enemies still walking keep coming closer.',
                  '적이 사거리에 들어오면 완전히 멈춥니다. 아직 걷는 적은 계속 다가옵니다.',
                  '敵が射程に入ると完全に停止します。歩いている敵はそのまま近づきます。',
                  '敌人进入射程后，单位便不再移动。仍在行走的敌人会继续靠近。')}
              </Text>
              <Box overflowX="auto"><WalkTable walk={walk} name={name} sideName={sideName} L={L} /></Box>
              <Text fontSize="xs" color="gray.500">
                {L('Positions before any dash, knockback or teleport. 0 is the midpoint between the two front units.',
                  '돌진, 넉백, 순간이동 전의 위치입니다. 0은 양 팀 맨 앞 유닛의 중간입니다.',
                  '突進・ノックバック・瞬間移動の前の位置です。0は両チームの先頭ユニットの中間です。',
                  '冲刺、击退、传送之前的位置。0为双方最前单位的中点。')}
              </Text>
            </VStack>
          </Panel>
        </>
      ) : (
        <Text fontSize="sm" color="gray.400">
          {L('Pick at least one unit on each side.', '양쪽에 유닛을 하나 이상 선택하세요.', '両側に1体以上選んでください。', '请在两侧各选择至少一个单位。')}
        </Text>
      )}
    </VStack>
  );
}

function TeamPicker({ side, codes, onChange, chars, roster, L }: {
  side: string; codes: string[]; onChange: (codes: string[]) => void; chars: CharacterData;
  roster: { code: string; name: string }[]; L: Say;
}) {
  const names: Record<Line, string> = {
    1: L('Front', '전열', '前衛', '前排'), 2: L('Middle', '중열', '中衛', '中排'), 3: L('Back', '후열', '後衛', '后排'),
  };
  const label = (code: string) => roster.find((r) => r.code === code)?.name ?? code;
  return (
    <VStack align="stretch" spacing={3}>
      {LINES.map((line) => (
        <Wrap key={line} spacing={2} align="center">
          <WrapItem>
            <HStack spacing={1} w="4.5rem">
              <Box w={2} h={2} borderRadius="full" bg={LINE_COLOR[line]} />
              <Text fontSize="sm">{names[line]}</Text>
            </HStack>
          </WrapItem>
          {lineUnits(codes, line, chars).map((code) => (
            <WrapItem key={code}>
              <Button size="xs" variant="outline" aria-label={`${L('Remove', '제거', '削除', '移除')} ${label(code)}`}
                onClick={() => onChange(codes.filter((c) => c !== code))}>
                {label(code)} · {chars.characters[code].approach} ×
              </Button>
            </WrapItem>
          ))}
          {codes.length < MAX_TEAM && (
            <WrapItem>
              <Select size="xs" w="auto" value="" aria-label={`${side} ${names[line]}`}
                onChange={(e) => { if (e.target.value) onChange([...codes, e.target.value]); }}>
                <option value="">{L('Add unit', '유닛 추가', 'ユニットを追加', '添加单位')}</option>
                {roster.filter((r) => lineOf(chars, r.code) === line && !codes.includes(r.code))
                  .map((r) => <option key={r.code} value={r.code}>{r.name} · {chars.characters[r.code].approach}</option>)}
              </Select>
            </WrapItem>
          )}
        </Wrap>
      ))}
    </VStack>
  );
}

function Result({ walk, side, label, chars, name, L }: {
  walk: WalkIn; side: Side; label: string; chars: CharacterData; name: (code: string) => string; L: Say;
}) {
  const lang = useLang();
  const far = furthestOf(walk, side);
  if (!far) return null;
  const code = (i: number) => walk.units[i].code;
  const casters = walk.units.flatMap((u, i) => (u.side === side ? [] : furthestSkills(u.code, chars).map((skill) => {
    const stop = walk.moments.findIndex((m) => m.stopped.includes(i));
    return { key: `${u.code}-${skill.skillType}-${skill.categorize}`, unit: u.code, skill, early: furthestOf(walk, side, stop)!.index };
  })));
  return (
    <VStack align="stretch" spacing={1}>
      <Text fontSize="xs" color="gray.400">{label}</Text>
      <Text fontSize="lg" fontWeight="bold" data-furthest={side === 1 ? 'left' : 'right'}>{name(code(far.index))}</Text>
      {far.next != null && (
        <Text fontSize="sm" color="gray.300">
          {L(`${far.margin.toFixed(2)} further than ${name(code(far.next))}`,
            `${name(code(far.next))}보다 ${far.margin.toFixed(2)} 더 멂`,
            `${name(code(far.next))}より${far.margin.toFixed(2)}遠い`,
            `比${name(code(far.next))}远${far.margin.toFixed(2)}`)}
        </Text>
      )}
      {far.margin < CLOSE_CALL && (
        <Text fontSize="sm" color="orange.300">
          {L('Too close to call', '차이가 너무 작아 확실하지 않음', '差が小さく断定できません', '差距过小，无法确定')}
        </Text>
      )}
      {casters.map(({ key, unit, skill, early }) => (
        <Text key={key} fontSize="sm">
          {name(unit)} · {skillLabel(skill, [], lang)} → {name(code(far.index))}
          {early !== far.index && L(
            ` (${name(code(early))} if cast as ${name(unit)} stops)`,
            ` (${name(unit)} 정지 순간 시전 시 ${name(code(early))})`,
            `（${name(unit)}の停止と同時に使うと${name(code(early))}）`,
            `（若在${name(unit)}停下时施放则为${name(code(early))}）`)}
        </Text>
      ))}
    </VStack>
  );
}

function FieldView({ walk, name, L }: { walk: WalkIn; name: (code: string) => string; L: Say }) {
  const scale = 40;
  const deep = 34;
  const half = Math.ceil(Math.max(...walk.units.map((u) => Math.abs(u.x)))) + 1.5;
  const w = half * 2 * scale;
  const h = 190;
  const px = (x: number) => (x + half) * scale;
  const pz = (z: number) => h / 2 + 8 - z * deep;
  const far = new Set(([1, -1] as Side[]).map((side) => furthestOf(walk, side)?.index));
  const ticks = Array.from({ length: Math.floor(half) * 2 + 1 }, (_, i) => i - Math.floor(half));
  return (
    <Box overflowX="auto">
      <Box as="svg" viewBox={`0 0 ${w} ${h + 26}`} minW="720px" w="100%" display="block" role="img"
        aria-label={L('Final positions', '최종 위치', '最終位置', '最终位置')}>
        <rect x={0} y={0} width={w} height={h} fill="#2a2e3c" rx={6} />
        <line x1={px(0)} x2={px(0)} y1={0} y2={h} stroke="#ffffff" strokeOpacity={0.2} strokeDasharray="4 4" />
        {ticks.map((x) => (
          <g key={x}>
            <line x1={px(x)} x2={px(x)} y1={h} y2={h + 5} stroke="#cccccc" />
            <text x={px(x)} y={h + 20} fill="#cccccc" fontSize={12} textAnchor="middle">{x}</text>
          </g>
        ))}
        {walk.units.map((u, i) => (
          <g key={`${u.side}${u.code}`}>
            <ellipse cx={px(u.x)} cy={pz(u.z)} rx={16} ry={13} fill={LINE_COLOR[u.line]} fillOpacity={0.35}
              stroke={far.has(i) ? MARK : LINE_COLOR[u.line]} strokeWidth={far.has(i) ? 4 : 2} />
            <text x={px(u.x)} y={pz(u.z) - 19} fill="#ffffff" fontSize={12} textAnchor="middle">{name(u.code)}</text>
            <text x={px(u.x)} y={pz(u.z) + 4} fill="#ffffff" fontSize={11} textAnchor="middle">{Math.abs(u.x).toFixed(2)}</text>
          </g>
        ))}
      </Box>
    </Box>
  );
}

function WalkTable({ walk, name, sideName, L }: {
  walk: WalkIn; name: (code: string) => string; sideName: (side: Side) => string; L: Say;
}) {
  const last = walk.moments.length - 1;
  const far = new Set(([1, -1] as Side[]).map((side) => furthestOf(walk, side)?.index));
  const stopOf = walk.units.map((_, i) => walk.moments.findIndex((m) => m.stopped.includes(i)));
  return (
    <Table size="sm" minW={`${8 + walk.units.length * 6}rem`}>
      <Thead>
        <Tr>
          <Th>{L('Time', '시간', '時間', '时间')}</Th>
          {walk.units.map((u) => (
            <Th key={`${u.side}${u.code}`}>
              <Text fontSize="xs" color="gray.500">{sideName(u.side)}</Text>
              <Text fontSize="xs" color={LINE_COLOR[u.line]}>{name(u.code)}</Text>
            </Th>
          ))}
        </Tr>
      </Thead>
      <Tbody>
        <Tr>
          <Td color="gray.400">{L('Range', '사거리', '射程', '射程')}</Td>
          {walk.units.map((u, i) => <Td key={i}>{u.approach}</Td>)}
        </Tr>
        <Tr>
          <Td color="gray.400" whiteSpace="nowrap">{L('Start slot', '시작 위치', '開始位置', '起始位置')}</Td>
          {walk.units.map((u, i) => <Td key={i}>{u.slot}</Td>)}
        </Tr>
        {walk.moments.map((m, k) => (
          <Tr key={k}>
            <Td fontVariantNumeric="tabular-nums">+{m.at.toFixed(3)}s</Td>
            {walk.units.map((_, i) => (
              <Td key={i} fontVariantNumeric="tabular-nums" whiteSpace="nowrap"
                color={stopOf[i] < k && !(k === last && far.has(i)) ? 'gray.500' : undefined}
                fontWeight={k === last && far.has(i) ? 'bold' : undefined}>
                {m.x[i].toFixed(2)}
                {stopOf[i] === k && ` ${L('stops', '정지', '停止', '停下')}`}
                {k === last && far.has(i) && ` · ${L('furthest', '가장 멂', '最遠', '最远')}`}
              </Td>
            ))}
          </Tr>
        ))}
      </Tbody>
    </Table>
  );
}
