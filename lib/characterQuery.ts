import {
  queryFlagField, queryNumberField, queryOptionField, queryTextField,
  type QueryFieldHandler, type QueryMessages, type QueryOption, type QuerySpec,
} from '@altterisk/game-hub';
import { textMatch } from '@altterisk/game-hub/filters';
import { KIND_ORDER, TYPE_LABEL, filterRows, isPlayable, typeLabel, typeValue, type TypeTable } from '@/lib/characters';
import { KIND_LABEL, type CharacterData, type CharacterEntry, type SkinListEntry } from '@/lib/data';
import { EFFECT_ALIASES, effectFields } from '@/lib/effectQuery';
import type { Lang } from '@/lib/i18n';

export const QUERY_MESSAGES_KO: Partial<QueryMessages> = {
  unclosedQuote: '따옴표가 닫히지 않았습니다.',
  unclosedBracket: '괄호가 닫히지 않았습니다.',
  strayBracket: '여는 괄호 없이 닫는 괄호가 있습니다.',
  unknownField: (field, raw) => `알 수 없는 키워드 "${field}" (${raw})`,
  and: '그리고',
  or: '또는',
  not: '제외',
  needsNumber: (name) => `${name}에는 숫자가 필요합니다.`,
  equalityOnly: ':, = 또는 != 를 사용하세요.',
  noMatch: (name, value, options) => `"${value}"에 맞는 ${name}이(가) 없습니다${options.length && options.length <= 12 ? ` (${options.join(', ')})` : ''}.`,
  oneOf: (name, values) => `${name}은(는) ${values.join(', ')} 중 하나입니다.`,
};

export const QUERY_MESSAGES_JA: Partial<QueryMessages> = {
  unclosedQuote: '引用符が閉じられていません。',
  unclosedBracket: '括弧が閉じられていません。',
  strayBracket: '開き括弧のない閉じ括弧があります。',
  unknownField: (field, raw) => `不明なキーワード「${field}」（${raw}）`,
  and: 'かつ',
  or: 'または',
  not: '除外',
  needsNumber: (name) => `${name}には数値が必要です。`,
  equalityOnly: ':、= または != を使ってください。',
  noMatch: (name, value, options) => `「${value}」に一致する${name}がありません${options.length && options.length <= 12 ? `（${options.join(', ')}）` : ''}。`,
  oneOf: (name, values) => `${name}は${values.join(', ')}のいずれかです。`,
};

export type CharacterQueryContext = {
  chars: CharacterData;
  skins: Map<string, SkinListEntry[]>;
  collected: Record<string, unknown>;
  favorites: Record<string, unknown>;
  lang: Lang;
};

type H = QueryFieldHandler<CharacterEntry>;

const L = (lang: Lang, en: string, ko: string, ja: string) => (lang === 'ko' ? ko : lang === 'ja' ? ja : en);

export const IS_FLAGS: Record<string, { en: string; ko: string; ja: string; test: (c: CharacterEntry, x: CharacterQueryContext) => boolean }> = {
  playable: { en: 'playable', ko: '플레이어블', ja: 'プレイアブル', test: (c) => isPlayable(c) && !c.unreleased },
  npc: { en: 'NPC', ko: 'NPC', ja: 'NPC', test: (c) => !c.unreleased && !isPlayable(c) },
  unreleased: { en: 'unreleased', ko: '미출시', ja: '未実装', test: (c) => !!c.unreleased },
  story: { en: 'story only', ko: '스토리 전용', ja: 'ストーリーのみ', test: (c) => !!c.storyOnly },
  skins: { en: 'has skins', ko: '스킨 있음', ja: 'スキンあり', test: (c, x) => x.skins.has(c.code) },
  collected: { en: 'collected', ko: '보유', ja: '所持', test: (c, x) => !!x.collected[c.code] },
  favorite: { en: 'favorite', ko: '즐겨찾기', ja: 'お気に入り', test: (c, x) => !!x.favorites[c.code] },
};

// A query that asks for hidden rows shows them.
export const revealsNpcs = (q: string) => /(^|[\s(])is[:=]\s*"?(npc|story)/i.test(q);
export const revealsUnreleased = (q: string) => /(^|[\s(])is[:=]\s*"?unreleased/i.test(q);

export function characterQuerySpec(x: CharacterQueryContext): QuerySpec<CharacterEntry> {
  const { chars, lang } = x;
  const typeField = (table: TypeTable): H => {
    const options = (): QueryOption<number>[] => filterRows(chars.types, table).map(([value, row]) => ({
      value: Number(value),
      label: typeLabel(row, lang) || value,
      names: [row.en, row.name, value].filter((n): n is string => !!n),
    }));
    return queryOptionField(TYPE_LABEL[table][lang], options, (c) => {
      const v = typeValue(c, table);
      return v == null ? [] : [v];
    });
  };
  const kinds = (): QueryOption<string>[] => KIND_ORDER.filter((k) => Object.keys(chars.characters)
    .some((code) => x.skins.get(code)?.some((s) => s.kind === k))).map((k) => ({
    value: k, label: KIND_LABEL[k][lang], names: [k, KIND_LABEL[k].en, KIND_LABEL[k].ko],
  }));
  const fields: Record<string, H> = {
    name: queryTextField(L(lang, 'name', '이름', '名前'), (c) => [c.name, c.nameEn, c.nameUppercase, c.code]),
    el: typeField('attribute'),
    role: typeField('role'),
    pos: typeField('position'),
    div: typeField('division'),
    fac: typeField('faction'),
    star: queryNumberField(L(lang, 'rarity', '등급', '等級'), (c) => c.defaultStar),
    artist: queryTextField(L(lang, 'artist', '일러스트', 'イラスト'), (c) => [c.artist, c.artistEn]),
    cv: queryTextField(L(lang, 'voice', '성우', '声優'), (c) => [c.cv, c.cvEn]),
    skin: queryOptionField(L(lang, 'skin', '스킨', 'スキン'), kinds, (c) => (x.skins.get(c.code) ?? []).map((s) => s.kind)),
    skins: queryNumberField(L(lang, 'skins', '스킨 수', 'スキン数'), (c) => x.skins.get(c.code)?.length ?? 0),
    ...effectFields(chars, lang),
    is: queryFlagField(
      Object.fromEntries(Object.entries(IS_FLAGS).map(([k, f]) => [k, { label: L(lang, f.en, f.ko, f.ja), test: (c: CharacterEntry) => f.test(c, x) }])),
      { fav: 'favorite', owned: 'collected', pc: 'playable' },
    ),
  };
  return {
    fields,
    aliases: {
      n: 'name', element: 'el', attribute: 'el', attr: 'el', position: 'pos', division: 'div', faction: 'fac',
      ...EFFECT_ALIASES,
      r: 'star', rarity: 'star', stars: 'star', art: 'artist', illustrator: 'artist', va: 'cv', voice: 'cv', kind: 'skin',
    },
    text: (v) => ({ test: (c) => textMatch(v, [c.name, c.code, c.nameEn, c.nameUppercase]), label: `"${v}"` }),
    messages: lang === 'ko' ? QUERY_MESSAGES_KO : lang === 'ja' ? QUERY_MESSAGES_JA : {},
  };
}

export const QUERY_ROWS: [code: string, en: string, ko: string, ja: string][] = [
  ['el:passion  role:tank', 'element, role, pos(ition), div(ision), fac(tion): name or part of one', '속성, 역할, 포지션, 진영, 소속: 이름 또는 그 일부', '属性、役割、ポジション、ディビジョン、ファクション: 名前またはその一部'],
  ['star>=3  r:2', 'rarity: = != > >= < <=', '등급: = != > >= < <=', '等級: = != > >= < <='],
  ['skin:desire  skins>=3', 'skin kind; number of skins', '스킨 종류; 스킨 수', 'スキンの種類、スキン数'],
  ['artist:name  cv:name', 'illustrator, voice actor', '일러스트, 성우', 'イラストレーター、声優'],
  ['fx:heal  fx:poison  fx:cleanse', 'any skill effect or state: heal, shield, dot, poison, burn, cleanse, dispel, immune, stun …', '스킬 효과 또는 상태: heal, shield, dot, poison, burn, cleanse, dispel, immune, stun …', 'スキル効果または状態: heal, shield, dot, poison, burn, cleanse, dispel, immune, stun …'],
  ['buff:atk  debuff:def  cc:stun  cc:any', 'only buffs (passive stat bonuses included), debuffs or crowd control', '버프(패시브 능력치 포함), 디버프, 군중 제어만', 'バフ（パッシブ能力値を含む）、デバフ、CCのみ'],
  ['burst:shield  skill:heal  passive:atk  basic:dot', 'an effect on that skill', '해당 스킬의 효과', 'そのスキルの効果'],
  ['is:unreleased', Object.keys(IS_FLAGS).join(', '), Object.keys(IS_FLAGS).join(', '), Object.keys(IS_FLAGS).join(', ')],
  ['a b  a or b', 'both; either', '둘 다; 둘 중 하나', '両方、どちらか'],
  ['-term  -(a or b)', 'not', '제외', '除外'],
  ['"two words"', 'a value with a space', '공백이 있는 값', 'スペースを含む値'],
];

export const QUERY_EXAMPLES = ['fx:cleanse', 'buff:atk role:supporter', 'cc:any -role:tank', 'fx:poison or fx:burn', 'star:3 role:tank', 'skin:desire -is:collected', 'el:will or el:reason', 'skins>=4'];
