import { useEffect, useMemo, useState } from 'react';
import {
  Box, Button, ButtonGroup, Flex, Select, Spinner, Text, VStack, Wrap, WrapItem,
} from '@altterisk/game-hub/ui';

import ChibiSticker from '@/components/chibiSticker';
import EventBoxArt from '@/components/eventBoxArt';
import EventChibis from '@/components/eventChibis';
import EventUnits from '@/components/eventUnits';
import { HubArtView } from '@/components/hubArt';
import SdViewer from '@/components/sdViewer';
import { eventArchiveUrls } from '@/lib/cdn';
import { characterName } from '@/lib/characters';
import {
  loadCharacters, loadEventArt, loadEvents, loadSdIndex, loadSdNpcIndex,
  type CharacterData, type EventArt, type EventArtIndex, type EventIndex, type HubArt, type SdCharacter,
  type SdIndex, type SdNpc,
} from '@/lib/data';
import { gameText, useGameLang } from '@/lib/gameText';
import { useLang, useT } from '@/lib/i18n';
import { loadArchive, urlFor } from '@/lib/skinArchive';
import { isFuture, useSpoilerFilter, useSpoilerUnit } from '@/lib/spoilers';

type Group = 'playable' | 'npc';

function npcCharacter(npc: SdNpc, name: string): SdCharacter {
  const idle = npc.animations.includes('00_idle') ? '00_idle' : null;
  return {
    ...npc, name, ppu: npc.ppu ?? null, defaultAnimation: npc.defaultAnimation ?? idle,
    loop: npc.loop ?? null, cutin: null,
  };
}

export function ChibiGallery() {
  const t = useT();
  const lang = useLang();
  const hidden = useSpoilerUnit();
  const [sd, setSd] = useState<SdIndex | null>(null);
  const [npc, setNpc] = useState<Record<string, SdNpc> | null>(null);
  const [chars, setChars] = useState<CharacterData | null>(null);
  const [group, setGroup] = useState<Group>('playable');
  const [code, setCode] = useState('');

  useEffect(() => {
    loadSdIndex().then(setSd).catch(() => setSd({ characters: {} } as SdIndex));
    loadSdNpcIndex().then((d) => setNpc(d.characters)).catch(() => setNpc({}));
    loadCharacters().then(setChars).catch(() => setChars(null));
  }, []);

  const name = (c: string) => {
    const entry = chars?.characters[c];
    return entry ? characterName(entry, lang) : c;
  };
  const codes = useMemo(() => Object.keys((group === 'playable' ? sd?.characters : npc) ?? {})
    .filter((c) => !hidden(c)).sort(), [group, sd, npc, hidden]);
  const current = codes.includes(code) ? code : codes[0];
  const character = !current ? null : group === 'playable'
    ? sd?.characters[current] ?? null
    : npc?.[current] ? npcCharacter(npc[current], name(current)) : null;

  if (!sd || !npc) return <Spinner />;
  return (
    <VStack align="stretch" spacing={3}>
      <Flex gap={2} wrap="wrap" align="center">
        <ButtonGroup size="sm" isAttached variant="outline">
          <Button isActive={group === 'playable'} onClick={() => setGroup('playable')}>{t('chibiPlayable')}</Button>
          <Button isActive={group === 'npc'} onClick={() => setGroup('npc')}>{t('chibiNpc')}</Button>
        </ButtonGroup>
        <Select size="sm" maxW={{ base: '100%', sm: '22rem' }} value={current ?? ''}
          onChange={(e) => setCode(e.target.value)}>
          {codes.map((c) => <option key={c} value={c}>{name(c) === c ? c : `${name(c)} (${c})`}</option>)}
        </Select>
      </Flex>
      {character && <SdViewer key={character.archive} character={character} />}
    </VStack>
  );
}

function EventStickerGrid({ art }: { art: EventArt }) {
  const [urls, setUrls] = useState<Record<string, string> | null>(null);
  useEffect(() => {
    let live = true;
    loadArchive(`event:${art.key}`, () => eventArchiveUrls(art.key)).then((files) => {
      if (live) {
        setUrls(Object.fromEntries(art.stickers.map((s) => [s.sprite, urlFor(`event:${art.key}`, files, `${s.sprite}.png`)])));
      }
    }).catch(() => setUrls(null));
    return () => { live = false; };
  }, [art]);
  if (!urls) return null;
  return (
    <Wrap spacing={2}>
      {art.stickers.map((s) => (
        <WrapItem key={s.name} borderRadius="md" bg="whiteAlpha.50">
          <ChibiSticker sticker={s} src={urls[s.sprite]} size={112} />
        </WrapItem>
      ))}
    </Wrap>
  );
}

type Entry =
  | { id: string; label: string; start?: string; kind: 'event'; art: EventArt; maxDraws?: number }
  | { id: string; label: string; start?: string; kind: 'hub'; art: HubArt };

export function EventChibiGallery() {
  const t = useT();
  const gameLang = useGameLang();
  const { hide, facts } = useSpoilerFilter();
  const [art, setArt] = useState<EventArtIndex | null>(null);
  const [events, setEvents] = useState<EventIndex | null>(null);
  const [chars, setChars] = useState<CharacterData | null>(null);
  const [pick, setPick] = useState('');

  useEffect(() => {
    loadEventArt().then(setArt).catch(() => setArt({ events: {} }));
    loadEvents().then(setEvents).catch(() => setEvents(null));
    loadCharacters().then(setChars).catch(() => setChars(null));
  }, []);

  const entries = useMemo(() => {
    if (!art) return [];
    const list: Entry[] = [];
    for (const [id, entry] of Object.entries(art.events)) {
      if (hide && (!facts || facts.events.has(Number(id)))) continue;
      if (!entry.chibis.length && !entry.rigs.length && !entry.units?.length && !entry.stickers.length) continue;
      const event = events?.events.find((e) => e.id === Number(id));
      list.push({
        id: `event:${id}`, kind: 'event', art: entry, start: event?.start,
        label: event ? gameText(event.name, gameLang) : id,
        maxDraws: event?.exchange?.find((ex) => ex.kind === 'box')?.maxDraws,
      });
    }
    for (const [stem, entry] of Object.entries(art.hub ?? {})) {
      const start = entry.mission?.open?.start;
      if (hide && start && isFuture(start)) continue;
      const label = entry.mission ? gameText(entry.mission.name, gameLang) : t('hubAttendance');
      list.push({ id: `hub:${stem}`, kind: 'hub', art: entry, start, label });
    }
    return list.sort((a, b) => (b.start ? Date.parse(b.start) : 0) - (a.start ? Date.parse(a.start) : 0));
  }, [art, events, hide, facts, gameLang, t]);

  const current = entries.find((e) => e.id === pick) ?? entries[0];
  if (!art) return <Spinner />;
  if (!current) return null;
  return (
    <VStack align="stretch" spacing={4}>
      <Select size="sm" maxW={{ base: '100%', sm: '26rem' }} value={current.id} onChange={(e) => setPick(e.target.value)}>
        {entries.map((e) => <option key={e.id} value={e.id}>{e.label}</option>)}
      </Select>
      {current.kind === 'hub' ? <HubArtView key={current.id} art={current.art} /> : (
        <VStack key={current.id} align="stretch" spacing={4}>
          {current.art.chibis.length > 0 && <EventChibis art={current.art} />}
          {current.art.rigs.length > 0 && <EventBoxArt art={current.art} maxDraws={current.maxDraws} />}
          {current.art.units?.length ? (
            <Box>
              <Text fontSize="sm" fontWeight="bold" color="gray.400" mb={2}>{t('eventsUnits')}</Text>
              <EventUnits art={current.art} chars={chars} />
            </Box>
          ) : null}
          {current.art.stickers.length > 0 && <EventStickerGrid art={current.art} />}
        </VStack>
      )}
    </VStack>
  );
}
