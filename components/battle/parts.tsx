import { useMemo, useState, type ReactNode } from 'react';
import NextLink from '@/components/appLink';
import {
  Box, Button, Checkbox, Flex, HStack, Input, Modal, ModalBody, ModalCloseButton, ModalContent, ModalHeader,
  ModalOverlay, Select, SimpleGrid, Table, Tbody, Td, Text, Th, Thead, Tr, VStack, Wrap, WrapItem,
} from '@altterisk/game-hub/ui';
import { FilterChip } from '@altterisk/game-hub';
import { GameIcon } from '@/components/gameIcon';
import { characterName, typeLabel, tr } from '@/lib/characters';
import { characterHref } from '@/lib/routes';
import { FIELDS, clean, topGear, type Field, type Template } from '@/lib/battle/builds';
import { TIMED_UNITS, type BurstMode, type Kits, type UnitPlan, type WaveRow } from '@/lib/battle/engine';
import type { QuestCell } from '@/lib/battle/worker';
import type { CharacterData, IconManifest, StageData } from '@/lib/data';
import { dataText, type Lang } from '@/lib/i18n';

export type Ctx = { chars: CharacterData; kits: Kits; stages: StageData; icons: IconManifest | null; lang: Lang };
export type Member = { code: string; plan?: UnitPlan; pin?: boolean };

export const L = (ctx: { lang: Lang }, en: string, ko: string, ja: string, zh: string) => tr(ctx.lang, en, ko, ja, zh);
export const pct = (x: number) => (x > 1e-9 && x < 0.01 ? '<1%' : x < 1 - 1e-9 && x > 0.99 ? '>99%' : `${(100 * x).toFixed(0)}%`);
export const num = (n: number, lang: Lang) => Math.round(n).toLocaleString(lang === 'zh' ? 'zh-CN' : lang);
export const unitName = (ctx: Ctx, code: string) => {
  const c = ctx.chars.characters[code];
  if (c) return characterName(c, ctx.lang);
  const e = ctx.stages.enemies?.[code.split('~')[0]];
  return dataText(ctx.lang, e?.name, e?.nameEn) || ctx.kits.bodies[code]?.name || code;
};
export const byLine = (ctx: Ctx) => (a: string, b: string) => (ctx.chars.characters[a]?.approach ?? 0) - (ctx.chars.characters[b]?.approach ?? 0)
  || (ctx.chars.characters[a]?.id ?? 0) - (ctx.chars.characters[b]?.id ?? 0);

export function useEffectNames(chars: CharacterData, lang: Lang): (def: string) => string {
  return useMemo(() => {
    const out: Record<string, { name?: string | null; nameEn?: string | null }> = {};
    for (const s of Object.values(chars.skills)) {
      for (const b of [s.behaviour, s.variant?.behaviour]) {
        for (const list of [...(b?.hits ?? []), ...(b?.triggers ?? [])]) {
          for (const op of list.ops) if (op.define && (op.nameEn || op.name) && !out[op.define]) out[op.define] = { name: op.name, nameEn: op.nameEn };
        }
      }
    }
    return (def: string) => {
      if (def === 'KNOCKBACK') return tr(lang, 'Knockback', '넉백', 'ノックバック', '击退');
      const n = out[def];
      return (n ? dataText(lang, n.name ?? undefined, n.nameEn ?? undefined) : '').replace(/<[^>]+>/g, '') || tr(lang, 'Crowd control', '제어 효과', '行動阻害', '控制效果');
    };
  }, [chars, lang]);
}

const charIcon = (ctx: Ctx, code: string) => [ctx.chars.characters[code]?.iconPath, ctx.stages.enemies?.[code.split('~')[0]]?.iconPath, `Icon_${code.split('~')[0]}`];

export function Face({ ctx, code, size = 10 }: { ctx: Ctx; code: string; size?: number }) {
  return <GameIcon manifest={ctx.icons} group="char" names={charIcon(ctx, code)} size={size} borderRadius="md" title={unitName(ctx, code)} />;
}

export function TeamLine({ ctx, team }: { ctx: Ctx; team: string[] }) {
  const order = [...team].sort(byLine(ctx));
  return (
    <Flex gap={2} align="center" wrap="wrap">
      <HStack spacing={1} flexShrink={0}>{order.map((c) => <Face key={c} ctx={ctx} code={c} size={8} />)}</HStack>
      <Text fontSize="sm">
        {order.map((c, i) => (
          <span key={c}>{i ? ', ' : ''}<Text as={NextLink} href={characterHref(c)} color="accent.200">{unitName(ctx, c)}</Text></span>
        ))}
      </Text>
    </Flex>
  );
}

export function UnitPicker({ ctx, roster, taken, onPick, onClose }: {
  ctx: Ctx; roster: string[]; taken: Set<string>; onPick: (code: string) => void; onClose: () => void;
}) {
  const [query, setQuery] = useState('');
  const [attribute, setAttribute] = useState<number | null>(null);
  const list = useMemo(() => roster.map((c) => ctx.chars.characters[c]).filter(Boolean)
    .sort((a, b) => characterName(a, ctx.lang).localeCompare(characterName(b, ctx.lang))), [ctx, roster]);
  const q = query.trim().toLowerCase();
  const shown = list.filter((e) => (attribute == null || e.attributeType === attribute)
    && (!q || [e.name, e.nameEn, characterName(e, ctx.lang), e.code].some((s) => s?.toLowerCase().includes(q))));
  const attributes = Object.entries(ctx.chars.types.attribute).filter(([id]) => list.some((e) => String(e.attributeType) === id));
  return (
    <Modal isOpen onClose={onClose} size="3xl" scrollBehavior="inside">
      <ModalOverlay />
      <ModalContent bg="gray.800" mx={3}>
        <ModalHeader fontSize="md">{L(ctx, 'Add a partner', '파트너 추가', 'パートナーを追加', '添加伙伴')}</ModalHeader>
        <ModalCloseButton />
        <ModalBody>
          <VStack align="stretch" spacing={3}>
            <Input size="sm" autoFocus value={query} placeholder={L(ctx, 'Search', '검색', '検索', '搜索')} onChange={(e) => setQuery(e.target.value)} />
            <Wrap spacing={1}>
              {attributes.map(([id, type]) => (
                <WrapItem key={id}>
                  <FilterChip active={attribute === Number(id)} onClick={() => setAttribute(attribute === Number(id) ? null : Number(id))}>
                    <HStack spacing={1}>
                      <GameIcon manifest={ctx.icons} group="ui" name={type.icon} size={4} tint={type.color} reserve={false} />
                      <Text as="span">{typeLabel(type, ctx.lang)}</Text>
                    </HStack>
                  </FilterChip>
                </WrapItem>
              ))}
            </Wrap>
            <SimpleGrid columns={{ base: 4, sm: 6, md: 8 }} spacing={2}>
              {shown.map((e) => {
                const used = taken.has(e.code);
                return (
                  <VStack key={e.code} as="button" type="button" spacing={0.5} p={1} borderRadius="md" opacity={used ? 0.3 : 1}
                    cursor={used ? 'not-allowed' : 'pointer'} _hover={used ? undefined : { bg: 'whiteAlpha.100' }}
                    aria-disabled={used} onClick={() => !used && onPick(e.code)}>
                    <Face ctx={ctx} code={e.code} size={12} />
                    <Text fontSize="0.65rem" noOfLines={1} maxW="100%">{characterName(e, ctx.lang)}</Text>
                  </VStack>
                );
              })}
            </SimpleGrid>
          </VStack>
        </ModalBody>
      </ModalContent>
    </Modal>
  );
}

const FIELD_LABEL: Record<Field, [string, string, string, string]> = {
  star: ['★', '★', '★', '★'],
  level: ['Level', '레벨', 'レベル', '等级'],
  skill1: ['Skill 1', '스킬 1', 'スキル1', '技能1'],
  skill2: ['Skill 2', '스킬 2', 'スキル2', '技能2'],
  burst: ['Burst', '버스트', 'バースト', '爆发'],
  surface: ['Infusion A', '주입 A', '注入A', '注入A'],
  deep: ['Infusion B', '주입 B', '注入B', '注入B'],
  love: ['Affection', '호감도', 'アフェクション', '好感'],
};
export const fieldLabel = (ctx: Ctx, f: Field) => L(ctx, ...FIELD_LABEL[f]);

function NumField({ label, value, min, max, onChange }: { label: string; value: number; min: number; max: number; onChange: (v: number) => void }) {
  return (
    <VStack align="stretch" spacing={0.5}>
      <Text as="label" fontSize="xs" color="gray.400">
        {label}
        <Input size="xs" type="number" min={min} max={max} value={value} mt={0.5} w="100%"
          onChange={(e) => { const n = Math.round(Number(e.target.value)); if (Number.isFinite(n)) onChange(Math.max(min, Math.min(max, n))); }} />
      </Text>
    </VStack>
  );
}

const gearSummary = (plan: UnitPlan) => {
  const rows = Object.values(plan.gear).filter((g) => g.tier > 0);
  if (!rows.length) return '';
  const tiers = [...new Set(rows.map((g) => g.tier))];
  const levels = [...new Set(rows.map((g) => g.level))];
  return `T${tiers.length === 1 ? tiers[0] : `${Math.min(...tiers)}-${Math.max(...tiers)}`} Lv${levels.length === 1 ? levels[0] : `${Math.min(...levels)}-${Math.max(...levels)}`}`;
};
export const buildText = (plan: UnitPlan) => [`${plan.star}★`, `Lv${plan.level}`, `${plan.skill1}/${plan.skill2}/${plan.burst}`,
  plan.surface || plan.deep ? `${plan.surface}/${plan.deep}` : '', gearSummary(plan)].filter(Boolean).join(' · ');

export function BuildEditor({ ctx, plan, onChange }: { ctx: Ctx; plan: UnitPlan; onChange: (plan: UnitPlan) => void }) {
  const first = Object.values(plan.gear).find((g) => g.tier > 0) ?? { tier: 0, level: 0 };
  const tiers = [...new Set(Object.values(ctx.chars.equipment).flatMap((s) => (s.tiers ?? []).map((t) => t.tier)))].sort((a, b) => a - b);
  const top = topGear(ctx.chars);
  const set = (raw: Partial<UnitPlan> & { gearTier?: number; gearLevel?: number }) => onChange(clean(ctx.chars, plan.code, { ...plan, ...raw, gear: raw.gearTier !== undefined ? undefined : plan.gear }));
  return (
    <SimpleGrid columns={{ base: 3, sm: 5 }} spacing={2}>
      {FIELDS.map((f) => (
        <NumField key={f} label={fieldLabel(ctx, f)} value={plan[f]} min={0} max={999} onChange={(v) => set({ [f]: v })} />
      ))}
      <Text as="label" fontSize="xs" color="gray.400">
        {L(ctx, 'Gear tier', '장비 등급', '装備ティア', '装备阶级')}
        <Select size="xs" mt={0.5} value={first.tier} onChange={(e) => set({ gearTier: Number(e.target.value), gearLevel: first.level || top.level })}>
          <option value={0}>—</option>
          {tiers.map((t) => <option key={t} value={t}>{`T${t}`}</option>)}
        </Select>
      </Text>
      <NumField label={L(ctx, 'Gear level', '장비 레벨', '装備レベル', '装备等级')} value={first.level} min={0} max={999}
        onChange={(v) => set({ gearTier: first.tier, gearLevel: v })} />
    </SimpleGrid>
  );
}

const TEMPLATE_MAX = (chars: CharacterData): Template => ({
  star: chars.statCaps.star, level: chars.statCaps.level, skill1: 10, skill2: 10, burst: 5, surface: 10, deep: 10, love: chars.statCaps.love,
  gearTier: topGear(chars).tier, gearLevel: topGear(chars).level,
});

export function TemplateEditor({ ctx, value, onChange }: { ctx: Ctx; value: Template; onChange: (t: Template) => void }) {
  const top = TEMPLATE_MAX(ctx.chars);
  const low = (f: keyof Template) => (f === 'surface' || f === 'deep' || f === 'love' || f === 'gearTier' || f === 'gearLevel' ? 0 : 1);
  const set = (f: keyof Template, v: number) => onChange({ ...value, [f]: Math.max(low(f), Math.min(top[f], v)) });
  return (
    <SimpleGrid columns={{ base: 3, sm: 5 }} spacing={2}>
      {FIELDS.map((f) => <NumField key={f} label={fieldLabel(ctx, f)} value={value[f]} min={low(f)} max={top[f]} onChange={(v) => set(f, v)} />)}
      <NumField label={L(ctx, 'Gear tier', '장비 등급', '装備ティア', '装备阶级')} value={value.gearTier} min={0} max={top.gearTier} onChange={(v) => set('gearTier', v)} />
      <NumField label={L(ctx, 'Gear level', '장비 레벨', '装備レベル', '装备等级')} value={value.gearLevel} min={0} max={top.gearLevel} onChange={(v) => set('gearLevel', v)} />
    </SimpleGrid>
  );
}

export function TeamEditor({ ctx, members, onChange, planOf, roster, pinnable, overridable = true }: {
  ctx: Ctx; members: Member[]; onChange: (m: Member[]) => void; planOf: (m: Member) => UnitPlan; roster: string[]; pinnable: boolean; overridable?: boolean;
}) {
  const [picking, setPicking] = useState(false);
  const [open, setOpen] = useState<string | null>(null);
  const order = [...members].sort((a, b) => byLine(ctx)(a.code, b.code));
  const put = (code: string, m: Member | null) => onChange(m ? members.map((x) => (x.code === code ? m : x)) : members.filter((x) => x.code !== code));
  return (
    <VStack align="stretch" spacing={2}>
      {order.map((m) => {
        const plan = planOf(m);
        return (
          <Box key={m.code} borderWidth="1px" borderColor="whiteAlpha.200" borderRadius="md" p={2}>
            <Flex gap={2} align="center" wrap="wrap">
              <Face ctx={ctx} code={m.code} size={10} />
              <VStack align="start" spacing={0} flex="1" minW="8rem">
                <Text as={NextLink} href={characterHref(m.code)} fontSize="sm" fontWeight="bold" color="accent.200">{unitName(ctx, m.code)}</Text>
                <Text fontSize="xs" color="gray.400">
                  {buildText(plan)}{m.plan ? ` · ${L(ctx, 'edited', '수정함', '編集済み', '已修改')}` : ''}
                </Text>
              </VStack>
              <Flex gap={1} wrap="wrap">
                {pinnable && (
                  <Checkbox size="sm" isChecked={!!m.pin} onChange={(e) => put(m.code, { ...m, pin: e.target.checked })}>
                    {L(ctx, 'Keep in searches', '검색에 항상 포함', '検索で固定', '搜索时保留')}
                  </Checkbox>
                )}
                {overridable && (
                  <Button size="xs" variant="outline" aria-expanded={open === m.code} onClick={() => setOpen(open === m.code ? null : m.code)}>
                    {L(ctx, 'Build', '육성', '育成', '养成')}
                  </Button>
                )}
                <Button size="xs" variant="ghost" aria-label={`${L(ctx, 'Remove', '제거', '外す', '移除')} ${unitName(ctx, m.code)}`} onClick={() => put(m.code, null)}>×</Button>
              </Flex>
            </Flex>
            {open === m.code && overridable && (
              <VStack align="stretch" spacing={2} mt={2}>
                <BuildEditor ctx={ctx} plan={plan} onChange={(p) => put(m.code, { ...m, plan: p })} />
                {m.plan && (
                  <Button size="xs" variant="outline" alignSelf="start" onClick={() => put(m.code, { code: m.code, pin: m.pin })}>
                    {L(ctx, 'Use the build settings', '육성 설정 따르기', '育成設定に戻す', '恢复养成设置')}
                  </Button>
                )}
              </VStack>
            )}
          </Box>
        );
      })}
      {members.length < 5 && (
        <Button size="sm" variant="outline" alignSelf="start" onClick={() => setPicking(true)}>
          {L(ctx, 'Add a partner', '파트너 추가', 'パートナーを追加', '添加伙伴')} ({members.length} / 5)
        </Button>
      )}
      {picking && (
        <UnitPicker ctx={ctx} roster={roster} taken={new Set(members.map((m) => m.code))} onClose={() => setPicking(false)}
          onPick={(code) => { onChange([...members, { code }]); if (members.length >= 4) setPicking(false); }} />
      )}
    </VStack>
  );
}

export function Bar({ value, max, label }: { value: number; max: number; label: string }) {
  return (
    <Box role="meter" aria-label={label} aria-valuemin={0} aria-valuemax={max} aria-valuenow={value} flex="1" minW="4rem" h={2} borderRadius="full" bg="whiteAlpha.200">
      <Box h="100%" borderRadius="full" bg="accent.400" w={`${max ? Math.min(100, (100 * value) / max) : 0}%`} />
    </Box>
  );
}

export function Foes({ ctx, waves }: { ctx: Ctx; waves: WaveRow[] }) {
  return (
    <SimpleGrid columns={{ base: 1, md: Math.min(3, waves.length) }} spacing={2}>
      {waves.map((w, i) => {
        const list = new Map<string, { code: string; level: number; hp: number; n: number }>();
        for (const f of w.foes) {
          const k = `${f.body ?? f.code}|${f.level}|${f.stats[3]}`;
          const x = list.get(k);
          if (x) x.n += 1; else list.set(k, { code: f.code, level: f.level, hp: f.stats[3], n: 1 });
        }
        return (
          <Box key={i} borderWidth="1px" borderColor="whiteAlpha.200" borderRadius="md" p={2}>
            <Text fontSize="xs" fontWeight="bold" mb={1}>{L(ctx, `Wave ${i + 1}`, `웨이브 ${i + 1}`, `ウェーブ${i + 1}`, `第${i + 1}波`)} · {w.time}s</Text>
            <VStack align="stretch" spacing={1}>
              {[...list.values()].map((f) => (
                <Flex key={`${f.code}${f.level}${f.hp}`} gap={2} align="center">
                  <Face ctx={ctx} code={f.code} size={7} />
                  <Text fontSize="xs">
                    {unitName(ctx, f.code)}{f.n > 1 ? ` ×${f.n}` : ''}
                    <Text as="span" color="gray.400"> Lv{f.level} · {num(f.hp, ctx.lang)} HP</Text>
                  </Text>
                </Flex>
              ))}
            </VStack>
          </Box>
        );
      })}
    </SimpleGrid>
  );
}

function WaveDetails({ ctx, cell, i, effect }: { ctx: Ctx; cell: QuestCell; i: number; effect: (def: string) => string }) {
  const stats = cell.breakdown?.[i];
  const entered = i === 0 ? cell.runs : cell.deathless[i - 1];
  const passed = cell.deathless[i];
  if (!stats) return null;
  const names = (codes: string) => codes.split('+').filter(Boolean).map((c) => unitName(ctx, c)).join(' + ');
  const losses = Object.entries(stats.losses).sort((a, b) => b[1] - a[1]);
  const controls = Object.entries(stats.controls).sort((a, b) => b[1][0] - a[1][0]);
  const share = (n: number, total: number) => (total ? `${(100 * n / total).toFixed(1)}% (${n}/${total})` : '—');
  return (
    <VStack align="stretch" spacing={2} pl={2} pt={1}>
      <Text fontSize="xs" color="gray.400">
        {L(ctx, 'Entered with everyone alive', '전원 생존으로 진입', '全員生存で突入', '全员存活进入')} {entered} · {L(ctx, 'Finished with everyone alive', '전원 생존으로 종료', '全員生存で終了', '全员存活结束')} {passed}
      </Text>
      {losses.length > 0 && (
        <Box>
          <Text fontSize="xs" fontWeight="bold">{L(ctx, 'First losses and what defeated them', '첫 전사와 원인', '最初の戦闘不能と相手', '首个阵亡及其来源')}</Text>
          {losses.slice(0, 8).map(([k, n]) => {
            const [fallen, by] = k.split('|');
            return <Text key={k} fontSize="xs">{names(fallen)}{by ? ` ← ${names(by)}` : ''} <b>× {n}</b></Text>;
          })}
        </Box>
      )}
      {controls.length > 0 && (
        <Box overflowX="auto">
          <Text fontSize="xs" fontWeight="bold">{L(ctx, 'Opening crowd control and survival', '초반 제어 효과와 생존', '序盤の行動阻害と生存', '开场控制与存活')}</Text>
          <Text fontSize="xs" color="gray.400">{L(ctx, 'Runs that entered with everyone alive; effects landed in the first 5 seconds.', '전원 생존으로 진입한 판만, 처음 5초 안에 들어간 효과.', '全員生存で突入した回のみ。最初の5秒で入った効果。', '仅统计全员存活进入的场次；前5秒内生效的效果。')}</Text>
          <Table size="sm" minW="28rem">
            <Thead><Tr>
              <Th>{L(ctx, 'Partner · effect · enemy', '파트너 · 효과 · 적', 'パートナー・効果・敵', '伙伴·效果·敌人')}</Th>
              <Th isNumeric>{L(ctx, 'With it', '들어감', 'あり', '生效')}</Th>
              <Th isNumeric>{L(ctx, 'Without it', '안 들어감', 'なし', '未生效')}</Th>
            </Tr></Thead>
            <Tbody>
              {controls.slice(0, 12).map(([k, [n, alive]]) => {
                const [caster, def, target] = k.split('|');
                return (
                  <Tr key={k}>
                    <Td fontSize="xs">{unitName(ctx, caster)} · {effect(def)} · {unitName(ctx, target)}</Td>
                    <Td isNumeric fontSize="xs">{share(alive, n)}</Td>
                    <Td isNumeric fontSize="xs">{share(passed - alive, entered - n)}</Td>
                  </Tr>
                );
              })}
            </Tbody>
          </Table>
        </Box>
      )}
    </VStack>
  );
}

// `summed`: the caller already shows the goals and average time, so they are left out here
export function CellView({ ctx, cell, goals, waves, effect, summed }: { ctx: Ctx; cell: QuestCell; goals: string[]; waves: number; effect: (def: string) => string; summed?: boolean }) {
  const all = cell.units.reduce((n, u) => n + u[1], 0) || 1;
  return (
    <VStack align="stretch" spacing={2}>
      <Flex gap={3} wrap="wrap" fontSize="sm">
        {!summed && goals.map((g, i) => <Text key={i}>{g}: <b>{pct(cell.goals[i] ?? 0)}</b></Text>)}
        {(cell.goals[0] ?? 0) < 1 - 1e-6 && <Text>{L(ctx, 'Gets through', '진행도', '進行度', '推进')}: <b>{pct(cell.reached / waves)}</b></Text>}
        {cell.near && <Text>{L(ctx, 'Wins half against enemies', '절반 승리: 적 약화', '半分勝てる敵の弱体', '胜率过半需敌人减弱')} <b>{Math.round(100 * (1 - cell.near))}%</b></Text>}
        {!summed && <Text color="gray.400">{L(ctx, 'Average time', '평균 시간', '平均時間', '平均时间')} {cell.seconds.toFixed(0)}s</Text>}
      </Flex>
      {cell.deathless.length > 1 || cell.breakdown ? (
        <VStack align="stretch" spacing={1}>
          <Text fontSize="xs" fontWeight="bold">{L(ctx, 'Waves cleared with everyone alive (cleared at all)', '전원 생존 웨이브 클리어 (클리어만)', '全員生存でのウェーブ突破（突破のみ）', '全员存活通过的波次（仅通过）')}</Text>
          {cell.deathless.map((n, i) => {
            const line = (
              <Flex gap={2} align="center" fontSize="xs" w="100%">
                <Text w="4.5rem" flexShrink={0}>{L(ctx, `Wave ${i + 1}`, `웨이브 ${i + 1}`, `ウェーブ${i + 1}`, `第${i + 1}波`)}</Text>
                <Bar value={n} max={cell.runs} label={L(ctx, `Wave ${i + 1}`, `웨이브 ${i + 1}`, `ウェーブ${i + 1}`, `第${i + 1}波`)} />
                <Text w="3rem" textAlign="right" fontWeight="bold">{pct(n / cell.runs)}</Text>
                {cell.cleared && <Text w="3.5rem" textAlign="right" color="gray.400" title={L(ctx, 'Cleared', '클리어', '突破', '通过')}>({pct((cell.cleared[i] ?? 0) / cell.runs)})</Text>}
              </Flex>
            );
            return cell.breakdown ? (
              <details key={i} className="mad-battle-wave"><summary>{line}</summary><WaveDetails ctx={ctx} cell={cell} i={i} effect={effect} /></details>
            ) : <Box key={i}>{line}</Box>;
          })}
        </VStack>
      ) : null}
      <details className="mad-battle-wave">
        <summary><Text as="span" fontSize="xs" fontWeight="bold">{L(ctx, 'Damage and survival per partner', '파트너별 피해량과 생존', 'パートナー別のダメージと生存', '各伙伴伤害与存活')}</Text></summary>
        <VStack align="stretch" spacing={1} pt={1}>
          {[...cell.units].sort((a, b) => b[1] - a[1]).map(([code, dmg, alive]) => (
            <Flex key={code} gap={2} align="center" fontSize="xs" wrap="wrap">
              <Text w="8rem" flexShrink={0} noOfLines={1}>{unitName(ctx, code)}</Text>
              <Bar value={dmg} max={all} label={unitName(ctx, code)} />
              <Text>{num(dmg, ctx.lang)} ({pct(dmg / all)})</Text>
              <Text color="gray.400">{L(ctx, 'Survives', '생존', '生存', '存活')} {pct(alive)}</Text>
            </Flex>
          ))}
        </VStack>
      </details>
    </VStack>
  );
}

export function Status({ ctx, text, onStop }: { ctx: Ctx; text: string; onStop: () => void }) {
  return (
    <Flex gap={2} align="center" wrap="wrap">
      <Text fontSize="sm" color="gray.300" role="status" flex="1">{text}</Text>
      <Button size="xs" variant="outline" onClick={onStop}>{L(ctx, 'Stop', '중지', '停止', '停止')}</Button>
    </Flex>
  );
}

export function Note({ children }: { children: ReactNode }) {
  return <Text fontSize="xs" color="gray.400">{children}</Text>;
}

export function BurstSelect({ ctx, value, onChange }: { ctx: Ctx; value: BurstMode; onChange: (v: BurstMode) => void }) {
  return (
    <Select size="sm" w="auto" aria-label={L(ctx, 'Bursts', '버스트', 'バースト', '爆发')} value={value} onChange={(e) => onChange(e.target.value === 'timed' ? 'timed' : 'auto')}>
      <option value="auto">{L(ctx, 'Auto bursts', '자동 버스트', 'オートバースト', '自动爆发')}</option>
      <option value="timed">{L(ctx, 'Timed bursts', '타이밍 버스트', 'タイミングバースト', '择时爆发')}</option>
    </Select>
  );
}

const skillOf = (ctx: Ctx, code: string, type: number) => {
  const set = ctx.chars.skillSets[String(ctx.chars.characters[code]?.skillSetGroup)]?.['5'] ?? [];
  const id = set.map(String).find((x) => ctx.kits.base[x]?.type === type && ctx.kits.base[x]?.cat !== 4);
  const sk = id ? ctx.chars.skills[id] : undefined;
  return dataText(ctx.lang, sk?.name, sk?.nameEn).replace(/<[^>]+>/g, '');
};

// the timed rule of each team member that has one
export function TimedRules({ ctx, team, waves }: { ctx: Ctx; team: string[]; waves: number }) {
  const effect = useEffectNames(ctx.chars, ctx.lang);
  const rows = team.filter((c) => TIMED_UNITS.includes(c)).map((c) => {
    const name = unitName(ctx, c);
    if (c === 'CH0019') {
      const s2 = skillOf(ctx, c, 3); const taste = effect('define_trigger_ch0019');
      return waves > 1
        ? L(ctx, `${name}: bursts during ${s2} so ${taste} stays`, `${name}: ${s2} 도중에 버스트해 ${taste} 유지`, `${name}: ${s2}の最中にバーストして${taste}を維持`, `${name}: 在${s2}途中爆发，保留${taste}`)
        : L(ctx, `${name}: auto (one wave)`, `${name}: 자동 (웨이브 1개)`, `${name}: オート（1ウェーブ）`, `${name}: 自动（单波次）`);
    }
    if (c === 'CH0040') { const y = effect('define_trigger_ch0040_skill02_debuff'); return L(ctx, `${name}: bursts once 3 enemies have ${y}`, `${name}: 적 3명에게 ${y}이 걸리면 버스트`, `${name}: 敵3体に${y}が付いたらバースト`, `${name}: 3名敌人带有${y}时爆发`); }
    if (c === 'CH0057') { const t = effect('define_trigger_ch0057'); return L(ctx, `${name}: bursts once 2 enemies have ${t}`, `${name}: 적 2명에게 ${t}이 걸리면 버스트`, `${name}: 敵2体に${t}が付いたらバースト`, `${name}: 2名敌人带有${t}时爆发`); }
    return L(ctx, `${name}: bursts when an ally is at 40% HP or less`, `${name}: 아군 체력이 40% 이하일 때 버스트`, `${name}: 味方のHPが40%以下でバースト`, `${name}: 有队友生命值不高于40%时爆发`);
  });
  if (!rows.length) return <Note>{L(ctx, 'No one in this team has a timed burst; all burst on auto.', '이 팀에는 타이밍 버스트 대상이 없어 모두 자동으로 버스트합니다.', 'このチームにタイミングバーストの対象はおらず、全員オートでバーストします。', '本队没有择时爆发的角色，全部自动爆发。')}</Note>;
  return <VStack align="stretch" spacing={0}>{rows.map((r) => <Note key={r}>{r}</Note>)}</VStack>;
}
