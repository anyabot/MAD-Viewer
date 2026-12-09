import { useEffect, useMemo, useRef, useState } from 'react';
import { Box, Button, Checkbox, Flex, Input, Select, Text, Wrap, WrapItem } from '@altterisk/game-hub/ui';
import {
  copyText, FilterChip, LoadState, PageHeader, TierBoard, moveTierItem, placedTierItems, tierListImage, type TierRow,
} from '@altterisk/game-hub';
import { saveBlob } from '@altterisk/game-hub/persist';
import { Seo } from '@/components/seo';
import { GameIcon } from '@/components/gameIcon';
import { characterName, isPlayable, typeLabel } from '@/lib/characters';
import { resolveIcon, thumbUrl } from '@/lib/icons';
import { useLang, useT, type Lang } from '@/lib/i18n';
import { loadCharacters, loadIcons, type CharacterData, type CharacterEntry, type IconManifest } from '@/lib/data';
import { useSpoilerUnit } from '@/lib/spoilers';
import {
  TIER_LIST_NAME_MAX, newTierList, readTierCode, tierShareCode, useTiers, type TierListDoc,
} from '@/lib/tierStore';

// Story-only characters have just their dialogue thumbnail.
const charIcon = (icons: IconManifest | null, e: CharacterEntry | undefined) =>
  resolveIcon(icons, 'char', [e?.iconPath, e ? `Icon_${e.code}` : null])
  ?? (e ? resolveIcon(icons, 'skin', [`Thumbnail_Icon_ST_${e.code}`, `Thumbnail_ST_${e.code}`]) : null);

const fileName = (name: string) => `${name.replace(/[\\/:*?"<>|]+/g, '_') || 'tier-list'}.png`;

export default function TiersPage() {
  const t = useT();
  return <><Seo title={t('navTiers')} description={t('seoDescTiers')} /><TiersContent /></>;
}

function TiersContent() {
  const t = useT();
  const lang = useLang();
  const [chars, setChars] = useState<CharacterData | null>(null);
  const [icons, setIcons] = useState<IconManifest | null>(null);
  const [error, setError] = useState<string | null>(null);
  const ready = useTiers((s) => s.ready);
  const lists = useTiers((s) => s.lists);
  const active = useTiers((s) => s.active);
  const setLists = useTiers((s) => s.setLists);
  const npcs = useTiers((s) => s.npcs);
  const spoilerUnit = useSpoilerUnit();

  useEffect(() => {
    loadCharacters().then(setChars).catch((e) => setError(String(e)));
    loadIcons().then(setIcons).catch(() => setIcons(null));
  }, []);
  useEffect(() => {
    if (ready && !lists.length) setLists([newTierList()]);
  }, [ready, lists.length, setLists]);

  // Playable characters first, then NPCs that have an icon.
  const roster = useMemo(() => {
    if (!chars) return [];
    const byName = (a: CharacterEntry, b: CharacterEntry) => characterName(a, lang).localeCompare(characterName(b, lang));
    const shown = Object.values(chars.characters).filter((e) => !e.unreleased && !spoilerUnit(e.code));
    return [
      ...shown.filter(isPlayable).sort(byName),
      ...(npcs ? shown.filter((e) => !isPlayable(e) && charIcon(icons, e)).sort(byName) : []),
    ];
  }, [chars, icons, lang, npcs, spoilerUnit]);
  const shownIds = useMemo(() => new Set(roster.map((e) => e.code)), [roster]);

  const list = lists.find((l) => l.id === active) ?? lists[0];
  if (error || !chars || !list) {
    return <LoadState loading={!error} error={error} labels={{ loading: t('loading'), error }} />;
  }
  return (
    <Flex direction="column" gap={4}>
      <PageHeader title={t('navTiers')} />
      <ListBar chars={chars} icons={icons} lang={lang} list={list} shownIds={shownIds} />
      <Board key={list.id} chars={chars} icons={icons} lang={lang} list={list} roster={roster} shownIds={shownIds} />
    </Flex>
  );
}

function useStatus(): [string, (text: string) => void] {
  const [status, setStatus] = useState('');
  const timer = useRef<number>();
  useEffect(() => () => window.clearTimeout(timer.current), []);
  return [status, (text: string) => {
    setStatus(text);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setStatus(''), 2500);
  }];
}

function ListBar({ chars, icons, lang, list, shownIds }: {
  chars: CharacterData; icons: IconManifest | null; lang: Lang; list: TierListDoc; shownIds: Set<string>;
}) {
  const t = useT();
  const lists = useTiers((s) => s.lists);
  const setLists = useTiers((s) => s.setLists);
  const setActive = useTiers((s) => s.setActive);
  const updateList = useTiers((s) => s.updateList);
  const names = useTiers((s) => s.names);
  const setNames = useTiers((s) => s.setNames);
  const npcs = useTiers((s) => s.npcs);
  const setNpcs = useTiers((s) => s.setNpcs);
  const [status, flash] = useStatus();
  const [busy, setBusy] = useState(false);
  const [code, setCode] = useState('');
  const [importFailed, setImportFailed] = useState(false);
  const nameOf = (l: TierListDoc) => l.name || t('tierListName', { n: lists.indexOf(l) + 1 });
  const name = nameOf(list);

  const add = (doc: TierListDoc) => setLists([...lists, doc], doc.id);
  const saveImage = async () => {
    setBusy(true);
    const blob = await tierListImage({
      title: name,
      footer: 'MAD Viewer',
      names,
      rows: list.rows.map((r) => ({
        label: r.label,
        color: r.color,
        items: r.items.filter((c) => shownIds.has(c)).map((c) => ({
          src: charIcon(icons, chars.characters[c]), label: characterName(chars.characters[c], lang),
        })),
      })),
    });
    setBusy(false);
    if (blob) saveBlob(blob, fileName(name));
  };
  const copyCode = async () => flash(t(await copyText(await tierShareCode(list)) ? 'partyCodeCopied' : 'partyCodeFailed'));
  const runImport = async () => {
    const doc = await readTierCode(code, (c) => !!chars.characters[c]);
    if (!doc) {
      setImportFailed(true);
      return;
    }
    setImportFailed(false);
    setCode('');
    if (doc.rows.some((r) => r.items.some((c) => !isPlayable(chars.characters[c])))) setNpcs(true);
    add(doc);
  };
  const unrankAll = () => {
    if (window.confirm(t('tierUnrankConfirm', { name }))) updateList(list.id, { rows: list.rows.map((r) => ({ ...r, items: [] })) });
  };
  const remove = () => {
    if (!window.confirm(t('partyDeleteConfirm', { name }))) return;
    const rest = lists.filter((l) => l.id !== list.id);
    setLists(rest, rest[0]?.id ?? null);
  };

  return (
    <Flex direction="column" gap={2}>
      <Flex wrap="wrap" gap={2} align="center">
        <Flex gap={2} align="center" flex={{ base: '1 1 100%', md: '0 1 auto' }} minW={0}>
          <Select size="sm" w="auto" flex={{ base: '1', md: '0 1 auto' }} minW={0} aria-label={t('tierList')} value={list.id}
            onChange={(e) => setActive(e.target.value)}>
            {lists.map((l) => <option key={l.id} value={l.id}>{nameOf(l)}</option>)}
          </Select>
          <Button size="sm" variant="outline" flexShrink={0} onClick={() => add(newTierList())}>{t('tierNewList')}</Button>
        </Flex>
        <Input size="sm" maxW={{ base: '100%', md: '16rem' }} value={list.name} maxLength={TIER_LIST_NAME_MAX}
          aria-label={t('tierListNamePlaceholder')} placeholder={name}
          onChange={(e) => updateList(list.id, { name: e.target.value })} />
      </Flex>
      <Wrap spacing={1} align="center">
        <WrapItem><Button size="xs" variant="outline" isLoading={busy} onClick={saveImage}>{t('partySaveImage')}</Button></WrapItem>
        <WrapItem><Button size="xs" variant="outline" onClick={copyCode}>{t('partyCopyCode')}</Button></WrapItem>
        <WrapItem>
          <Button size="xs" variant="outline"
            onClick={() => add({ ...list, id: newTierList().id, name: `${name} (2)`.slice(0, TIER_LIST_NAME_MAX) })}>
            {t('partyDuplicate')}
          </Button>
        </WrapItem>
        <WrapItem><Button size="xs" variant="outline" onClick={unrankAll}>{t('tierUnrankAll')}</Button></WrapItem>
        <WrapItem><Button size="xs" variant="outline" colorScheme="red" onClick={remove}>{t('partyDelete')}</Button></WrapItem>
        <WrapItem>
          <Checkbox size="sm" px={1} isChecked={names} onChange={(e) => setNames(e.target.checked)}>{t('tierShowNames')}</Checkbox>
        </WrapItem>
        <WrapItem>
          <Checkbox size="sm" px={1} isChecked={npcs} onChange={(e) => setNpcs(e.target.checked)}>{t('includeNpcs')}</Checkbox>
        </WrapItem>
        {status && <WrapItem><Text fontSize="xs" color="green.300">{status}</Text></WrapItem>}
      </Wrap>
      <Flex wrap="wrap" gap={2} align="center">
        <Input size="sm" flex={{ base: '1', md: '0 1 22rem' }} minW={0} value={code} fontFamily="mono"
          aria-label={t('tierImportPlaceholder')} placeholder={t('tierImportPlaceholder')}
          onChange={(e) => { setCode(e.target.value); setImportFailed(false); }}
          onKeyDown={(e) => { if (e.key === 'Enter') void runImport(); }} />
        <Button size="sm" variant="outline" isDisabled={!code.trim()} onClick={() => void runImport()}>{t('partyImport')}</Button>
        {importFailed && <Text fontSize="xs" color="red.300">{t('partyImportFailed')}</Text>}
      </Flex>
    </Flex>
  );
}

function Board({ chars, icons, lang, list, roster, shownIds }: {
  chars: CharacterData; icons: IconManifest | null; lang: Lang; list: TierListDoc; roster: CharacterEntry[]; shownIds: Set<string>;
}) {
  const t = useT();
  const updateList = useTiers((s) => s.updateList);
  const names = useTiers((s) => s.names);
  const [query, setQuery] = useState('');
  const [attribute, setAttribute] = useState<number | null>(null);
  const [role, setRole] = useState<number | null>(null);

  const rows = useMemo(() => list.rows.map((r) => ({ ...r, items: r.items.filter((c) => shownIds.has(c)) })), [list.rows, shownIds]);
  const placed = placedTierItems(list.rows);
  const q = query.trim().toLowerCase();
  const pool = roster
    .filter((e) => !placed.has(e.code)
      && (attribute == null || e.attributeType === attribute)
      && (role == null || e.roleType === role)
      && (!q || [e.name, e.nameEn, characterName(e, lang), e.code].some((s) => s?.toLowerCase().includes(q))))
    .map((e) => e.code);
  const typesIn = (table: Record<string, { icon?: string | null; color?: string | null }>, key: 'attributeType' | 'roleType') =>
    Object.entries(table).filter(([id]) => roster.some((e) => String(e[key]) === id));

  const setRows = (next: TierRow[]) => updateList(list.id, { rows: next });
  // A hidden (spoiler or NPC) unit keeps its place: positions count only what the board shows.
  const onMove = (id: string, row: string | null, index: number) => {
    const target = row === null ? undefined : list.rows.find((r) => r.id === row);
    const shown = target?.items.filter((c) => c !== id && shownIds.has(c)) ?? [];
    const before = shown[index];
    const full = target?.items.filter((c) => c !== id) ?? [];
    setRows(moveTierItem(list.rows, id, row, before === undefined ? full.length : full.indexOf(before)));
  };
  const onRowsChange = (next: TierRow[]) => {
    const hidden = new Map(list.rows.map((r) => [r.id, r.items.filter((c) => !shownIds.has(c))]));
    setRows(next.map((r) => ({ ...r, items: [...r.items, ...(hidden.get(r.id) ?? [])] })));
  };

  const chip = (active: boolean, onClick: () => void, key: string, icon: string | null | undefined, tint: string | null | undefined, label: string) => (
    <WrapItem key={key}>
      <FilterChip active={active} onClick={onClick}>
        <Flex as="span" gap={1} align="center">
          <GameIcon manifest={icons} group="ui" name={icon} size={4} tint={tint} reserve={false} />
          <Text as="span">{label}</Text>
        </Flex>
      </FilterChip>
    </WrapItem>
  );

  return (
    <TierBoard
      rows={rows}
      pool={pool}
      itemLabel={(c) => characterName(chars.characters[c], lang) || c}
      renderItem={(c) => {
        const src = charIcon(icons, chars.characters[c]);
        if (src) return <img src={thumbUrl(src)} alt="" loading="lazy" />;
        return names ? null : <Box as="span" fontSize="0.6rem" p={1} noOfLines={3}>{characterName(chars.characters[c], lang) || c}</Box>;
      }}
      onMove={onMove}
      onRowsChange={onRowsChange}
      showNames={names}
      poolTools={(
        <Flex direction="column" gap={2}>
          <Input size="sm" maxW={{ base: '100%', md: '18rem' }} value={query} placeholder={t('search')} aria-label={t('search')}
            onChange={(e) => setQuery(e.target.value)} />
          <Wrap spacing={1}>
            {typesIn(chars.types.attribute, 'attributeType').map(([id, type]) => chip(attribute === Number(id),
              () => setAttribute(attribute === Number(id) ? null : Number(id)), `a${id}`, type.icon, type.color,
              typeLabel(chars.types.attribute[id], lang)))}
            {typesIn(chars.types.role, 'roleType').map(([id, type]) => chip(role === Number(id),
              () => setRole(role === Number(id) ? null : Number(id)), `r${id}`, type.icon, null,
              typeLabel(chars.types.role[id], lang)))}
          </Wrap>
        </Flex>
      )}
      labels={{
        hint: t('tierHint'), unranked: t('tierUnranked'), empty: t('tierEmpty'), editRows: t('tierEditRows'),
        doneEditing: t('tierDone'), addRow: t('tierAddRow'), rowName: t('tierRowName'), rowColor: t('tierRowColor'),
        moveUp: t('tierMoveUp'), moveDown: t('tierMoveDown'), removeRow: t('tierRemoveRow'),
        removeConfirm: (name, n) => t('tierRemoveConfirm', { name, n }),
        selected: (name) => t('tierSelected', { name }),
        moveHere: (name) => t('tierMoveHere', { name }),
      }}
    />
  );
}
