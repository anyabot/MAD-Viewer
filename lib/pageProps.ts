import type { GetStaticPaths, GetStaticProps } from 'next';
import { plainText } from '@/components/seo';
import type { StaticLink } from '@/components/staticLinks';
import {
  TYPE_LABEL, birthdayText, characterName, hasProfile, setTextResolver, skillDescs, skillGrades,
  skinsByCharacter, typeLabel, typeOf, type TypeTable,
} from '@/lib/characters';
import type {
  CharacterData, CharacterEntry, EventIndex, GameEvent, IconManifest, SkinList,
} from '@/lib/data';
import { bannerNames, eventPhase } from '@/lib/events';
import { uiGameLang, useTextTables } from '@/lib/gameLangStore';
import { gameText } from '@/lib/gameText';
import { dataText, text, type Lang, type UiKey } from '@/lib/i18n';
import { characterIcon, resolveIcon } from '@/lib/icons';
import { characterHref, eventHref } from '@/lib/routes';
import { isFuture, spoilerFacts } from '@/lib/spoilers';
import { readData } from '@/lib/staticData';

setTextResolver(dataText);

export type CharacterSeo = {
  name: string; desc: string; image: string | null; index: boolean;
  facts: [string, string][]; skills: { name: string; desc: string }[];
};

export type EventSeo = {
  name: string; desc: string; image: string | null; period: string;
  featured: StaticLink[]; cast: StaticLink[];
};

export type HomeLead = { builtAt: number; event: GameEvent; banners: EventIndex['banners']; chars: CharacterData; icons: IconManifest };

const INFO_TABLES: TypeTable[] = ['attribute', 'role', 'position', 'division', 'faction'];

// Japanese and Chinese labels resolve through the text table, which the client loads at runtime.
function inLang<T>(lang: Lang, run: () => T): T {
  if (lang !== 'ja' && lang !== 'zh') return run();
  const game = uiGameLang(lang);
  const before = useTextTables.getState();
  useTextTables.setState({ tables: { ...before.tables, [game]: readData<Record<string, string>>(`text/${game}.json`) } });
  try {
    return run();
  } finally {
    useTextTables.setState(before, true);
  }
}

function staticFacts(entry: CharacterEntry, data: CharacterData, lang: Lang): [string, string][] {
  const rows: [string, string][] = [];
  if (entry.defaultStar) rows.push([text(lang, 'rarity'), '★'.repeat(entry.defaultStar)]);
  for (const table of INFO_TABLES) {
    const label = typeLabel(typeOf(entry, data.types, table), lang);
    if (label) rows.push([TYPE_LABEL[table][lang], label]);
  }
  const facts: [UiKey, string | null | undefined][] = [
    ['rowArtist', dataText(lang, entry.artist, entry.artistEn)],
    ['rowBirthday', birthdayText(entry, lang)],
    ['rowCv', dataText(lang, entry.cv, entry.cvEn)],
    ['rowHobby', dataText(lang, entry.hobby, entry.hobbyEn)],
    ['rowSpecialty', dataText(lang, entry.specialty, entry.specialtyEn)],
    ['rowLikes', dataText(lang, entry.likes, entry.likesEn)],
  ];
  for (const [key, value] of facts) if (value) rows.push([text(lang, key), value]);
  return rows;
}

function staticSkills(entry: CharacterEntry, data: CharacterData, lang: Lang): { name: string; desc: string }[] {
  const set = data.skillSets[String(entry.skillSetGroup ?? '')];
  const grades = skillGrades(entry, data);
  const ids = set && grades.length ? set[String(grades[grades.length - 1])] ?? [] : [];
  return ids.flatMap((id) => {
    const skill = data.skills[String(id)];
    if (!skill) return [];
    const text = lang === 'ja' || lang === 'zh'
      ? dataText(lang, skillDescs(skill, 'ko').at(-1), skillDescs(skill, 'en').at(-1))
      : skillDescs(skill, lang).at(-1);
    const desc = plainText(text, 400);
    return desc ? [{ name: dataText(lang, skill.name, skill.nameEn), desc }] : [];
  });
}

export const characterPaths: GetStaticPaths = () => ({
  paths: Object.keys(readData<CharacterData>('characters.json').characters).map((code) => ({ params: { code } })),
  fallback: false,
});

// A spoiler at build time ships no text, so the prerendered page cannot leak it.
export const characterProps = (lang: Lang): GetStaticProps<{ seo: CharacterSeo | null }, { code: string }> => ({ params }) => {
  const chars = readData<CharacterData>('characters.json');
  const entry = chars.characters[params!.code];
  if (!entry || spoilerFacts(chars, readData<EventIndex>('events.json')).units.has(entry.code)) {
    return { props: { seo: null } };
  }
  const skins = skinsByCharacter(readData<SkinList>('skin_list.json').skins).get(entry.code) ?? [];
  return inLang(lang, () => ({
    props: {
      seo: {
        name: characterName(entry, lang),
        desc: plainText(dataText(lang, entry.desc, entry.descEn), 300),
        image: characterIcon(readData<IconManifest>('icons.json'), entry, skins),
        index: hasProfile(entry),
        facts: staticFacts(entry, chars, lang),
        skills: staticSkills(entry, chars, lang),
      },
    },
  }));
};

export const charactersProps = (lang: Lang): GetStaticProps<{ links: StaticLink[] }> => () => {
  const chars = readData<CharacterData>('characters.json');
  const hidden = spoilerFacts(chars, readData<EventIndex>('events.json')).units;
  const links = inLang(lang, () => Object.values(chars.characters)
    .filter((c) => !hidden.has(c.code) && hasProfile(c))
    .map((c) => ({ href: characterHref(c.code), name: characterName(c, lang) })));
  return { props: { links } };
};

export const eventPaths: GetStaticPaths = () => ({
  paths: readData<EventIndex>('events.json').events.map((e) => ({ params: { id: String(e.id) } })),
  fallback: false,
});

// An event not yet started at build time ships no text, so the prerendered page cannot leak it.
export const eventProps = (lang: Lang): GetStaticProps<{ seo: EventSeo | null }, { id: string }> => ({ params }) => {
  const event = readData<EventIndex>('events.json').events.find((e) => String(e.id) === params!.id);
  if (!event || isFuture(event.start)) return { props: { seo: null } };
  const icons = readData<IconManifest>('icons.json');
  const chars = readData<CharacterData>('characters.json');
  const hidden = spoilerFacts(chars, readData<EventIndex>('events.json')).units;
  const units = (codes: string[]) => codes.flatMap((code) => {
    const entry = chars.characters[code];
    return entry && !hidden.has(code) && hasProfile(entry)
      ? [{ href: characterHref(code), name: characterName(entry, lang) }] : [];
  });
  const featured = [...new Set([...(event.pickups ?? []), ...(event.bonus ?? []).map((b) => b.code)])];
  return inLang(lang, () => ({
    props: {
      seo: {
        name: gameText(event.name, uiGameLang(lang)),
        desc: plainText(gameText(event.desc, uiGameLang(lang)), 300),
        image: resolveIcon(icons, 'banner', bannerNames(event, 'en'))
          ?? resolveIcon(icons, 'item', [event.goodsIcon]),
        period: [event.start, event.end].filter(Boolean).map((d) => d!.slice(0, 10)).join(' – '),
        featured: units(featured),
        cast: units((event.cast ?? []).filter((c) => !featured.includes(c))),
      },
    },
  }));
};

export const stagesProps = (lang: Lang): GetStaticProps<{ links: StaticLink[] }> => () => {
  const links = readData<EventIndex>('events.json').events
    .filter((e) => !isFuture(e.start))
    .map((e) => ({ href: eventHref(e.id), name: gameText(e.name, uiGameLang(lang)) }));
  return { props: { links } };
};

// The first event and banner are the page's largest paints, so the HTML carries them instead of waiting on the fetches.
export const homeProps: GetStaticProps<{ lead: HomeLead | null }> = () => {
  const builtAt = Date.now();
  const index = readData<EventIndex>('events.json');
  const event = index.events
    .filter((e) => eventPhase(e, builtAt) === 'running')
    .sort((a, b) => Date.parse(a.end) - Date.parse(b.end))[0];
  if (!event) return { props: { lead: null } };
  const { characters } = readData<CharacterData>('characters.json');
  const { groups } = readData<IconManifest>('icons.json');
  const banners = (index.banners ?? []).filter((b) => Date.parse(b.start) <= builtAt && builtAt <= Date.parse(b.end));
  const codes = [...(event.pickups ?? []), ...(event.bonus ?? []).map((b) => b.code), ...banners.flatMap((b) => b.codes)];
  const people = codes.map((c) => characters[c]).filter(Boolean);
  const { id, kind, name, desc, start, end, banner, goodsIcon, pickups, bonus } = event;
  return {
    props: JSON.parse(JSON.stringify({
      lead: {
        builtAt,
        event: { id, kind, name, desc, start, end, banner, goodsIcon, pickups, bonus },
        banners,
        chars: {
          characters: Object.fromEntries(people.map(({ code, name: ko, nameEn, iconPath }) => [code, { code, name: ko, nameEn, iconPath }])),
        },
        icons: {
          groups: {
            banner: groups.banner?.filter((n) => bannerNames(event, 'en').includes(n)) ?? [],
            item: groups.item?.filter((n) => n === goodsIcon) ?? [],
            char: groups.char?.filter((n) => people.some((p) => p.iconPath === n) || codes.some((c) => n === `Icon_${c}`)) ?? [],
          },
        },
      },
    })),
  };
};
