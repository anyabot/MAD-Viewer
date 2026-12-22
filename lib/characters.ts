// Node suites load this module directly: no runtime import through `@/`.
import type { SkinKind } from '@/components/skinViewer/types';
import type { Lang, Localized } from '@/lib/i18n';
import type {
  CharacterData, CharacterEntry, EquipmentEntry, EquipmentTier, InfusionNode, InfusionPath,
  ItemEntry, PlaceEntry,
  SkillDetail, SkillEntry, SkillGate, SkillVariant, SkillHit, SkillMagnitude, SkillMoveTarget, SkillOp, SkillStat,
  SkinListEntry, TypeEntry,
} from '@/lib/data';

export type TypeTable = keyof CharacterData['types'];

// The `*_type` column on a character for each table it can be filtered by.
export const TYPE_FIELD: Record<TypeTable, keyof CharacterEntry> = {
  attribute: 'attributeType',
  role: 'roleType',
  position: 'positionType',
  division: 'divisionType',
  faction: 'factionType',
};

export const TYPE_LABEL: Record<TypeTable, Localized> = {
  attribute: { en: 'Element', ko: '속성', ja: '属性', zh: '属性' },
  role: { en: 'Role', ko: '역할', ja: '役割', zh: '职能' },
  position: { en: 'Position', ko: '포지션', ja: 'ポジション', zh: '站位' },
  division: { en: 'Division', ko: '진영', ja: 'ディビジョン', zh: '所属' },
  faction: { en: 'Faction', ko: '소속', ja: 'ファクション', zh: '阵营' },
};

export function typeValue(entry: CharacterEntry, table: TypeTable): number | null {
  const v = entry[TYPE_FIELD[table]];
  return typeof v === 'number' ? v : null;
}

export function membersOfType(
  characters: Record<string, CharacterEntry>, table: TypeTable, value: number,
): CharacterEntry[] {
  return Object.values(characters)
    .filter((c) => !c.unreleased && typeValue(c, table) === value)
    .sort((a, b) => a.code.localeCompare(b.code));
}

// The game places a party's units by approach, then id; the player cannot reorder them.
export function lineMembers(
  characters: Record<string, CharacterEntry>, entry: CharacterEntry,
): CharacterEntry[] {
  if (entry.approach == null || entry.positionType == null) return [];
  return Object.values(characters)
    .filter((c) => c.characterType === 1 && (!c.unreleased || c.code === entry.code)
      && c.approach != null
      && c.positionType === entry.positionType)
    .sort((a, b) => a.approach! - b.approach! || (a.id ?? 0) - (b.id ?? 0));
}

export function typeOf(
  entry: CharacterEntry | null, types: CharacterData['types'] | null, table: TypeTable,
): TypeEntry | null {
  if (!entry || !types) return null;
  const v = typeValue(entry, table);
  return v == null ? null : types[table][String(v)] ?? null;
}

// `icon` alone is not always extractable, so the whole candidate list is preferred.
export function typeIcons(t: TypeEntry | null): string[] {
  if (!t) return [];
  return t.icons?.length ? t.icons : (t.icon ? [t.icon] : []);
}

export function tr(lang: Lang, en: string, ko: string, ja: string, zh: string): string {
  return lang === 'ko' ? ko : lang === 'ja' ? ja : lang === 'zh' ? zh : en;
}

// A game label carried as Korean and English; other locales go through the app's resolver.
export function gameLabel(lang: Lang, ko?: string | null, en?: string | null): string {
  if (resolveText) return resolveText(lang, ko, en);
  return (lang === 'ko' ? ko || en : en || ko) || '';
}

// A row the generator's table does not cover yet still has to render.
export function typeLabel(t: TypeEntry | null, lang: Lang = 'en'): string {
  if (!t) return '';
  return gameLabel(lang, t.name, t.en);
}

// One rendered description per skill level, so an index stays valid either way.
export function skillDescs(skill: SkillEntry, lang: Lang = 'en'): string[] {
  const en = lang === 'en' ? skill.descEn : null;
  return en && en.length === skill.desc.length ? en : skill.desc;
}

// Only `Attribute_Icon_Data` carries a colour; its icons are flat white silhouettes the game tints.
export function typeTint(t: TypeEntry | null): string | null {
  return t?.color ?? null;
}

// `attribute` 0 is 모든 속성, a UI catch-all no character carries.
export function filterRows(
  types: CharacterData['types'], table: TypeTable,
): [string, TypeEntry][] {
  return Object.entries(types[table])
    .filter(([value]) => !(table === 'attribute' && value === '0'));
}

// `characterType` 1 is playable, 2 an NPC; only playable rows carry a rarity, role or faction.
export function isPlayable(entry: CharacterEntry): boolean {
  return entry.characterType === 1;
}

// A page with nothing past a name stays out of search.
export function hasProfile(entry: CharacterEntry): boolean {
  return isPlayable(entry) || !!(entry.descEn || entry.desc);
}

// A playable character and a non-character asset both go unbadged.
const ROSTER_NOTE: Record<string, Localized> = {
  unreleased: { en: 'UNRELEASED', ko: '미출시', ja: '未実装', zh: '未上线' },
  story: { en: 'STORY', ko: '스토리', ja: 'ストーリー', zh: '剧情' },
  npc: { en: 'NPC', ko: 'NPC', ja: 'NPC', zh: 'NPC' },
};

export function rosterNote(
  entry: CharacterEntry | null, lang: Lang = 'en',
): { label: string; scheme: string } | null {
  if (!entry) return null;
  if (entry.unreleased) return { label: ROSTER_NOTE.unreleased[lang], scheme: 'purple' };
  if (entry.storyOnly) return { label: ROSTER_NOTE.story[lang], scheme: 'teal' };
  if (entry.characterType === 2) return { label: ROSTER_NOTE.npc[lang], scheme: 'gray' };
  return null;
}

// Only playable characters carry an English name, so an NPC reads Korean in either language.
type TextResolver = (lang: Lang, ko?: string | null, en?: string | null) => string;
let resolveText: TextResolver | null = null;

// Set by the app to `dataText`; left unset under node, where the plain ko/en choice applies.
export function setTextResolver(fn: TextResolver): void {
  resolveText = fn;
}

export function characterName(entry: CharacterEntry | null, lang: Lang = 'en'): string {
  if (!entry) return '';
  const primary = resolveText ? resolveText(lang, entry.name, entry.nameEn)
    : lang === 'ko' ? entry.name : (entry.nameEn || entry.name);
  return primary || entry.code;
}

export function characterSubName(entry: CharacterEntry | null, lang: Lang = 'en'): string {
  if (!entry || !entry.nameEn) return '';
  if (lang === 'ja' || lang === 'zh') return characterName(entry, lang) === entry.nameEn ? '' : entry.nameEn;
  if (resolveText) {
    const primary = resolveText(lang, entry.name, entry.nameEn);
    return primary === entry.name ? entry.nameEn : entry.name;
  }
  return lang === 'ko' ? entry.nameEn : entry.name;
}

// The second English column is usually the same name in caps, so show it only when the two differ.
export function altNameEn(entry: CharacterEntry): string | null {
  const alt = entry.nameUppercase;
  if (!alt) return null;
  const plain = (s: string) => s.replace(/[^a-z0-9]/gi, '').toLowerCase();
  return plain(alt) === plain(entry.nameEn ?? '') ? null : alt;
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July',
  'August', 'September', 'October', 'November', 'December'];

export function birthdayText(entry: CharacterEntry, lang: Lang = 'en'): string | null {
  const b = entry.birthday;
  if (!b || b.length < 2 || !b[0]) return null;
  if (lang === 'ko') return `${b[0]}월 ${b[1]}일`;
  if (lang === 'ja' || lang === 'zh') return `${b[0]}月${b[1]}日`;
  return `${MONTHS[b[0] - 1] ?? b[0]} ${b[1]}`;
}

// UTC, or a local midnight shifts the stored date a day either way.
export function lockedUntilText(iso: string, lang: Lang = 'en'): string {
  const at = new Date(`${iso}T00:00:00Z`);
  if (Number.isNaN(at.getTime())) return iso;
  return at.toLocaleDateString(tr(lang, 'en-GB', 'ko-KR', 'ja-JP', 'zh-CN'), {
    year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC',
  });
}

// An id with no `items` row is dropped rather than rendered as a blank.
export function giftsOf(
  entry: CharacterEntry, items: CharacterData['items'],
): (ItemEntry & { id: number })[] {
  return (entry.giftItems ?? []).flatMap((id) => {
    const item = items[String(id)];
    return item ? [{ ...item, id }] : [];
  });
}

// Only the region is in the master data, so a character with no script falls back to the whole region.
export function datePlacesOf(
  entry: CharacterEntry, places: CharacterData['places'],
): { division: number; places: PlaceEntry[] }[] {
  const picked = entry.datePlaces ?? [];
  return (entry.dateDivisions ?? []).map((division) => {
    const all = places[String(division)] ?? [];
    const own = picked.flatMap((id) => all.filter((p) => p.id === id));
    return { division, places: own.length ? own : all };
  });
}

export function equipLabel(
  slot: { type: number; name?: string | null; nameEn?: string | null },
  lang: Lang = 'en',
): string {
  return gameLabel(lang, slot.name, slot.nameEn) || String(slot.type);
}

export function equipmentSlotsOf(
  entry: CharacterEntry, equipment: CharacterData['equipment'],
): (EquipmentEntry & { type: number })[] {
  return (entry.equipmentSlots ?? []).flatMap((type) => {
    const slot = equipment[String(type)];
    return slot ? [{ ...slot, type }] : [];
  });
}

/** `level` is clamped to the tier's own cap. */
export type EquipInput = { type: number; tier: number; level: number };

export type StatInput = {
  level: number;
  star: number;
  /** Rank 1 is part of a unit's baseline; 0 reads the block without any affection. */
  love: number;
  equipment: EquipInput[];
  /** Nodes infused per path, counted from step 1. */
  infusion?: Partial<Record<InfusionPath, number>>;
};

// The terms are kept apart so the page can show where the number comes from.
export type StatRow = {
  stat: string;
  label: string;
  name: string | null;
  display: number;
  base: number;
  equipment: number;
  love: number;
  infusion: number;
  total: number;
};

export const INFUSION_PATHS: InfusionPath[] = ['surface', 'deep'];

export function infusionNodes(entry: CharacterEntry, path: InfusionPath): InfusionNode[] {
  return (entry.infusion?.nodes ?? [])
    .filter((node) => node.path === path)
    .sort((a, b) => a.step - b.step);
}

// A node needs every earlier step on its own path and its own star grade.
export function infusionReach(entry: CharacterEntry, path: InfusionPath, star: number): number {
  const nodes = infusionNodes(entry, path);
  const blocked = nodes.findIndex((node) => node.grade > star);
  return blocked < 0 ? nodes.length : blocked;
}

export function activeInfusion(
  entry: CharacterEntry, counts: StatInput['infusion'], star: number,
): InfusionNode[] {
  return INFUSION_PATHS.flatMap((path) => {
    const count = Math.min(Math.max(Math.round(counts?.[path] ?? 0), 0),
      infusionReach(entry, path, star));
    return infusionNodes(entry, path).slice(0, count);
  });
}

function clamp(value: number, low: number, high: number): number {
  return Math.min(high, Math.max(low, Math.round(value) || low));
}

// The game truncates toward zero rather than rounding.
function truncate(value: number): number {
  return value < 0 ? Math.ceil(value) : Math.floor(value);
}

// Trims double noise to 15 significant digits.
function decimal(value: number): number {
  return Number(value.toPrecision(15));
}

// Applied to the base block and the equipment delta separately: rounding only the total drifts from the game.
export function roundStat(display: number, value: number): number {
  const scale = display === 1 ? 100 : display === 2 ? 10000 : 0;
  return scale ? truncate(decimal(decimal(value) * scale)) / scale : value;
}

/** As the game prints it: a percentage when the display type is 2. */
export function statText(display: number, value: number): string {
  if (display === 2) return `${Number((value * 100).toFixed(2))}%`;
  return String(Number(value.toFixed(2)));
}

function tierOf(
  data: CharacterData, slot: EquipInput,
): EquipmentTier | null {
  return (data.equipment[String(slot.type)]?.tiers ?? [])
    .find((t) => t.tier === slot.tier) ?? null;
}

/** With the slot's level already applied. */
export function equipmentGrants(
  data: CharacterData, slot: EquipInput,
): { stat: string; calc: string; value: number }[] {
  const tier = tierOf(data, slot);
  if (!tier) return [];
  const steps = Math.max(0, Math.min(slot.level, tier.maxLevel) - 1);
  return tier.options.flatMap((option) => (option.stat && option.calc
    ? [{
      stat: option.stat, calc: option.calc,
      value: option.value + option.perLevel * steps,
    }]
    : []));
}

// A row per grade whatever the rarity, plus a cap row repeating the top grade; neither is reachable.
export function statGrades(entry: CharacterEntry, data: CharacterData): number[] {
  const floor = entry.defaultStar ?? 1;
  return Object.keys(entry.baseStats ?? {}).map(Number)
    .filter((g) => g >= floor && g <= data.statCaps.star)
    .sort((a, b) => a - b);
}

// `base = round(battle + perLevel * (level - 1))`, `equip = round(flat + base * fractional)`, plus affection ranks 1..love.
export function computeStats(
  entry: CharacterEntry, data: CharacterData, input: StatInput, lang: Lang = 'en',
): StatRow[] {
  const caps = data.statCaps;
  const star = String(clamp(input.star, 1, caps.star));
  const level = clamp(input.level, 1, caps.level);
  const base = entry.baseStats?.[star] ?? {};
  const perLevel = entry.levelStats?.[star] ?? {};

  const add: Record<string, number> = {};
  const mul: Record<string, number> = {};
  for (const slot of input.equipment) {
    for (const grant of equipmentGrants(data, slot)) {
      const into = grant.calc === 'MULTIPLICATION' ? mul
        : grant.calc === 'ADDTION' ? add : null;
      if (into) into[grant.stat] = (into[grant.stat] ?? 0) + grant.value;
    }
  }

  const love: Record<string, number> = {};
  const ranks = Math.min(Math.max(Math.round(input.love) || 0, 0), caps.love);
  for (const rank of (entry.loveStats ?? []).slice(0, ranks)) {
    for (const [stat, value] of Object.entries(rank)) {
      love[stat] = (love[stat] ?? 0) + value;
    }
  }

  const infuseAdd: Record<string, number> = {};
  const infuseMul: Record<string, number> = {};
  for (const node of activeInfusion(entry, input.infusion, Number(star))) {
    for (const bonus of node.bonuses) {
      if (bonus.special || !bonus.stat) continue;
      const into = bonus.calc === 'MULTIPLICATION' ? infuseMul
        : bonus.calc === 'ADDTION' ? infuseAdd : null;
      if (into) into[bonus.stat] = (into[bonus.stat] ?? 0) + bonus.value;
    }
  }

  const rows: StatRow[] = [];
  for (const [stat, type] of Object.entries(data.statTypes)) {
    const own = roundStat(type.display,
      (base[stat] ?? 0) + (perLevel[stat] ?? 0) * (level - 1));
    const gear = roundStat(type.display,
      (add[stat] ?? 0) + own * (mul[stat] ?? 0));
    const bond = love[stat] ?? 0;
    // Scales off the base block like equipment, added after affection.
    const infused = roundStat(type.display,
      (infuseAdd[stat] ?? 0) + own * (infuseMul[stat] ?? 0));
    if (!own && !gear && !bond && !infused) continue;
    rows.push({
      stat,
      label: gameLabel(lang, type.name, type.en) || labelOf(STAT_LABEL, stat, lang),
      name: lang === 'en' ? type.name : type.en,
      display: type.display,
      base: own,
      equipment: gear,
      love: bond,
      infusion: infused,
      total: decimal(own + gear + bond + infused),
    });
  }
  return rows.sort((a, b) =>
    (data.statTypes[a.stat]?.order ?? 0) - (data.statTypes[b.stat]?.order ?? 0));
}

// `duration_categorize_type` on a buff's define row.
export const BUFF_CATEGORY: Record<number, { label: Localized; scheme: string }> = {
  1: { label: { en: 'Buff', ko: '버프', ja: 'バフ', zh: '增益' }, scheme: 'green' },
  2: { label: { en: 'Debuff', ko: '디버프', ja: 'デバフ', zh: '减益' }, scheme: 'red' },
  3: { label: { en: 'CC', ko: '군중 제어', ja: 'CC', zh: '控制' }, scheme: 'purple' },
};

// `is_can_dispel` on the same define row.
export const DISPEL_LABEL: Record<'yes' | 'no', Localized> = {
  yes: { en: 'Removable', ko: '해제 가능', ja: '解除可能', zh: '可解除' },
  no: { en: 'Unremovable', ko: '해제 불가', ja: '解除不可', zh: '不可解除' },
};

// `skill_categorize_type`, which is what the game groups slots by.
export const SKILL_CATEGORY_LABEL: Record<number, Localized> = {
  1: { en: 'Normal attack', ko: '일반 공격', ja: '通常攻撃', zh: '普通攻击' },
  2: { en: 'Skill', ko: '스킬', ja: 'スキル', zh: '技能' },
  3: { en: 'Burst', ko: '버스트', ja: 'バースト', zh: '爆发' },
  4: { en: 'Passive', ko: '패시브', ja: 'パッシブ', zh: '被动' },
  5: { en: 'Trigger', ko: '트리거', ja: 'トリガー', zh: '触发' },
};

// A grade below the character's own rarity is still listed, which is what makes the passive's tiers visible.
export function skillsAtGrade(
  entry: CharacterEntry, data: CharacterData, grade: number,
): (SkillEntry & { id: number })[] {
  const set = data.skillSets[String(entry.skillSetGroup ?? '')];
  const ids = set?.[String(grade)] ?? [];
  return ids.flatMap((id) => {
    const skill = data.skills[String(id)];
    return skill ? [{ ...skill, id }] : [];
  });
}

// The master data carries grades 1..5 whatever the rarity, but a 3★ character can never be 1★ or 2★.
export function skillGrades(entry: CharacterEntry, data: CharacterData): number[] {
  const set = data.skillSets[String(entry.skillSetGroup ?? '')];
  if (!set) return [];
  const floor = entry.defaultStar ?? 1;
  return Object.keys(set).map(Number).filter((g) => g >= floor).sort((a, b) => a - b);
}

// English for the behaviour graph's enum constants; anything missing falls back to `prettyConst`.

// `ONETIME_EFFECT_TYPE` and `DURATION_EFFECT_TYPE` share one table and do not collide.
export const OP_LABEL: Record<string, Localized> = {
  MARKER: { en: 'Internal state', ko: '내부 상태', ja: '内部状態', zh: '内部状态' },
  EMPTY_EFFECT: { en: 'No effect', ko: '효과 없음', ja: '効果なし', zh: '无效果' },
  ADD_DAMAGE: { en: 'Damage', ko: '피해', ja: 'ダメージ', zh: '伤害' },
  ADD_HEAL: { en: 'Heal', ko: '회복', ja: '回復', zh: '治疗' },
  ADD_FORCE_CRITICAL_DAMAGE: { en: 'Set critical chance', ko: '치명타 확률 지정', ja: '会心率を指定', zh: '设定暴击率' },
  ADD_FORCE_PENETRATION_DAMAGE: { en: 'Set penetration', ko: '관통 지정', ja: '貫通を指定', zh: '设定穿透' },
  REDUCE_BURST_COOLDOWN: { en: 'Burst cooldown down', ko: '버스트 재사용 대기 감소', ja: 'バーストの再使用時間短縮', zh: '爆发冷却缩短' },
  UNSUMMON: { en: 'Unsummon', ko: '소환 해제', ja: '召喚解除', zh: '解除召唤' },
  CLEAR_DURATION_DEFINE_ID: { en: 'Remove a named state', ko: '지정 상태 해제', ja: '指定した状態を解除', zh: '移除指定状态' },
  CLEAR_DURATION_CATEGORIZE_TYPE: { en: 'Cleanse', ko: '상태 정화', ja: '浄化', zh: '净化' },
  CC_KNOCKBACK: { en: 'Knockback', ko: '넉백', ja: 'ノックバック', zh: '击退' },
  CC_HIT_REACTION: { en: 'Hit reaction', ko: '피격 경직', ja: '被弾硬直', zh: '受击硬直' },
  SUMMON_HP: { en: 'Summon HP', ko: '소환수 체력', ja: '召喚体の体力', zh: '召唤物生命值' },
  BUFF_TOTAL_DAMAGE_BARRIER: { en: 'Shield', ko: '보호막', ja: 'シールド', zh: '护盾' },
  BUFF_PHYSICS_ATTACK_UP: { en: 'Attack up', ko: '공격력 증가', ja: '攻撃力増加', zh: '攻击力提升' },
  BUFF_PHYSICS_DEFEND_UP: { en: 'Defence up', ko: '방어력 증가', ja: '防御力増加', zh: '防御力提升' },
  BUFF_PHYSICS_CRITICAL_CHANCE_UP: { en: 'Crit rate up', ko: '치명 증가', ja: '会心増加', zh: '暴击率提升' },
  BUFF_PHYSICS_CRITICAL_POWER_ADD_UP: { en: 'Crit damage up', ko: '치명 피해 증가', ja: '会心ダメージ増加', zh: '暴击伤害提升' },
  BUFF_EVASION_UP: { en: 'Evasion up', ko: '회피 증가', ja: '回避増加', zh: '闪避提升' },
  BUFF_ACCURACY_UP: { en: 'Accuracy up', ko: '명중 증가', ja: '命中増加', zh: '命中提升' },
  BUFF_HEAL_UP: { en: 'Healing up', ko: '치유력 증가', ja: '回復力増加', zh: '治疗量提升' },
  BUFF_MAX_HP_UP: { en: 'Max HP up', ko: '최대 체력 증가', ja: '最大体力増加', zh: '最大生命值提升' },
  BUFF_WEIGHT_UP: { en: 'Weight up', ko: '무게 증가', ja: '重さ増加', zh: '重量提升' },
  BUFF_TOUGHNESS_UP: { en: 'Toughness up', ko: '강인함 증가', ja: '強靭さ増加', zh: '韧性提升' },
  BUFF_PENETRATE_UP: { en: 'Penetration up', ko: '관통력 증가', ja: '防御貫通増加', zh: '穿透提升' },
  BUFF_PENETRATE_DEFENSE_UP: { en: 'Penetration resist up', ko: '관통 저항 증가', ja: '貫通防御増加', zh: '穿透抗性提升' },
  BUFF_CRITICAL_CHANCE_RESIST: { en: 'Crit rate resist up', ko: '치명 저항 증가', ja: '会心耐性増加', zh: '暴击抗性提升' },
  BUFF_CRITICAL_POWER_ADD_RESIST: { en: 'Crit damage resist up', ko: '치명 피해 저항 증가', ja: '会心ダメージ耐性増加', zh: '暴击伤害抗性提升' },
  BUFF_HEAL_RECEIVE: { en: 'Healing received up', ko: '받는 치유량 증가', ja: '被回復量増加', zh: '受治疗量提升' },
  BUFF_ATTACK_SPEED_UP: { en: 'Attack speed up', ko: '공격 속도 증가', ja: '攻撃速度増加', zh: '攻击速度提升' },
  DAMAGE_REDUCE: { en: 'Damage taken down', ko: '받는 피해 감소', ja: '被ダメージ減少', zh: '受到伤害降低' },
  BUFF_SPIRITLINK: { en: 'Spirit link', ko: '영혼 연결', ja: '魂の結束', zh: '灵魂链接' },
  DEBUFF_PHYSICS_ATTACK_DOWN: { en: 'Attack down', ko: '공격력 감소', ja: '攻撃力減少', zh: '攻击力降低' },
  DEBUFF_PHYSICS_DEFEND_DOWN: { en: 'Defence down', ko: '방어력 감소', ja: '防御力減少', zh: '防御力降低' },
  DEBUFF_PHYSICS_CRITICAL_CHANCE_DOWN: { en: 'Crit rate down', ko: '치명 감소', ja: '会心減少', zh: '暴击率降低' },
  DEBUFF_PHYSICS_CRITICAL_POWER_ADD_DOWN: { en: 'Crit damage down', ko: '치명 피해 감소', ja: '会心ダメージ減少', zh: '暴击伤害降低' },
  DEBUFF_EVASION_DOWN: { en: 'Evasion down', ko: '회피 감소', ja: '回避減少', zh: '闪避降低' },
  DEBUFF_ACCURACY_DOWN: { en: 'Accuracy down', ko: '명중 감소', ja: '命中減少', zh: '命中降低' },
  DEBUFF_HEAL_DOWN: { en: 'Healing down', ko: '치유력 감소', ja: '回復力減少', zh: '治疗量降低' },
  DEBUFF_TOUGHNESS_DOWN: { en: 'Toughness down', ko: '강인함 감소', ja: '強靭さ減少', zh: '韧性降低' },
  DEBUFF_PENETRATE_DOWN: { en: 'Penetration down', ko: '관통력 감소', ja: '防御貫通減少', zh: '穿透降低' },
  DEBUFF_PENETRATE_DEFENSE_DOWN: { en: 'Penetration resist down', ko: '관통 저항 감소', ja: '貫通防御減少', zh: '穿透抗性降低' },
  DEBUFF_CRITICAL_CHANCE_RESIST: { en: 'Crit rate resist down', ko: '치명 저항 감소', ja: '会心耐性減少', zh: '暴击抗性降低' },
  DEBUFF_CRITICAL_POWER_ADD_RESIST: { en: 'Crit damage resist down', ko: '치명 피해 저항 감소', ja: '会心ダメージ耐性減少', zh: '暴击伤害抗性降低' },
  DEBUFF_HEAL_RECEIVE: { en: 'Healing received down', ko: '받는 치유량 감소', ja: '被回復量減少', zh: '受治疗量降低' },
  DEBUFF_ATTACK_SPEED_DOWN: { en: 'Attack speed down', ko: '공격 속도 감소', ja: '攻撃速度減少', zh: '攻击速度降低' },
  CC_PROVOKE: { en: 'Provoke', ko: '도발', ja: '挑発', zh: '挑衅' },
  CC_CHARM: { en: 'Charm', ko: '매혹', ja: '魅了', zh: '魅惑' },
  CC_FEAR: { en: 'Fear', ko: '공포', ja: '恐怖', zh: '恐惧' },
  CC_STUN: { en: 'Stun', ko: '기절', ja: 'スタン', zh: '眩晕' },
  CC_SILENCE: { en: 'Silence', ko: '침묵', ja: '沈黙', zh: '沉默' },
  CC_BIND: { en: 'Bind', ko: '속박', ja: '拘束', zh: '束缚' },
  CC_FREEZE: { en: 'Freeze', ko: '빙결', ja: '氷結', zh: '冰冻' },
  CC_GROGGY: { en: 'Groggy', ko: '그로기', ja: 'グロッキー', zh: '虚弱' },
  IMMUNE_PHYSICAL_DAMAGE: { en: 'Damage immunity', ko: '피해 면역', ja: 'ダメージ無効', zh: '伤害免疫' },
  IMMUNE_DURATION_DEFINE_ID: { en: 'Immune to a named state', ko: '지정 상태 면역', ja: '指定した状態を無効', zh: '免疫指定状态' },
  IMMUNE_DURATION_CATEGORIZE_TYPE: { en: 'Immune to a state category', ko: '상태 계열 면역', ja: '状態の系統を無効', zh: '免疫状态类别' },
  IMMUNE_ONETIME_DEFINE_ID: { en: 'Immune to a named instant', ko: '지정 즉시 효과 면역', ja: '指定した即時効果を無効', zh: '免疫指定即时效果' },
  IMMUNE_ONETIME_CATEGORIZE_TYPE: {
    en: 'Immune to an instant category', ko: '즉시 효과 계열 면역', ja: '即時効果の系統を無効',
  zh: '免疫即时效果类别',
  },
  OVERTIME_DAMAGE: { en: 'Damage over time', ko: '지속 피해', ja: '継続ダメージ', zh: '持续伤害' },
  OVERTIME_HEAL: { en: 'Heal over time', ko: '지속 회복', ja: '継続回復', zh: '持续治疗' },
  EXCLUDE_CASTING_TARGET: { en: 'Cannot be targeted by casts', ko: '시전 대상에서 제외', ja: '発動対象にならない', zh: '无法被选为施放目标' },
  EXCLUDE_DETECTING_TARGET: { en: 'Cannot be hit', ko: '판정 대상에서 제외', ja: '判定対象にならない', zh: '无法被命中' },
};

// Falls back to the buff/debuff/CC category the state declares, so an unmapped op still gets a tone.
export const OP_SCHEME: Record<string, string> = {
  ADD_DAMAGE: 'red',
  OVERTIME_DAMAGE: 'red',
  ADD_HEAL: 'green',
  OVERTIME_HEAL: 'green',
  MARKER: 'gray',
  EMPTY_EFFECT: 'gray',
};

// `STAT_MULTIPLE_TYPE` on an op, and `STAT_TYPE` on a passive's stat grant.
export const STAT_LABEL: Record<string, Localized> = {
  ATTACK_RATE: { en: 'ATK', ko: '공격력', ja: '攻撃力', zh: '攻击力' },
  PHYSICAL_ATTACK_RATE: { en: 'ATK', ko: '공격력', ja: '攻撃力', zh: '攻击力' },
  MAGICAL_ATTACK_RATE: { en: 'magic ATK', ko: '마법 공격력', ja: '魔法攻撃力', zh: '魔法攻击力' },
  TOTAL_ATTACK_RATE: { en: 'total ATK', ko: '총 공격력', ja: '総攻撃力', zh: '总攻击力' },
  DEFENSE_RATE: { en: 'DEF', ko: '방어력', ja: '防御力', zh: '防御力' },
  PHYSICAL_DEFENSE_RATE: { en: 'DEF', ko: '방어력', ja: '防御力', zh: '防御力' },
  MAGICAL_DEFENSE_RATE: { en: 'magic DEF', ko: '마법 방어력', ja: '魔法防御力', zh: '魔法防御力' },
  MAX_LIFE_RATE: { en: 'max HP', ko: '최대 체력', ja: '最大体力', zh: '最大生命值' },
  LIFE_RATE: { en: 'current HP', ko: '현재 체력', ja: '現在の体力', zh: '当前生命值' },
  CRITICAL_CHANCE_RATE: { en: 'crit rate', ko: '치명', ja: '会心', zh: '暴击率' },
  PHYSICAL_CRITICAL_CHANCE_RATE: { en: 'crit rate', ko: '치명', ja: '会心', zh: '暴击率' },
  MAGICAL_CRITICAL_CHANCE_RATE: { en: 'magic crit rate', ko: '마법 치명', ja: '魔法会心', zh: '魔法暴击率' },
  CRITICAL_POWER_ADD_RATE: { en: 'crit damage', ko: '치명 피해율', ja: '会心ダメージ', zh: '暴击伤害' },
  PHYSICAL_CRITICAL_POWER_ADD_RATE: { en: 'crit damage', ko: '치명 피해율', ja: '会心ダメージ', zh: '暴击伤害' },
  MAGICAL_CRITICAL_POWER_ADD_RATE: { en: 'magic crit damage', ko: '마법 치명 피해율', ja: '魔法会心ダメージ', zh: '魔法暴击伤害' },
  ACCURACY_RATE: { en: 'accuracy', ko: '명중', ja: '命中', zh: '命中' },
  EVASION_RATE: { en: 'evasion', ko: '회피', ja: '回避', zh: '闪避' },
  HEAL_RATE: { en: 'healing', ko: '치유력', ja: '回復力', zh: '治疗量' },
  TOTAL_HEAL_RATE: { en: 'total healing', ko: '총 치유력', ja: '総回復力', zh: '总治疗量' },
  HEAL_RECEIVE_RATE: { en: 'healing received', ko: '받는 치유량', ja: '被回復量', zh: '受治疗量' },
  DAMAGE: { en: 'damage dealt', ko: '주는 피해', ja: '与ダメージ', zh: '造成伤害' },
  ELEMENT_RATE: { en: 'element', ko: '속성', ja: '属性', zh: '属性' },
  ATTACK_SPEED_RATE: { en: 'attack speed', ko: '공격 속도', ja: '攻撃速度', zh: '攻击速度' },
  ANI_ATTACK_SPEED_RATE: { en: 'animation speed', ko: '동작 속도', ja: '動作速度', zh: '动作速度' },
  COOL_TIME_RATE: { en: 'cooldown', ko: '재사용 대기시간', ja: '再使用時間', zh: '冷却时间' },
  RESIST_RATE: { en: 'resistance', ko: '저항', ja: '耐性', zh: '抗性' },
  PENETRATION_RATE: { en: 'penetration', ko: '관통력', ja: '防御貫通', zh: '穿透' },
  PENETRATION_DEFEND_RATE: { en: 'penetration resist', ko: '관통 저항', ja: '貫通防御', zh: '穿透抗性' },
  CRITICAL_CHANCE_RESIST_RATE: { en: 'crit rate resist', ko: '치명 저항', ja: '会心耐性', zh: '暴击抗性' },
  CRITICAL_POWER_ADD_RESIST_RATE: { en: 'crit damage resist', ko: '치명 피해 저항', ja: '会心ダメージ耐性', zh: '暴击伤害抗性' },
  // STAT_TYPE
  PHYSICS_ATTACK: { en: 'Attack', ko: '공격력', ja: '攻撃力', zh: '攻击力' },
  PHYSICS_DEFENSE: { en: 'Defence', ko: '방어력', ja: '防御力', zh: '防御力' },
  MAX_LIFE: { en: 'Max HP', ko: '최대 체력', ja: '最大体力', zh: '最大生命值' },
  ACCURACY: { en: 'Accuracy', ko: '명중', ja: '命中', zh: '命中' },
  EVASION: { en: 'Evasion', ko: '회피', ja: '回避', zh: '闪避' },
  PHYSICS_CRITICAL_CHANCE: { en: 'Crit rate', ko: '치명', ja: '会心', zh: '暴击率' },
  PHYSICS_CRITICAL_DAMAGE: { en: 'Crit damage', ko: '치명 피해율', ja: '会心ダメージ', zh: '暴击伤害' },
  HEAL: { en: 'Healing', ko: '치유력', ja: '回復力', zh: '治疗量' },
  WEIGHT: { en: 'Weight', ko: '무게', ja: '重さ', zh: '重量' },
  RESIST_NORMAL_DEBUFF: { en: 'Debuff resist', ko: '해로운 효과 저항', ja: '不利効果耐性', zh: '减益抗性' },
  CRITICAL_CHANCE_RESIST: { en: 'Crit rate resist', ko: '치명 저항', ja: '会心耐性', zh: '暴击抗性' },
  CRITICAL_POWER_ADD_RESIST: { en: 'Crit damage resist', ko: '치명 피해 저항률', ja: '会心ダメージ耐性', zh: '暴击伤害抗性' },
  HEAL_RECEIVE: { en: 'Healing received', ko: '받는 치유량', ja: '被回復量', zh: '受治疗量' },
  PENETRATION: { en: 'Penetration', ko: '관통력', ja: '防御貫通', zh: '穿透' },
  PENETRATION_DEFEND: { en: 'Penetration resist', ko: '관통 저항', ja: '貫通防御', zh: '穿透抗性' },
  ATTACK_SPEED_NORMAL: { en: 'Attack speed', ko: '공격 속도', ja: '攻撃速度', zh: '攻击速度' },
  NORMAL_ATTACK_DAMAGE_RATE: { en: 'Basic Attack Damage', ko: '일반 공격 피해', ja: '通常攻撃ダメージ', zh: '普通攻击伤害' },
  SKILL_01_DAMAGE_RATE: { en: 'Skill 1 Damage', ko: '스킬 1 피해', ja: 'スキル1ダメージ', zh: '技能1伤害' },
  SKILL_02_DAMAGE_RATE: { en: 'Skill 2 Damage', ko: '스킬 2 피해', ja: 'スキル2ダメージ', zh: '技能2伤害' },
  SPECIAL_SKILL_DAMAGE_RATE: { en: 'Burst Damage', ko: '버스트 피해', ja: 'バーストダメージ', zh: '爆发伤害' },
};

// `SKILL_TARGET_TYPE` on a cast or work, `CHECK_TARGET_TYPE` on a trigger; the two share every common name.
export const TARGET_LABEL: Record<string, Localized> = {
  SELF: { en: 'self', ko: '자신', ja: '自身', zh: '自身' },
  ENEMY: { en: 'enemies', ko: '적', ja: '敵', zh: '敌人' },
  FRIENDLY: { en: 'allies', ko: '아군', ja: '味方', zh: '友方' },
  FRIENDLY_NOT_SELF: { en: 'other allies', ko: '자신 외 아군', ja: '自身以外の味方', zh: '其他友方' },
  ALL_UNIT: { en: 'everyone', ko: '모든 유닛', ja: '全ユニット', zh: '所有单位' },
  CAST_TARGET: { en: 'the cast target', ko: '시전 대상', ja: '発動対象', zh: '施放目标' },
  HOLDER: { en: 'the holder', ko: '보유자', ja: '所持者', zh: '持有者' },
  TRIGGER_TARGET: { en: 'the trigger target', ko: '발동 대상', ja: '発動の対象', zh: '触发目标' },
  TRIGGER_INSTIGATOR: { en: 'the instigator', ko: '발동시킨 대상', ja: '発動させた対象', zh: '触发者' },
  SUMMON_MINE: { en: 'own summons', ko: '자신의 소환수', ja: '自身の召喚体', zh: '自身召唤物' },
  SUMMON_ENEMY: { en: 'enemy summons', ko: '적 소환수', ja: '敵の召喚体', zh: '敌方召唤物' },
  SUMMON_FRIENDLY: { en: 'allied summons', ko: '아군 소환수', ja: '味方の召喚体', zh: '友方召唤物' },
  SUMMON_ALL: { en: 'all summons', ko: '모든 소환수', ja: 'すべての召喚体', zh: '所有召唤物' },
};

// `STAT_MULTIPLE_TARGET_TYPE` / `APPLY_TARGET_TYPE`: whose stat, and who it lands on.
export const SIDE_LABEL: Record<string, Localized> = {
  CASTER: { en: 'caster', ko: '시전자', ja: '発動者', zh: '施放者' },
  HOLDER: { en: 'target', ko: '대상', ja: '対象', zh: '目标' },
};

// `SKILL_TARGET_SORT_TYPE` — how a limited pick chooses between candidates.
export const SORT_LABEL: Record<string, Localized> = {
  DISTANCE_LOWEST: { en: 'nearest', ko: '가장 가까운', ja: '最も近い', zh: '最近的' },
  DISTANCE_HIGHEST: { en: 'furthest', ko: '가장 먼', ja: '最も遠い', zh: '最远的' },
  HP_RATE_LOWEST: { en: 'lowest HP', ko: '체력이 가장 낮은', ja: '体力が最も低い', zh: '生命值最低的' },
  HP_RATE_HIGHEST: { en: 'highest HP', ko: '체력이 가장 높은', ja: '体力が最も高い', zh: '生命值最高的' },
  PHY_ATK_LOWEST: { en: 'lowest ATK', ko: '공격력이 가장 낮은', ja: '攻撃力が最も低い', zh: '攻击力最低的' },
  PHY_ATK_HIGHEST: { en: 'highest ATK', ko: '공격력이 가장 높은', ja: '攻撃力が最も高い', zh: '攻击力最高的' },
  MAG_ATK_LOWEST: { en: 'lowest magic ATK', ko: '마법 공격력이 가장 낮은', ja: '魔法攻撃力が最も低い', zh: '魔法攻击力最低的' },
  MAG_ATK_HIGHEST: { en: 'highest magic ATK', ko: '마법 공격력이 가장 높은', ja: '魔法攻撃力が最も高い', zh: '魔法攻击力最高的' },
  PHY_DEF_LOWEST: { en: 'lowest DEF', ko: '방어력이 가장 낮은', ja: '防御力が最も低い', zh: '防御力最低的' },
  PHY_DEF_HIGHEST: { en: 'highest DEF', ko: '방어력이 가장 높은', ja: '防御力が最も高い', zh: '防御力最高的' },
  MAG_DEF_LOWEST: { en: 'lowest magic DEF', ko: '마법 방어력이 가장 낮은', ja: '魔法防御力が最も低い', zh: '魔法防御力最低的' },
  MAG_DEF_HIGHEST: { en: 'highest magic DEF', ko: '마법 방어력이 가장 높은', ja: '魔法防御力が最も高い', zh: '魔法防御力最高的' },
  RANDOM: { en: 'at random', ko: '무작위', ja: 'ランダム', zh: '随机' },
  CRI_HIGHEST: { en: 'highest crit rate', ko: '치명이 가장 높은', ja: '会心が最も高い', zh: '暴击率最高的' },
};

// `SKILL_RANGE_TYPE` on a hitbox, `SKILL_CAST_TARGET_SELECT_RANGE` on the cast.
const COMPARE: Record<string, string> = {
  COMPARISON_GREATER_THAN: '>', COMPARISON_LESS_THAN: '<', COMPARISON_EQUAL_TO: '=',
  COMPARISON_GREATER_OR_EQUAL: '≥', COMPARISON_LESS_OR_EQUAL: '≤',
};

// Every shipped variant tests a duration define's stack count on the caster.
export function variantCondition(
  variant: SkillVariant, lang: Lang = 'en', stateName?: ((id: string) => string) & { cap?: (define: string) => number | undefined },
): string {
  const w = variant.when;
  const state = (w.name ? gameLabel(lang, w.name, w.nameEn) : null)
    ?? (stateName && w.define ? stateName(w.define) : null)
    ?? tr(lang, 'internal state', '내부 상태', '内部状態', '内部状态');
  // one stack against 1 is simply holding it or not
  const one = Number(w.value) === 1;
  if (one && w.op === 'COMPARISON_LESS_THAN') return tr(lang, `while it lacks ${state}`, `${state} 미보유 시`, `${state}を持っていないとき`, `未拥有${state}时`);
  if (one && (w.op === 'COMPARISON_GREATER_OR_EQUAL' || (w.op === 'COMPARISON_EQUAL_TO' && stateName?.cap?.(w.define ?? '') === 1))) {
    return tr(lang, `while it has ${state}`, `${state} 보유 시`, `${state}を持っているとき`, `拥有${state}时`);
  }
  const test = `${COMPARE[w.op ?? ''] ?? '='} ${w.value}`;
  return tr(lang, `while ${state} ${test}`, `${state} ${test}일 때`, `${state} ${test}のとき`, `${state} ${test}时`);
}

export const ATTACH_LABEL: Record<string, Localized> = {
  ATTACH_TARGET: { en: 'follows target', ko: '대상 추적', ja: '対象を追跡', zh: '追踪目标' },
  ATTACH_DISPATCHER: { en: 'follows projectile', ko: '투사체 추적', ja: '投射体を追跡', zh: '追踪弹道' },
};

// A cast range of 99 is the whole field on that side.
function castReach(cast: NonNullable<SkillHit['cast']>, lang: Lang): string | null {
  if (cast.rangeValue >= 99) return tr(lang, 'at any range', '거리 무관', '距離を問わず', '不限距离');
  if (cast.rangeValue <= 0) return null;
  return tr(lang, `within range ${cast.rangeValue}`, `사거리 ${cast.rangeValue} 이내`, `射程${cast.rangeValue}以内`, `射程${cast.rangeValue}以内`);
}

export const SHAPE_LABEL: Record<string, Localized> = {
  X_AXIS: { en: 'Line', ko: '직선', ja: '直線', zh: '直线' },
  CIRCLE: { en: 'Circle', ko: '원형', ja: '円形', zh: '圆形' },
  GLOBAL: { en: 'Whole field', ko: '전체 필드', ja: 'フィールド全体', zh: '整个战场' },
  FRONT: { en: 'front', ko: '전방', ja: '前方', zh: '前方' },
  CENTER: { en: 'centre', ko: '중앙', ja: '中央', zh: '中央' },
  ALL: { en: 'anywhere', ko: '전 범위', ja: '全範囲', zh: '任意位置' },
};

// `SKILL_EVENT_TYPE` minus `SPAWN_DISPATCHER`: the non-hitbox things a cast does.
export const MOVE_LABEL: Record<string, Localized> = {
  SPAWN_SUMMON: { en: 'summons', ko: '소환', ja: '召喚', zh: '召唤' },
  SPAWN_SUMMON_REPLACE: { en: 'replaces its summon', ko: '소환수 교체', ja: '召喚体を入れ替え', zh: '替换召唤物' },
  MOVE_TO_TARGET: { en: 'dashes to the target', ko: '대상에게 돌진', ja: '対象に突進', zh: '冲向目标' },
  MOVE_TO_DIRECTION: { en: 'moves in a direction', ko: '지정 방향으로 이동', ja: '指定方向に移動', zh: '向指定方向移动' },
  MOVE_TO_SAVE_POSITION: { en: 'returns to its position', ko: '원위치로 복귀', ja: '元の位置に戻る', zh: '返回原位' },
  LOOK_TARGET: { en: 'turns to the target', ko: '대상을 바라봄', ja: '対象の方を向く', zh: '转向目标' },
};

// `PASSIVE_TRIGGER_TYPE` — the battle event that fires a passive.
export const TRIGGER_LABEL: Record<string, Localized> = {
  TRIGGER_TYPE_BATTLE_START: { en: 'Battle start', ko: '전투 시작 시', ja: '戦闘開始時', zh: '战斗开始时' },
  TRIGGER_TYPE_WAVE_START: { en: 'Wave start', ko: '웨이브 시작 시', ja: 'WAVE開始時', zh: '波次开始时' },
  TRIGGER_TYPE_ACTOR_DEAD: { en: 'On death', ko: '사망 시', ja: '死亡時', zh: '死亡时' },
  TRIGGER_TYPE_KILL: { en: 'On kill', ko: '적 처치 시', ja: '撃破時', zh: '击杀时' },
  TRIGGER_TYPE_HIT: { en: 'When hit', ko: '피격 시', ja: '被弾時', zh: '受击时' },
  TRIGGER_TYPE_HIT_CRI: { en: 'When crit', ko: '치명타 피격 시', ja: '会心被弾時', zh: '被暴击时' },
  TRIGGER_TYPE_ATTACK: { en: 'On attack', ko: '공격 시', ja: '攻撃時', zh: '攻击时' },
  TRIGGER_TYPE_ATTACK_CRI: { en: 'On critical hit', ko: '치명타 공격 시', ja: '会心攻撃時', zh: '暴击时' },
  TRIGGER_TYPE_SHIELD_BREAK: { en: 'When its shield is broken', ko: '보호막이 파괴될 때', ja: 'シールドが破壊されたとき', zh: '护盾被击破时' },
  TRIGGER_TYPE_HEAL: { en: 'On heal', ko: '치유 시', ja: '回復時', zh: '治疗时' },
  TRIGGER_TYPE_USE_SKILL: { en: 'On skill use', ko: '스킬 사용 시', ja: 'スキル使用時', zh: '使用技能时' },
  TRIGGER_TYPE_DURATION_CATEGORIZE_APPLY: {
    en: 'When a state category is applied', ko: '상태 계열 적용 시', ja: '状態の系統が付与されたとき',
  zh: '被施加某类状态时',
  },
  TRIGGER_TYPE_DURATION_CATEGORIZE_DISPEL: {
    en: 'When a state category is dispelled', ko: '상태 계열 해제 시', ja: '状態の系統が解除されたとき',
  zh: '某类状态被解除时',
  },
  TRIGGER_TYPE_DURATION_CATEGORIZE_EXPIRED: {
    en: 'When a state category expires', ko: '상태 계열 만료 시', ja: '状態の系統が終了したとき',
  zh: '某类状态结束时',
  },
  TRIGGER_TYPE_DURATION_DEFINE_APPLY: { en: 'When a state is applied', ko: '상태 적용 시', ja: '状態が付与されたとき', zh: '被施加状态时' },
  TRIGGER_TYPE_DURATION_DEFINE_DISPEL: { en: 'When a state is dispelled', ko: '상태 해제 시', ja: '状態が解除されたとき', zh: '状态被解除时' },
  TRIGGER_TYPE_DURATION_DEFINE_EXPIRED: { en: 'When a state expires', ko: '상태 만료 시', ja: '状態が終了したとき', zh: '状态结束时' },
  TRIGGER_TYPE_ONETIME_CATEGORY_APPLY: {
    en: 'When an instant category lands', ko: '즉시 효과 계열 적중 시', ja: '即時効果の系統が命中したとき',
  zh: '某类即时效果命中时',
  },
  TRIGGER_TYPE_ONETIME_DEFINE_APPLY: { en: 'When an instant lands', ko: '즉시 효과 적중 시', ja: '即時効果が命中したとき', zh: '即时效果命中时' },
  TRIGGER_TYPE_SUMMON: { en: 'On summon', ko: '소환 시', ja: '召喚時', zh: '召唤时' },
  TRIGGER_TYPE_SUMMON_DEAD: { en: 'When a summon dies', ko: '소환수 사망 시', ja: '召喚体の死亡時', zh: '召唤物死亡时' },
  TRIGGER_TYPE_SUMMON_AFTER: { en: 'After summoning', ko: '소환 직후', ja: '召喚直後', zh: '召唤后' },
  TRIGGER_TYPE_UNSUMMON: { en: 'On unsummon', ko: '소환 해제 시', ja: '召喚解除時', zh: '解除召唤时' },
  TRIGGER_TYPE_REPEAT_COOLTIME: { en: 'On a timer', ko: '일정 시간마다', ja: '一定時間ごと', zh: '每隔一段时间' },
};

// `PASSIVE_SETUP_CONDITION` — the party-composition gate on a stat grant.
export const SETUP_CONDITION_LABEL: Record<string, Localized> = {
  CHARACTER_ID_INCLUDED_PARTY: {
    en: 'with a named partner in the party', ko: '파티에 지정 캐릭터가 있을 때', ja: 'パーティに指定のパートナーがいるとき',
  zh: '队伍中有指定伙伴时',
  },
  CHARACTER_ID_EXCLUDED_PARTY: {
    en: 'without a named partner in the party', ko: '파티에 지정 캐릭터가 없을 때', ja: 'パーティに指定のパートナーがいないとき',
  zh: '队伍中没有指定伙伴时',
  },
  ATTRIBUTE_COUNT_MORE_PARTY: {
    en: 'with enough of one element in the party', ko: '파티의 같은 속성이 일정 수 이상일 때', ja: 'パーティに同じ属性が一定数以上いるとき',
  zh: '队伍中同一属性达到一定数量时',
  },
  ATTRIBUTE_COUNT_LESS_PARTY: {
    en: 'with few enough of one element in the party', ko: '파티의 같은 속성이 일정 수 이하일 때', ja: 'パーティに同じ属性が一定数以下のとき',
  zh: '队伍中同一属性不超过一定数量时',
  },
  DIVISION_COUNT_MORE_PARTY: {
    en: 'with enough of one division in the party', ko: '파티의 같은 진영이 일정 수 이상일 때', ja: 'パーティに同じディビジョンが一定数以上いるとき',
  zh: '队伍中同一所属达到一定数量时',
  },
  DIVISION_COUNT_LESS_PARTY: {
    en: 'with few enough of one division in the party', ko: '파티의 같은 진영이 일정 수 이하일 때', ja: 'パーティに同じディビジョンが一定数以下のとき',
  zh: '队伍中同一所属不超过一定数量时',
  },
  ROLE_COUNT_MORE_PARTY: {
    en: 'with enough of one role in the party', ko: '파티의 같은 역할이 일정 수 이상일 때', ja: 'パーティに同じ役割が一定数以上いるとき',
  zh: '队伍中同一职能达到一定数量时',
  },
  ROLE_COUNT_LESS_PARTY: {
    en: 'with few enough of one role in the party', ko: '파티의 같은 역할이 일정 수 이하일 때', ja: 'パーティに同じ役割が一定数以下のとき',
  zh: '队伍中同一职能不超过一定数量时',
  },
  FACTION_COUNT_MORE_PARTY: {
    en: 'with enough of one faction in the party', ko: '파티의 같은 소속이 일정 수 이상일 때', ja: 'パーティに同じファクションが一定数以上いるとき',
  zh: '队伍中同一阵营达到一定数量时',
  },
  FACTION_COUNT_LESS_PARTY: {
    en: 'with few enough of one faction in the party', ko: '파티의 같은 소속이 일정 수 이하일 때', ja: 'パーティに同じファクションが一定数以下のとき',
  zh: '队伍中同一阵营不超过一定数量时',
  },
};

// `PATTERN_PLAY_CONDITION`; HP values are 0–1 fractions of max HP.
export function patternConditionText(
  condition: number, values: string[], lang: Lang = 'en', stateName?: (id: string) => string,
): string {
  const v = values[0] ?? '';
  const pct = `${Math.round(Number(v) * 100)}%`;
  const L = (en: string, ko: string, ja: string, zh: string) => tr(lang, en, ko, ja, zh);
  const state = stateName ? stateName(v) : v;
  const n = values[1] ?? '';
  switch (condition) {
    case 0: return '';
    case 1: return L('on a boss phase shift', '보스 페이즈 전환 시', 'ボスのフェーズ移行時', '首领阶段转换时');
    case 10: return L(`HP ${pct} or more`, `HP ${pct} 이상`, `HP ${pct}以上`, `生命值${pct}以上`);
    case 11: return L(`HP ${pct} or less`, `HP ${pct} 이하`, `HP ${pct}以下`, `生命值${pct}以下`);
    case 12: return L(`HP above ${pct}`, `HP ${pct} 초과`, `HP ${pct}超`, `生命值高于${pct}`);
    case 13: return L(`HP below ${pct}`, `HP ${pct} 미만`, `HP ${pct}未満`, `生命值低于${pct}`);
    case 20: return L(`${state} at ${n}+ stacks`, `${state} ${n}중첩 이상`, `${state} ${n}スタック以上`, `${state} ${n}层以上`);
    case 21: return L(`${state} at ${n} stacks or fewer`, `${state} ${n}중첩 이하`, `${state} ${n}スタック以下`, `${state} ${n}层以下`);
    case 22: return L(`while holding ${state}`, `${state} 보유 시`, `${state}を持っているとき`, `拥有${state}时`);
    case 23: return L(`while lacking ${state}`, `${state} 없을 때`, `${state}がないとき`, `没有${state}时`);
    default: return `${condition} ${values.join(', ')}`;
  }
}

// Rows are tried in `order` and the first match wins, so a row an earlier one always covers never runs.
export function shadowedPatterns(rows: { order: number; condition: number; conditionValue: string[] }[]): Set<number> {
  const out = new Set<number>();
  const sorted = [...rows].sort((a, b) => a.order - b.order);
  const below = (c: number) => c === 13 || c === 11;
  sorted.forEach((row, i) => {
    const later = Number(row.conditionValue[0]);
    for (const prev of sorted.slice(0, i)) {
      const earlier = Number(prev.conditionValue[0]);
      if (prev.condition === 0
        || (below(prev.condition) && below(row.condition)
          && (earlier > later || (earlier === later && (prev.condition === 11 || row.condition === 13))))) {
        out.add(row.order);
        return;
      }
    }
  });
  return out;
}

// `SCREAMING_SNAKE` -> `Screaming snake`, so a constant the tables miss never renders blank.
export function prettyConst(name: string): string {
  const words = name.toLowerCase().replace(/_/g, ' ').trim();
  return words ? words[0].toUpperCase() + words.slice(1) : '';
}

export function labelOf(
  table: Record<string, Localized>, name: string | null, lang: Lang = 'en',
): string {
  if (!name) return '';
  const entry = table[name];
  return entry ? entry[lang] : prettyConst(name);
}

export function secondsText(value: number, lang: Lang = 'en'): string {
  return tr(lang, `${value}s`, `${value}초`, `${value}秒`, `${value}秒`);
}

export function everySecondsText(value: number, lang: Lang = 'en'): string {
  return tr(lang, `every ${value}s`, `${value}초마다`, `${value}秒ごと`, `每${value}秒`);
}

// `ticks` is detections per spawn, `count` how many times the skill spawns it.
export function hitSummary(hit: SkillHit, lang: Lang = 'en'): string {
  const parts: string[] = [];
  const lands = hit.count * Math.max(1, hit.ticks);
  if (lands > 1) parts.push(tr(lang, `${lands} hits`, `${lands}회 타격`, `${lands}ヒット`, `${lands}段命中`));
  if (hit.shape === 'GLOBAL') parts.push(labelOf(SHAPE_LABEL, 'GLOBAL', lang).toLowerCase());
  else if (hit.shape) {
    const shape = labelOf(SHAPE_LABEL, hit.shape, lang);
    // an X_AXIS value is the box's full width, centred on its anchor
    if (hit.shape === 'X_AXIS') parts.push(tr(lang, `${hit.range} wide`, `${shape} 폭 ${hit.range}`, `${shape} 幅${hit.range}`, `${shape} 宽${hit.range}`));
    else parts.push(`${lang === 'en' ? shape.toLowerCase() : shape} ${hit.range}`);
  }
  if (hit.offset && hit.offsetValue) {
    parts.push(tr(lang,
      `${hit.offsetValue} ${hit.offset === 'FORWARD' ? 'forward' : 'back'}`,
      `${hit.offset === 'FORWARD' ? '앞으로' : '뒤로'} ${hit.offsetValue}`,
      `${hit.offset === 'FORWARD' ? '前方へ' : '後方へ'}${hit.offsetValue}`, `${hit.offset === 'FORWARD' ? '向前' : '向后'}${hit.offsetValue}`));
  }
  if (hit.offsetZ) parts.push(tr(lang, `depth ${hit.offsetZ}`, `깊이 ${hit.offsetZ}`, `奥行き${hit.offsetZ}`, `纵深${hit.offsetZ}`));
  if (hit.fieldCenter) parts.push(tr(lang, 'field centre', '필드 중앙', 'フィールド中央', '战场中央'));
  if (hit.lifetime) parts.push(tr(lang, `lasts ${hit.lifetime}s`, `${hit.lifetime}초 유지`, `${hit.lifetime}秒持続`, `持续${hit.lifetime}秒`));
  if (hit.attach) parts.push(labelOf(ATTACH_LABEL, hit.attach, lang));
  // ticks 0 repeats until the hitbox's lifetime runs out
  if ((hit.ticks > 1 || hit.ticks === 0) && hit.cycle) parts.push(everySecondsText(hit.cycle, lang));
  return parts.join(' · ');
}

// Singular of `TARGET_LABEL`.
const TARGET_ONE: Record<string, string> = {
  ENEMY: 'enemy',
  FRIENDLY: 'ally',
  FRIENDLY_NOT_SELF: 'other ally',
  ALL_UNIT: 'unit',
  SUMMON_MINE: 'own summon',
  SUMMON_ENEMY: 'enemy summon',
  SUMMON_FRIENDLY: 'allied summon',
  SUMMON_ALL: 'summon',
};

const ORDINAL = ['', '1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th', '9th'];

// What the hitbox centres on; who is affected is on the operation.
export function moveSummary(move: SkillMoveTarget, lang: Lang = 'en'): string {
  const target = move.cast && move.cast.team !== 'SELF' ? castSummary(move.cast, lang) : '';
  const n = Math.abs(move.offset ?? 0);
  let text: string;
  if (move.type === 'MOVE_TO_TARGET' && target) {
    text = tr(lang, `dashes to ${target}`, `${target}에게 이동`, `${target}へ移動`, `移动至${target}`);
    if (move.offset) {
      text += move.offset > 0
        ? tr(lang, `, ends ${n} behind it`, ` · 대상 뒤 ${n}`, ` · 対象の後ろ${n}`, ` · 目标后方${n}`)
        : tr(lang, `, stops ${n} short`, ` · 대상 앞 ${n}`, ` · 対象の手前${n}`, ` · 目标前方${n}`);
    }
    return text;
  }
  text = labelOf(MOVE_LABEL, move.type, lang);
  if (move.type === 'MOVE_TO_DIRECTION' && move.offset) {
    text = tr(lang,
      `moves ${n} ${move.offset > 0 ? 'forward' : 'back'}`,
      `${move.offset > 0 ? '앞으로' : '뒤로'} ${n} 이동`,
      `${move.offset > 0 ? '前方へ' : '後方へ'}${n}移動`, `${move.offset > 0 ? '向前' : '向后'}移动${n}`);
  }
  if (move.type === 'LOOK_TARGET' && target) return tr(lang, `turns to face ${target}`, `${target}을(를) 바라봄`, `${target}の方を向く`, `转向${target}`);
  return target ? `${text}${tr(lang, ` · on ${target}`, ` · 대상: ${target}`, ` · 対象: ${target}`, ` · 目标: ${target}`)}` : text;
}

export function castSummary(
  cast: NonNullable<SkillHit['cast']>, lang: Lang = 'en',
): string {
  if (!cast.team) return '';
  if (lang === 'ko') return castSummaryKo(cast);
  if (lang === 'ja') return castSummaryJa(cast);
  if (lang === 'zh') return castSummaryZh(cast);
  if (cast.team === 'SELF') return 'self';
  const one = TARGET_ONE[cast.team] ?? labelOf(TARGET_LABEL, cast.team);
  const many = labelOf(TARGET_LABEL, cast.team);
  const reach = castReach(cast, 'en');
  const where = cast.range && cast.range !== 'ALL'
    ? ` in ${cast.range === 'CENTER' ? 'the centre' : labelOf(SHAPE_LABEL, cast.range)}`
      + (reach ? ` ${reach}` : '')
    : '';

  if (cast.pick === 'ALL') return `every ${one}${where}`;
  if (cast.sort === 'RANDOM') {
    return cast.count > 1 ? `${cast.count} random ${many}${where}` : `a random ${one}${where}`;
  }
  const how = cast.sort ? ` ${labelOf(SORT_LABEL, cast.sort)}` : '';
  // `count` is a 0-based index into the sorted list, clamped to its last entry
  if (cast.pick === 'NTH_TARGET_SELECT') {
    if (!cast.count) return `the${how} ${one}${where}`;
    return `the ${ORDINAL[cast.count + 1] ?? `${cast.count + 1}th`}${how} ${one}${where}`;
  }
  return cast.count > 1
    ? `the ${cast.count}${how} ${many}${where}`
    : `the${how} ${one}${where}`;
}

// The Korean reads modifier-first, so it is built rather than translated phrase by phrase.
function castSummaryKo(cast: NonNullable<SkillHit['cast']>): string {
  if (cast.team === 'SELF') return '자신';
  const who = labelOf(TARGET_LABEL, cast.team, 'ko');
  const reach = castReach(cast, 'ko');
  const where = cast.range && cast.range !== 'ALL'
    ? `${labelOf(SHAPE_LABEL, cast.range, 'ko')}${reach ? `(${reach})` : ''}의 `
    : '';
  if (cast.pick === 'ALL') return `${where}모든 ${who}`;
  const how = cast.sort ? `${labelOf(SORT_LABEL, cast.sort, 'ko')} ` : '';
  if (cast.pick === 'NTH_TARGET_SELECT') return cast.count ? `${where}${how}${who} 중 ${cast.count + 1}번째` : `${where}${how}${who}`;
  return cast.count > 1 ? `${where}${how}${who} ${cast.count}명` : `${where}${how}${who}`;
}

function castSummaryJa(cast: NonNullable<SkillHit['cast']>): string {
  if (cast.team === 'SELF') return '自身';
  const who = labelOf(TARGET_LABEL, cast.team, 'ja');
  const reach = castReach(cast, 'ja');
  const where = cast.range && cast.range !== 'ALL'
    ? `${labelOf(SHAPE_LABEL, cast.range, 'ja')}${reach ? `（${reach}）` : ''}の`
    : '';
  if (cast.pick === 'ALL') return `${where}すべての${who}`;
  const how = cast.sort ? labelOf(SORT_LABEL, cast.sort, 'ja') : '';
  if (cast.pick === 'NTH_TARGET_SELECT') return cast.count ? `${where}${how}${who}のうち${cast.count + 1}番目` : `${where}${how}${who}`;
  return cast.count > 1 ? `${where}${how}${who}${cast.count}体` : `${where}${how}${who}`;
}

function castSummaryZh(cast: NonNullable<SkillHit['cast']>): string {
  if (cast.team === 'SELF') return '自身';
  const who = labelOf(TARGET_LABEL, cast.team, 'zh');
  const reach = castReach(cast, 'zh');
  const where = cast.range && cast.range !== 'ALL'
    ? `${labelOf(SHAPE_LABEL, cast.range, 'zh')}${reach ? `（${reach}）` : ''}内的`
    : '';
  if (cast.pick === 'ALL') return `${where}所有${who}`;
  const how = cast.sort ? labelOf(SORT_LABEL, cast.sort, 'zh') : '';
  if (cast.pick === 'NTH_TARGET_SELECT') return cast.count ? `${where}${how}${who}中的第${cast.count + 1}个` : `${where}${how}${who}`;
  return cast.count > 1 ? `${where}${how}${cast.count}名${who}` : `${where}${how}${who}`;
}

// `DURATION_CATEGORIZE_TYPE` and `ONETIME_CATEGORIZE_TYPE`, as a clear or immunity names them.
export const CATEGORY_LABEL: Record<string, Localized> = {
  CATEGORIZE_BUFF: { en: 'buffs', ko: '버프', ja: 'バフ', zh: '增益' },
  CATEGORIZE_DEBUFF: { en: 'debuffs', ko: '디버프', ja: 'デバフ', zh: '减益' },
  CATEGORIZE_CC: { en: 'crowd control', ko: '군중 제어', ja: 'CC', zh: '控制' },
  DAMAGE: { en: 'damage', ko: '피해', ja: 'ダメージ', zh: '伤害' },
  HEAL: { en: 'healing', ko: '치유', ja: '回復', zh: '治疗' },
  MOVE_CONTROL: { en: 'displacement', ko: '이동 효과', ja: '移動効果', zh: '位移效果' },
  DISPELL: { en: 'dispels', ko: '해제 효과', ja: '解除効果', zh: '解除效果' },
};

// The extra step lands every `period` levels, as the game's own descriptions grow it.
export function growValue(
  m: SkillMagnitude, level: number, period: number, slot = 0,
): number {
  const steps = Math.max(0, level - 1);
  const at = (xs: number[]) => xs[slot] ?? 0;
  // Unrounded: rounding here and again at format time disagrees with the game's printed number.
  return at(m.base) + at(m.up) * steps
    + (period ? at(m.extra) * Math.floor(steps / period) : 0);
}

// An unscaled stat op carries the stat itself; percent or flat follows that stat's `display` in the stat table.
export const RAW_STAT_PCT: Record<string, boolean> = {
  BUFF_EVASION_UP: false, DAMAGE_REDUCE: true, DEBUFF_HEAL_RECEIVE: true, BUFF_TOUGHNESS_UP: true,
};

// The magnitude the operation carries, not a damage or heal; a coefficient with no stat returns nothing.
export function opAmounts(op: SkillOp, level: number, period: number): string[] {
  const raw = op.op ? RAW_STAT_PCT[op.op] : undefined;
  if (!op.value || (!op.scale && raw === undefined)) return [];
  const pct = op.scale ? op.scale.endsWith('_RATE') : raw;
  return op.value.base
    .map((_v, slot) => growValue(op.value as SkillMagnitude, level, period, slot))
    .filter((v) => v !== 0)
    .map((v) => (pct ? `${sixSigFigs(v * 100)}%` : `${v}`));
}

// The generator renders description numbers with `%g`, so a coefficient must round the same way.
function sixSigFigs(v: number): number {
  return Number(v.toPrecision(6));
}

function runs(values: number[]): string {
  const out: string[] = [];
  for (let i = 0; i < values.length;) {
    let j = i;
    while (j < values.length && values[j] === values[i]) j += 1;
    out.push(j - i > 1 ? `${values[i]}% ×${j - i}` : `${values[i]}%`);
    i = j;
  }
  return out.join(', ');
}

// How the value spreads over a hitbox's landings and ticks; null for a single full-value landing.
export function weightText(op: SkillOp, landings: number, lang: Lang = 'en'): string | null {
  const parts: string[] = [];
  if (Array.isArray(op.weight)) {
    parts.push(tr(lang, `per hit ${runs(op.weight)}`, `타격별 ${runs(op.weight)}`, `ヒットごと ${runs(op.weight)}`, `每段 ${runs(op.weight)}`));
  } else if (op.weight != null) {
    parts.push(tr(lang, `${op.weight}% per hit`, `타격마다 ${op.weight}%`, `ヒットごとに${op.weight}%`, `每段${op.weight}%`));
  } else if (landings > 1) {
    parts.push(tr(lang, 'each hit', '타격마다', 'ヒットごと', '每段'));
  }
  if (op.tickWeights?.length) {
    parts.push(tr(lang, `per tick ${runs(op.tickWeights)}`, `틱별 ${runs(op.tickWeights)}`, `ティックごと ${runs(op.tickWeights)}`, `每跳 ${runs(op.tickWeights)}`));
  }
  return parts.length ? parts.join(' · ') : null;
}

export function chanceText(op: SkillOp, lang: Lang = 'en'): string | null {
  if (op.chance == null) return null;
  const pct = sixSigFigs(op.chance * 100);
  return tr(lang, `${pct}% chance`, `${pct}% 확률`, `${pct}%の確率`, `${pct}%概率`);
}

export function opSeconds(
  op: SkillOp, level: number, period: number, lang: Lang = 'en',
): string {
  if (!op.seconds) return '';
  const s = growValue(op.seconds, level, period);
  // 99999 is the table's "for the whole battle"
  if (!s || s >= 9999) return '';
  return secondsText(s, lang);
}

// A `*_RATE` is a coefficient on the stat, so it reads as a percentage.
export function statAmount(stat: SkillStat): string {
  if (stat.scale && !stat.scale.endsWith('_RATE')) return `×${stat.multiple}`;
  const pct = sixSigFigs(stat.multiple * 100);
  return `${pct > 0 ? '+' : ''}${pct}%`;
}

export function scaleSummary(op: SkillOp | SkillStat, lang: Lang = 'en'): string {
  if (!op.scale) return '';
  const stat = labelOf(STAT_LABEL, op.scale, lang);
  const side = 'scaleOf' in op && op.scaleOf
    ? labelOf(SIDE_LABEL, op.scaleOf, lang) : '';
  if (!side) return stat;
  return tr(lang, `${stat} of the ${side}`, `${side}의 ${stat}`, `${side}の${stat}`, `${side}的${stat}`);
}

// A marker has no name the game shows, so it is named rather than printed as a table id.
export const INTERNAL_STATE: Localized = { en: 'an internal state', ko: '내부 상태', ja: '内部状態', zh: '内部状态' };

export function detailSummary(detail: SkillDetail, lang: Lang = 'en', stateName?: (id: string) => string): string[] {
  if (detail.kind.endsWith('Category')) {
    return detail.values.map((v) => labelOf(CATEGORY_LABEL, v.name ?? v.id, lang));
  }
  if (stateName) return detail.values.map((v) => (v.name ? gameLabel(lang, v.name, v.nameEn) : stateName(v.id)));
  const named = detail.values.filter((v) => v.name)
    .map((v) => gameLabel(lang, v.name, v.nameEn));
  const internal = detail.values.length - named.length;
  if (!internal) return named;
  const more = tr(lang, `${internal} internal states`, `내부 상태 ${internal}종`, `内部状態${internal}種`, `${internal}种内部状态`);
  return [...named, internal > 1 ? more : INTERNAL_STATE[lang]];
}

// The condition constant decides what its values mean; `SAME_ATTRIBUTE_TYPE` / `SAME_POSITION_TYPE` carry an undecoded value.
export function gateSummary(
  gate: SkillGate, data: CharacterData, lang: Lang = 'en', stateName?: (id: string) => string,
): string {
  const [first, second] = gate.values;
  const id = first?.id ?? '';
  // The kit's own name for the state, else the gate's name in the site language with its colour tags stripped.
  const own = first?.name
    ? colorRuns(gameLabel(lang, first.name, first.nameEn))
      .map((r) => (r.break ? ' ' : r.text)).join('').trim()
    : '';
  const state = (stateName && id ? stateName(id) : '') || own || INTERNAL_STATE[lang];
  const n = second?.id ?? (gate.condition === 'HAS_DURATION_STACK_SAME' || gate.condition === 'HAS_DURATION_STACK_NOT_SAME' ? '0' : '');
  const pct = `${Number((Number(id) * 100).toPrecision(6))}%`;
  const typed = (table: TypeTable) => typeLabel(data.types[table][id] ?? null, lang) || id;
  const named = () => {
    const c = Object.values(data.characters).find((entry) => entry.id === Number(id));
    return c ? characterName(c, lang) : id;
  };
  const category = labelOf(CATEGORY_LABEL, DURATION_CATEGORY_CONST[id] ?? id, lang);

  if (lang === 'ko') {
    switch (gate.condition) {
      case 'HP_GREATER_OR_EQUAL': return `체력 ${pct} 이상일 때`;
      case 'HP_LESS_OR_EQUAL': return `체력 ${pct} 이하일 때`;
      case 'HP_GREATER_THAN': return `체력 ${pct} 초과일 때`;
      case 'HP_LESS_THAN': return `체력 ${pct} 미만일 때`;
      case 'HAS_DURATIONS':
      case 'HAS_ANY_DURATIONS': return `${state} 보유 시`;
      case 'LACKS_DURATIONS':
      case 'LACKS_ANY_DURATIONS': return `${state} 미보유 시`;
      case 'HAS_DURATION_STACK_SAME': return `${state} 정확히 ${n}중첩일 때`;
      case 'HAS_DURATION_STACK_NOT_SAME': return `${state} ${n}중첩이 아닐 때`;
      case 'HAS_DURATION_STACK_MORE': return n === '1' ? `${state} 보유 시` : `${state} ${n}중첩 이상일 때`;
      case 'HITS_EXACTLY': return `대상 ${id}명에게 적중할 때`;
      case 'HITS_AT_LEAST': return `대상 ${id}명 이상에게 적중할 때`;
      case 'HAS_DURATION_TYPE': return `${category} 보유 시`;
      case 'LACKS_DURATION_TYPE': return `${category} 미보유 시`;
      case 'SAME_ATTRIBUTE_TYPE': return '같은 속성일 때';
      case 'NOT_SAME_ATTRIBUTE_TYPE': return '다른 속성일 때';
      case 'SAME_POSITION_TYPE': return '같은 포지션일 때';
      case 'CONDITION_CHECK_CHARACTER_ID': return `${named()}만`;
      case 'CONDITION_CHECK_CHARACTER_FACTION': return `${typed('faction')}만`;
      case 'CONDITION_CHECK_CHARACTER_DIVISION': return `${typed('division')}만`;
      default: return gate.condition ? prettyConst(gate.condition) : '';
    }
  }

  if (lang === 'zh') {
    switch (gate.condition) {
      case 'HP_GREATER_OR_EQUAL': return `生命值${pct}及以上时`;
      case 'HP_LESS_OR_EQUAL': return `生命值${pct}及以下时`;
      case 'HP_GREATER_THAN': return `生命值高于${pct}时`;
      case 'HP_LESS_THAN': return `生命值低于${pct}时`;
      case 'HAS_DURATIONS':
      case 'HAS_ANY_DURATIONS': return `拥有${state}时`;
      case 'LACKS_DURATIONS':
      case 'LACKS_ANY_DURATIONS': return `没有${state}时`;
      case 'HAS_DURATION_STACK_SAME': return `${state}恰好为${n}层时`;
      case 'HAS_DURATION_STACK_NOT_SAME': return `${state}不为${n}层时`;
      case 'HAS_DURATION_STACK_MORE': return n === '1' ? `拥有${state}时` : `${state}达到${n}层及以上时`;
      case 'HITS_EXACTLY': return `命中${id}名目标时`;
      case 'HITS_AT_LEAST': return `命中${id}名及以上目标时`;
      case 'HAS_DURATION_TYPE': return `拥有${category}时`;
      case 'LACKS_DURATION_TYPE': return `没有${category}时`;
      case 'SAME_ATTRIBUTE_TYPE': return '属性相同时';
      case 'NOT_SAME_ATTRIBUTE_TYPE': return '属性不同时';
      case 'SAME_POSITION_TYPE': return '站位相同时';
      case 'CONDITION_CHECK_CHARACTER_ID': return `仅限${named()}`;
      case 'CONDITION_CHECK_CHARACTER_FACTION': return `仅限${typed('faction')}`;
      case 'CONDITION_CHECK_CHARACTER_DIVISION': return `仅限${typed('division')}`;
      default: return gate.condition ? prettyConst(gate.condition) : '';
    }
  }

  if (lang === 'ja') {
    switch (gate.condition) {
      case 'HP_GREATER_OR_EQUAL': return `体力${pct}以上のとき`;
      case 'HP_LESS_OR_EQUAL': return `体力${pct}以下のとき`;
      case 'HP_GREATER_THAN': return `体力${pct}超のとき`;
      case 'HP_LESS_THAN': return `体力${pct}未満のとき`;
      case 'HAS_DURATIONS':
      case 'HAS_ANY_DURATIONS': return `${state}を持っているとき`;
      case 'LACKS_DURATIONS':
      case 'LACKS_ANY_DURATIONS': return `${state}を持っていないとき`;
      case 'HAS_DURATION_STACK_SAME': return `${state}がちょうど${n}スタックのとき`;
      case 'HAS_DURATION_STACK_NOT_SAME': return `${state}が${n}スタックでないとき`;
      case 'HAS_DURATION_STACK_MORE': return n === '1' ? `${state}を持っているとき` : `${state}が${n}スタック以上のとき`;
      case 'HITS_EXACTLY': return `対象${id}体に命中したとき`;
      case 'HITS_AT_LEAST': return `対象${id}体以上に命中したとき`;
      case 'HAS_DURATION_TYPE': return `${category}を持っているとき`;
      case 'LACKS_DURATION_TYPE': return `${category}を持っていないとき`;
      case 'SAME_ATTRIBUTE_TYPE': return '同じ属性のとき';
      case 'NOT_SAME_ATTRIBUTE_TYPE': return '異なる属性のとき';
      case 'SAME_POSITION_TYPE': return '同じポジションのとき';
      case 'CONDITION_CHECK_CHARACTER_ID': return `${named()}のみ`;
      case 'CONDITION_CHECK_CHARACTER_FACTION': return `${typed('faction')}のみ`;
      case 'CONDITION_CHECK_CHARACTER_DIVISION': return `${typed('division')}のみ`;
      default: return gate.condition ? prettyConst(gate.condition) : '';
    }
  }

  switch (gate.condition) {
    case 'HP_GREATER_OR_EQUAL': return `at ${pct} HP or more`;
    case 'HP_LESS_OR_EQUAL': return `at ${pct} HP or less`;
    case 'HP_GREATER_THAN': return `above ${pct} HP`;
    case 'HP_LESS_THAN': return `below ${pct} HP`;
    case 'HAS_DURATIONS':
    case 'HAS_ANY_DURATIONS': return `with ${state}`;
    case 'LACKS_DURATIONS':
    case 'LACKS_ANY_DURATIONS': return `without ${state}`;
    case 'HAS_DURATION_STACK_SAME': return `with exactly ${n} ${state}`;
    case 'HAS_DURATION_STACK_NOT_SAME': return `without exactly ${n} ${state}`;
    case 'HAS_DURATION_STACK_MORE': return n === '1' ? `with ${state}` : `with ${n}+ ${state}`;
    case 'HITS_EXACTLY': return `when it hits exactly ${id} ${id === '1' ? 'target' : 'targets'}`;
    case 'HITS_AT_LEAST': return `when it hits ${id}+ targets`;
    case 'HAS_DURATION_TYPE': return `with any ${category}`;
    case 'LACKS_DURATION_TYPE': return `without any ${category}`;
    case 'SAME_ATTRIBUTE_TYPE': return 'of the same element';
    case 'NOT_SAME_ATTRIBUTE_TYPE': return 'of a different element';
    case 'SAME_POSITION_TYPE': return 'in the same position';
    case 'CONDITION_CHECK_CHARACTER_ID': return `only ${named()}`;
    case 'CONDITION_CHECK_CHARACTER_FACTION': return `only ${typed('faction')}`;
    case 'CONDITION_CHECK_CHARACTER_DIVISION': return `only ${typed('division')}`;
    default: return gate.condition ? prettyConst(gate.condition) : '';
  }
}

// `DURATION_CATEGORIZE_TYPE` by value, for gates carrying the integer rather than the constant.
export const DURATION_CATEGORY_CONST: Record<string, string> = {
  1: 'CATEGORIZE_BUFF', 2: 'CATEGORIZE_DEBUFF', 3: 'CATEGORIZE_CC',
};

// Skill text carries the game's own markup; it becomes runs rather than HTML.
// Some authored strings open a `<color>` and never close it (it runs to the
// end of the string, or until the next tag) — matching only paired
// `<color>...</color>` left those visible as literal text, so this scans
// color state token-by-token instead of requiring a closing tag.
const COLOR_TOKEN_RE = /<color=(#[0-9a-fA-F]{3,8})>|<\/color>/gi;
const BR_RE = /<br\s*\/?>/gi;

export type GameTextRun = { text: string; color?: string; break?: true };

export function colorRuns(text: string): GameTextRun[] {
  // An uncoloured run carries no `color` key at all, rather than an explicit
  // undefined, so a run compares equal to the plain `{ text }` it represents.
  const run = (part: string, color?: string): GameTextRun =>
    (color ? { text: part, color } : { text: part });
  const out: GameTextRun[] = [];
  let at = 0;
  let color: string | undefined;
  for (const m of text.matchAll(COLOR_TOKEN_RE)) {
    if (m.index > at) out.push(run(text.slice(at, m.index), color));
    at = m.index + m[0].length;
    color = m[1]; // an open tag sets it; a close tag (m[1] undefined) resets it
  }
  if (at < text.length) out.push(run(text.slice(at), color));
  // A run's own text can still carry a `<br>` — split it after color parsing
  // so a break inside or outside a colored span renders as a real line break
  // rather than the literal tag.
  const split: GameTextRun[] = [];
  for (const piece of out) {
    const parts = piece.text.split(BR_RE);
    parts.forEach((part, i) => {
      if (i > 0) split.push({ break: true, text: '' });
      if (part) split.push(run(part, piece.color));
    });
  }
  return split;
}

// The dialogue speaker icon; playable characters have none and speak with their portrait.
export function speakerIconNames(code: string): string[] {
  return [`Thumbnail_Icon_ST_${code}`, `Thumbnail_Icon_${code}`];
}

// Speaker icons named after something other than the code (the story's own avatar table).
export const SPEAKER_PORTRAITS: Record<string, string> = { NP0103: 'Icon_NPC_Thumb_0918_Maid_A' };

// A standing rig has no thumbnail: the portrait is the standing art.
export function skinIconNames(skin: SkinListEntry, entry: CharacterEntry | null): {
  skin: string[]; char: string[];
} {
  const key = skin.key.toUpperCase();
  return {
    skin: [`Thumbnail_${key}`, `Thumbnail_Icon_${key}`],
    char: [entry?.iconPath ?? '', `Icon_${skin.character}`].filter(Boolean),
  };
}

// The order the game lists rig families in.
export const KIND_ORDER: SkinKind[] = ['standing', 'affection', 'desire', 'pleasure', 'drama'];

// Standing has no category icon of its own; the game shows the profile one.
export const KIND_ICON: Record<SkinKind, string> = {
  standing: 'Talk_Icon_Profile',
  affection: 'Talk_Icon_Affection',
  desire: 'Talk_Icon_Desire',
  pleasure: 'Talk_Icon_Pleasure',
  drama: 'Talk_Icon_Profile',
};

export function skinsByCharacter(skins: SkinListEntry[]): Map<string, SkinListEntry[]> {
  const out = new Map<string, SkinListEntry[]>();
  for (const s of skins) {
    if (!s.character) continue;
    const list = out.get(s.character) ?? [];
    list.push(s);
    out.set(s.character, list);
  }
  for (const list of out.values()) {
    list.sort((a, b) => KIND_ORDER.indexOf(a.kind) - KIND_ORDER.indexOf(b.kind)
      || a.key.localeCompare(b.key));
  }
  return out;
}
