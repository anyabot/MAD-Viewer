// Filtered by the axes the game itself uses, each drawn with its in-game icon.
import { nextFilterMode, nextRouterAdapter } from '@altterisk/game-hub/filters';
import { memo, useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/router';
import { Badge, Box, Text, VStack, Wrap, WrapItem } from '@altterisk/game-hub/ui';
import {
  EmptyState, FilterChip, FilterPanel, FilterRow, ListToolbar, LoadState, QueryStatus, QuerySyntax, SearchBox, TabPanel,
  UnitGrid, UnitTile, UrlTabs, compileQuery, tabParam, useListContext, type UnitTier,
} from '@altterisk/game-hub';
import { nextLink } from '@/lib/hubLink';
import CharacterEquipmentTab from '@/components/characterEquipmentTab';
import CharacterLineOrderTab from '@/components/characterLineOrderTab';
import CharacterStatsTab from '@/components/characterStatsTab';
import { GameIcon, StarRating } from '@/components/gameIcon';
import {
  KIND_ICON, KIND_ORDER, TYPE_LABEL, characterName, characterSubName, filterRows,
  isPlayable, rosterNote, skinsByCharacter, typeIcons, typeLabel, typeOf, typeTint,
  typeValue, type TypeTable,
} from '@/lib/characters';
import { characterIcon } from '@/lib/icons';
import { QUERY_EXAMPLES, QUERY_ROWS, characterQuerySpec, revealsNpcs, revealsUnreleased } from '@/lib/characterQuery';
import { useSpoilerFilter } from '@/lib/spoilers';
import { charactersProps } from '@/lib/pageProps';
import { StaticLinks, type StaticLink } from '@/components/staticLinks';
import { useFilters } from '@/lib/filterStore';
import { useCollection } from '@/lib/collectionStore';
import { dataText, useLang, useT, type Lang } from '@/lib/i18n';
import {
  KIND_LABEL, loadCharacters, loadIcons, loadSkinList,
  type CharacterData, type CharacterEntry, type IconManifest, type SkinListEntry,
} from '@/lib/data';
import { Seo } from '@/components/seo';
import { PageTitle } from '@/components/pageTitle';
import { characterHref } from '@/lib/routes';
import { stripLang } from '@/lib/langPath';

const OPEN_TABLES: TypeTable[] = ['attribute', 'role'];
const MORE_TABLES: TypeTable[] = ['position', 'division'];

const STARS = [1, 2, 3];

export const getStaticProps = charactersProps('en');

export default function CharactersPage({ links }: { links: StaticLink[] }) {
  const t = useT();
  return <><Seo title={t('navCharacters')} description={t('seoDescCharacters')} /><PageTitle>{t('navCharacters')}</PageTitle><CharactersContent links={links} /></>;
}

function CharactersContent({ links }: { links: StaticLink[] }) {
  const t = useT();
  const lang = useLang();
  const router = useRouter();
  const [chars, setChars] = useState<CharacterData | null>(null);
  const [skins, setSkins] = useState<SkinListEntry[]>([]);
  const [icons, setIcons] = useState<IconManifest | null>(null);
  const [error, setError] = useState<string | null>(null);
  // Filters live in the store so returning from a character page restores them.
  const { query, npcs, unreleased, skinsOnly, collected: wantCollected,
    favorite: wantFavorite, star, artist, picked } = useFilters((s) => s.characters);
  const collected = useCollection((s) => s.collected);
  const favorites = useCollection((s) => s.favorites);
  const setCollected = useCollection((s) => s.setCollected);
  const setCollectedMany = useCollection((s) => s.setCollectedMany);
  const set = useFilters((s) => s.setCharacters);
  const toggle = useFilters((s) => s.toggleType);
  const reset = useFilters((s) => s.resetCharacters);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const { hide, facts } = useSpoilerFilter();
  const isSpoiler = useCallback(
    (c: CharacterEntry) => hide && (!!c.unreleased || !!facts?.units.has(c.code)), [hide, facts]);

  useEffect(() => {
    loadCharacters().then(setChars).catch((e) => setError(String(e)));
    // both are decoration: a failure must leave the list usable
    loadSkinList().then((l) => setSkins(l.skins)).catch(() => setSkins([]));
    loadIcons().then(setIcons).catch(() => setIcons(null));
  }, []);

  const byCharacter = useMemo(() => skinsByCharacter(skins), [skins]);

  // quick search opens the list as /characters?q=…
  const urlQuery = typeof router.query.q === 'string' ? router.query.q : null;
  useEffect(() => {
    if (urlQuery != null) set({ query: urlQuery });
  }, [urlQuery, set]);

  const compiled = useMemo(() => chars && compileQuery(query, characterQuerySpec({
    chars, skins: byCharacter, collected, favorites, lang,
  })), [query, chars, byCharacter, collected, favorites, lang]);

  const list = useMemo(() => {
    const all = Object.values(chars?.characters ?? {});
    const showUnreleased = unreleased || revealsUnreleased(query);
    const showNpcs = npcs || revealsNpcs(query);
    return all.filter((c) => {
      if (isSpoiler(c)) return false;
      if (c.unreleased) {
        if (!showUnreleased) return false;
      } else if (!showNpcs && !isPlayable(c)) return false;
      if (skinsOnly && !byCharacter.has(c.code)) return false;
      if (wantCollected !== 0 && !!collected[c.code] !== (wantCollected === 1)) {
        return false;
      }
      if (wantFavorite !== 0 && !!favorites[c.code] !== (wantFavorite === 1)) {
        return false;
      }
      if (star != null && c.defaultStar !== star) return false;
      if (artist != null && c.artist !== artist) return false;
      for (const [table, want] of Object.entries(picked)) {
        if (want == null) continue;
        if (typeValue(c, table as TypeTable) !== want) return false;
      }
      return !compiled || compiled.test(c);
    }).sort((a, b) => a.code.localeCompare(b.code));
  }, [chars, query, compiled, npcs, unreleased, skinsOnly, wantCollected, wantFavorite, star,
    artist, picked, byCharacter, collected, favorites, isSpoiler]);

  const artists = useMemo(() => {
    const count = new Map<string, { n: number; en?: string | null }>();
    for (const c of Object.values(chars?.characters ?? {})) {
      if (!c.artist || !isPlayable(c)) continue;
      const seen = count.get(c.artist);
      count.set(c.artist, { n: (seen?.n ?? 0) + 1, en: seen?.en ?? c.artistEn });
    }
    return [...count.entries()].sort((a, b) => b[1].n - a[1].n || a[0].localeCompare(b[0]));
  }, [chars]);

  const listIds = useMemo(() => list.map((c) => c.code), [list]);
  useListContext('characters', listIds, stripLang(router.asPath), !!chars);

  if (error || !chars || (hide && !facts)) {
    return (
      <>
        <StaticLinks links={links} />
        <LoadState loading error={error} labels={{ loading: t('loading'), error }} />
      </>
    );
  }

  const tabItems = [
    { id: 'list', label: t('charactersTabList') },
    { id: 'stats', label: t('charactersTabStats') },
    { id: 'equipment', label: t('charactersTabEquipment') },
    { id: 'order', label: t('charactersTabOrder') },
  ];
  const [tab, setTab] = tabParam(nextRouterAdapter(router), tabItems);
  // only playable units have stats to compare and equipment slots
  const units = list.filter((c) => isPlayable(c) && !c.unreleased);

  const total = Object.values(chars.characters).filter(
    (c) => !isSpoiler(c) && (c.unreleased ? unreleased : npcs || isPlayable(c))).length;

  const markable = list.filter((c) => isPlayable(c) && !collected[c.code]);
  const markAll = () => {
    if (!window.confirm(t('collectionMarkAllConfirm', { n: markable.length }))) return;
    setCollectedMany(markable.map((c) => c.code), true);
  };
  const moreActive = [artist != null, ...[...MORE_TABLES, 'faction' as TypeTable].map((table) => picked[table] != null)]
    .filter(Boolean).length;
  const typeRow = (table: TypeTable) => (
    <FilterRow key={table} label={TYPE_LABEL[table][lang]}>
      {filterRows(chars.types, table).map(([value, row]) => (
        <FilterChip key={value} active={picked[table] === Number(value)}
          onClick={() => toggle(table, Number(value))}
          color={row.color}>
          <GameIcon manifest={icons} group="ui" names={typeIcons(row)} size={5}
            tint={typeTint(row)} />
          <Text color={row.color}>{typeLabel(row, lang)}</Text>
        </FilterChip>
      ))}
    </FilterRow>
  );
  const activeFilters = [star != null, artist != null, skinsOnly, wantCollected !== 0,
    wantFavorite !== 0, npcs, unreleased].filter(Boolean).length
    + Object.values(picked).filter((v) => v != null).length;

  return (
    <VStack align="stretch" spacing={4}>
      <UrlTabs tabs={tabItems} active={tab} onChange={setTab} label={t('navCharacters')} idBase="chars" />
      <ListToolbar
        search={<SearchBox value={query} onChange={(v) => set({ query: v })}
          placeholder={t('searchCharactersQuery')} clearLabel={t('clearSearch')} />}
        count={t('countOf', { shown: list.length, total })}
        activeFilters={activeFilters} onClearFilters={reset}
        labels={{ clearFilters: t('clearFilters') }}
        actions={tab === 'list' && markable.length > 0 && (
          <FilterChip active={false} onClick={markAll}>
            <Text>{t('collectionMarkAll')}</Text>
            <Text color="gray.500">{markable.length}</Text>
          </FilterChip>
        )} />
      {compiled && <QueryStatus query={compiled}
        labels={{ searchingFor: t('querySearchingFor'), ignored: t('queryIgnored') }} />}
      <QuerySyntax rows={QUERY_ROWS.map(([code, en, ko, ja, zh]) => ({ code, text: lang === 'ko' ? ko : lang === 'ja' ? ja : lang === 'zh' ? zh : en }))}
        examples={QUERY_EXAMPLES} onPick={(q) => set({ query: q })}
        labels={{ summary: t('querySyntax'), examples: t('queryExamples') }} />
      <FilterPanel open={filtersOpen} onToggle={() => setFiltersOpen(!filtersOpen)}
        activeCount={activeFilters}
        labels={{ filters: t('filtersTitle'), show: t('filtersShow'), hide: t('filtersHide'), more: t('moreFilters'), fewer: t('filtersFewer') }}
        more={{
          summary: [...MORE_TABLES.map((table) => TYPE_LABEL[table][lang]), t('rowArtist'), TYPE_LABEL.faction[lang]].join(', '),
          active: moreActive,
          content: (
            <VStack align="stretch" spacing={2}>
              {MORE_TABLES.map(typeRow)}
              <FilterRow label={t('rowArtist')}>
                {artists.map(([name, info]) => (
                  <FilterChip key={name} active={artist === name}
                    onClick={() => set({ artist: artist === name ? null : name })}>
                    <Text>{dataText(lang, name, info.en)}</Text>
                    <Text color="gray.500">{info.n}</Text>
                  </FilterChip>
                ))}
              </FilterRow>
              <FilterRow label={TYPE_LABEL.faction[lang]}>
                {filterRows(chars.types, 'faction').map(([value, row]) => (
                  <FilterChip key={value} active={picked.faction === Number(value)}
                    onClick={() => toggle('faction', Number(value))}>
                    <GameIcon manifest={icons} group="ui" names={typeIcons(row)} size={5}
                      title={row.name} />
                    <Text>{typeLabel(row, lang)}</Text>
                  </FilterChip>
                ))}
              </FilterRow>
            </VStack>
          ),
        }}>
      <VStack align="stretch" spacing={2}>
        {OPEN_TABLES.map(typeRow)}

        <FilterRow label={t('rarity')}>
          {STARS.map((s) => (
            <FilterChip key={s} active={star === s}
              onClick={() => set({ star: star === s ? null : s })}>
              <StarRating manifest={icons} star={s} size={4} />
            </FilterChip>
          ))}
        </FilterRow>

        <Wrap spacing={2} align="center" pt={1}>
          <WrapItem>
            <FilterChip active={skinsOnly} onClick={() => set({ skinsOnly: !skinsOnly })}>
              <Text>{t('hasSkins')}</Text>
            </FilterChip>
          </WrapItem>
          <WrapItem>
            <FilterChip mode={wantCollected}
              onClick={() => set({ collected: nextFilterMode(wantCollected) })}>
              <Text>{t('collectionCollected')}</Text>
            </FilterChip>
          </WrapItem>
          <WrapItem>
            <FilterChip mode={wantFavorite}
              onClick={() => set({ favorite: nextFilterMode(wantFavorite) })}>
              <Text>{t('collectionFavorites')}</Text>
            </FilterChip>
          </WrapItem>
          <WrapItem>
            <FilterChip active={npcs} onClick={() => set({ npcs: !npcs })}>
              <Text>{t('includeNpcs')}</Text>
            </FilterChip>
          </WrapItem>
          {!hide && (
            <WrapItem>
              <FilterChip active={unreleased} onClick={() => set({ unreleased: !unreleased })}>
                <Text>{t('includeUnreleased')}</Text>
              </FilterChip>
            </WrapItem>
          )}
        </Wrap>
      </VStack>
      </FilterPanel>

      <TabPanel tab={tab} idBase="chars">
        {tab === 'stats' && <CharacterStatsTab list={units} chars={chars} icons={icons} />}
        {tab === 'equipment' && <CharacterEquipmentTab list={units} chars={chars} icons={icons} />}
        {tab === 'order' && (
          <CharacterLineOrderTab list={units} chars={chars} icons={icons}
            focus={typeof router.query.focus === 'string' ? router.query.focus : undefined} />
        )}
        {tab === 'list' && (
          <>
            <UnitGrid density="portrait">
              {list.map((c) => (
                <CharacterCard key={c.code} entry={c} types={chars.types} icons={icons}
                  skins={byCharacter.get(c.code) ?? NO_SKINS} lang={lang}
                  collected={!!collected[c.code]} favorite={!!favorites[c.code]}
                  setCollected={setCollected} />
              ))}
            </UnitGrid>
            {list.length === 0 && <EmptyState title={t('noMatch')} />}
          </>
        )}
      </TabPanel>
    </VStack>
  );
}

const NO_SKINS: SkinListEntry[] = [];

// Rarity as the card frame: 1★ silver, 2★ gold, 3★ prism.
const STAR_TIER: Record<number, UnitTier> = {
  1: { frame: 'linear-gradient(135deg, #e4e8ef, #8d96a6)', glow: '#b8c0cc', strength: 0.2 },
  2: { frame: 'linear-gradient(135deg, #ffe9a3, #c9962f)', glow: '#f2c14e', strength: 0.3 },
  3: { frame: 'conic-gradient(from 0deg, #ff8fd0, #ffd36e, #8ff0c4, #7fc8ff, #c39bff, #ff8fd0)', glow: '#c39bff', strength: 0.45, shine: true },
};
// unreleased units and NPCs have no rarity yet; a muted frame keeps the art off the card edge like every other card
const NO_TIER: UnitTier = { frame: 'linear-gradient(135deg, #6b7383, #3a404c)', glow: '#6b7383', strength: 0.12 };

const CharacterCard = memo(function CharacterCard({
  entry, types, icons, skins, lang, collected, favorite, setCollected,
}: {
  entry: CharacterEntry; types: CharacterData['types'];
  icons: IconManifest | null; skins: SkinListEntry[]; lang: Lang;
  collected: boolean; favorite: boolean; setCollected: (code: string, value: boolean) => void;
}) {
  const t = useT();
  const element = typeOf(entry, types, 'attribute');
  const role = typeOf(entry, types, 'role');
  const faction = typeOf(entry, types, 'faction');
  const kinds = KIND_ORDER.filter((k) => skins.some((s) => s.kind === k));
  const roster = rosterNote(entry, lang);
  // Prefer rig thumbnails because story-only characters can lack portraits.
  const art = characterIcon(icons, entry, skins);
  const subName = characterSubName(entry, lang);
  const star = entry.defaultStar ?? 0;

  return (
    <UnitTile density="portrait" textOnArt artRatio="3 / 4" href={characterHref(entry.code)} renderLink={nextLink}
      accent={element?.color} tier={STAR_TIER[star] ?? NO_TIER}
      art={art ? <Box as="img" src={art} alt="" loading="lazy" /> : undefined}
      title={characterName(entry, lang)} hint={[subName, entry.code].filter(Boolean).join(' · ')}
      meta={(
        <>
          <GameIcon manifest={icons} group="ui" names={typeIcons(element)} size={4}
            tint={typeTint(element)} title={typeLabel(element, lang)} reserve={false} />
          <GameIcon manifest={icons} group="ui" names={typeIcons(role)} size={4}
            title={typeLabel(role, lang)} reserve={false} />
          {star > 0 && <StarRating manifest={icons} star={star} size={3} />}
          <GameIcon manifest={icons} group="ui" names={typeIcons(faction)} size={4}
            title={typeLabel(faction, lang)} reserve={false} />
        </>
      )}
      start={kinds.length > 1 && kinds.map((k) => (
        <GameIcon key={k} manifest={icons} group="ui" name={KIND_ICON[k]}
          size={4} title={KIND_LABEL[k][lang]} opacity={0.9} reserve={false} />
      ))}
      end={(
        <>
          {favorite && <Badge colorScheme="pink" fontSize="0.65rem">♥</Badge>}
          {isPlayable(entry) && (
            // The card is a link, so the toggle has to keep the click.
            <Box as="button" w="20px" h="20px" display="inline-flex" alignItems="center" justifyContent="center"
              borderRadius="full" fontSize="0.65rem" fontWeight="700" aria-pressed={collected}
              title={t('collectionCollected')} aria-label={t('collectionCollected')}
              bg={collected ? 'accent.400' : 'blackAlpha.600'}
              color={collected ? 'gray.900' : 'whiteAlpha.500'}
              opacity={collected ? 1 : 0.6}
              _hover={{ opacity: 1, bg: collected ? 'accent.300' : 'blackAlpha.800', color: collected ? 'gray.900' : 'gray.100' }}
              onClick={(e: React.MouseEvent) => {
                e.preventDefault();
                e.stopPropagation();
                setCollected(entry.code, !collected);
              }}>
              ✓
            </Box>
          )}
        </>
      )}
      badges={roster ? <Badge colorScheme={roster.scheme} fontSize="0.65rem">{roster.label}</Badge> : undefined} />
  );
});
