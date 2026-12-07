import { compileQuery, querySuggest, type SearchEntry } from '@altterisk/game-hub';
import { characterName, characterSubName, hasProfile, skinsByCharacter } from '@/lib/characters';
import { characterQuerySpec, revealsNpcs, revealsUnreleased } from '@/lib/characterQuery';
import { useCollection } from '@/lib/collectionStore';
import {
  loadCharacters, loadEvents, loadIcons, loadItems, loadSkinList,
  type CharacterData, type CharacterEntry, type IconManifest, type SkinListEntry,
} from '@/lib/data';
import { uiGameLang } from '@/lib/gameLangStore';
import { gameText } from '@/lib/gameText';
import { text, useLangStore, type UiKey } from '@/lib/i18n';
import { resolveIcon } from '@/lib/icons';
import { itemHref } from '@/lib/items';
import { characterHref } from '@/lib/routes';
import { itemIsSpoiler, spoilerFacts, useSpoilers, type SpoilerFacts } from '@/lib/spoilers';
import { DROP_ICON_GROUPS } from '@/lib/stages';

type Base = { chars: CharacterData; facts: SpoilerFacts; icons: IconManifest | null; skins: Map<string, SkinListEntry[]> };

let base: Promise<Base> | null = null;
const loadBase = () => (base ??= Promise.all([
  loadCharacters(), loadEvents(), loadIcons().catch(() => null), loadSkinList().then((l) => l.skins).catch(() => []),
]).then(([chars, events, icons, skins]) => ({ chars, facts: spoilerFacts(chars, events), icons, skins: skinsByCharacter(skins) })));

const lang = () => useLangStore.getState().lang;
const t = (key: UiKey, vars?: Record<string, string | number>) => text(lang(), key, vars);
const hideSpoilers = () => { const s = useSpoilers.getState(); return !(s.ready && s.show); };
const hidden = (c: CharacterEntry, b: Base) => hideSpoilers() && (!!c.unreleased || b.facts.units.has(c.code));

function characterEntry(c: CharacterEntry, b: Base): SearchEntry {
  const l = lang();
  return {
    name: characterName(c, l),
    alt: [characterSubName(c, l), c.code, c.nameUppercase ?? ''].filter(Boolean),
    kind: t('quickSearchCharacter'),
    href: characterHref(c.code),
    icon: resolveIcon(b.icons, 'char', [c.iconPath, `Icon_${c.code}`]) ?? undefined,
  };
}

export async function quickSearchEntries(pages: [href: string, label: string][]): Promise<SearchEntry[]> {
  const [b, items] = await Promise.all([loadBase(), loadItems().catch(() => ({ items: {} }))]);
  const l = lang();
  const out: SearchEntry[] = pages.map(([href, name]) => ({ name, href, kind: t('quickSearchPage') }));
  for (const c of Object.values(b.chars.characters)) {
    if (!hasProfile(c) || hidden(c, b)) continue;
    out.push(characterEntry(c, b));
  }
  for (const [ref, item] of Object.entries(items.items)) {
    if (hideSpoilers() && itemIsSpoiler(item, b.facts)) continue;
    const name = gameText(item.name, uiGameLang(l));
    if (!name) continue;
    const other = gameText(item.name, l === 'en' ? 'ko' : 'en');
    const group = DROP_ICON_GROUPS.find((g) => resolveIcon(b.icons, g, [item.icon])) ?? 'item';
    out.push({
      name, alt: other && other !== name ? [other] : undefined, kind: t('quickSearchItem'), href: itemHref(ref),
      icon: resolveIcon(b.icons, group, [item.icon]) ?? undefined,
    });
  }
  return out;
}

// A keyword query (role:tank star>=3) lists the characters it matches, under an entry that opens the list with it.
export async function quickSearchSuggest(q: string): Promise<SearchEntry[]> {
  if (!/[:=<>]/.test(q)) return [];
  const b = await loadBase();
  const { collected, favorites } = useCollection.getState();
  const npcs = revealsNpcs(q);
  const unreleased = revealsUnreleased(q);
  return querySuggest(q, {
    items: () => Object.values(b.chars.characters),
    compile: (text_) => compileQuery(text_, characterQuerySpec({ chars: b.chars, skins: b.skins, collected, favorites, lang: lang() })),
    include: (c) => hasProfile(c) && !hidden(c, b)
      && (c.unreleased ? unreleased : npcs || c.characterType === 1),
    sort: (a, c) => a.code.localeCompare(c.code),
    list: (n, label) => ({
      name: t('quickSearchAll', { n, label }), kind: t('quickSearchList'), href: `/characters?q=${encodeURIComponent(q)}`,
    }),
    entry: (c) => characterEntry(c, b),
  });
}
