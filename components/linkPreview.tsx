import { EntityPreview, PreviewCard } from '@altterisk/game-hub';
import { HStack, Text } from '@altterisk/game-hub/ui';
import { GameIcon } from '@/components/gameIcon';
import { loadCharacters, loadIcons, loadItems, type CharacterData, type CharacterEntry, type IconManifest } from '@/lib/data';
import type { ItemEntry, ItemIndex } from '@/lib/items';
import {
  characterName, characterSubName, typeIcons, typeLabel, typeOf, typeTint, TYPE_LABEL, type TypeTable,
} from '@/lib/characters';
import { gameText, useGameLang } from '@/lib/gameText';
import { resolveIcon } from '@/lib/icons';
import { DROP_ICON_GROUPS } from '@/lib/stages';
import { useLang, useT } from '@/lib/i18n';

type Preview =
  | { kind: 'char'; entry: CharacterEntry; types: CharacterData['types']; icon: string | null; icons: IconManifest | null }
  | { kind: 'item'; entry: ItemEntry; icon: string | null };

const FACTS: TypeTable[] = ['attribute', 'role', 'position', 'faction'];

let data: Promise<[CharacterData, ItemIndex, IconManifest]> | null = null;
const loadAll = () => (data ??= Promise.all([loadCharacters(), loadItems(), loadIcons()]));

function match(url: URL): string | null {
  const char = url.pathname.match(/\/character\/([^/]+)\/?$/);
  if (char) return `char:${decodeURIComponent(char[1])}`;
  const ref = url.pathname.replace(/\/$/, '').endsWith('/item') ? url.searchParams.get('ref') : null;
  return ref ? `item:${ref}` : null;
}

async function load(key: string): Promise<Preview | null> {
  const [chars, items, icons] = await loadAll().catch(() => [null, null, null] as const);
  if (!chars || !items) return null;
  const [kind, id] = [key.slice(0, 4), key.slice(5)];
  if (kind === 'char') {
    const entry = chars.characters[id];
    return entry ? { kind: 'char', entry, types: chars.types, icons, icon: resolveIcon(icons, 'char', [entry.iconPath, `Icon_${id}`]) } : null;
  }
  const entry = items.items[id];
  if (!entry) return null;
  const group = DROP_ICON_GROUPS.find((g) => resolveIcon(icons, g, [entry.icon])) ?? 'item';
  return { kind: 'item', entry, icon: resolveIcon(icons, group, [entry.icon]) };
}

export function LinkPreview() {
  const t = useT();
  const lang = useLang();
  const gameLang = useGameLang();
  return (
    <EntityPreview<Preview> match={match} load={load} loadingLabel={t('loading')}
      render={(p) => {
        // eslint-disable-next-line @next/next/no-img-element
        const art = p.icon ? <img src={p.icon} alt="" width={64} height={64} /> : undefined;
        if (p.kind === 'item') {
          return <PreviewCard art={art} title={gameText(p.entry.name, gameLang)} note={gameText(p.entry.desc, gameLang)} />;
        }
        return (
          <PreviewCard art={art} title={characterName(p.entry, lang)} subtitle={characterSubName(p.entry, lang)}
            facts={FACTS.flatMap((table) => {
              const row = typeOf(p.entry, p.types, table);
              const label = typeLabel(row, lang);
              return label ? [[TYPE_LABEL[table][lang], (
                <HStack key={table} spacing={1.5} minW={0}>
                  <GameIcon manifest={p.icons} group="ui" names={typeIcons(row)} size={4} tint={typeTint(row)} reserve={false} />
                  <Text as="span" noOfLines={1} title={label}>{label}</Text>
                </HStack>
              )] as [string, React.ReactNode]] : [];
            })} />
        );
      }} />
  );
}
