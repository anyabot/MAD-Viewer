import { useEffect, useState } from 'react';
import { Seo, plainText, useBreadcrumbs } from '@/components/seo';
import { eventHref } from '@/lib/routes';
import { eventPaths, eventProps, type EventSeo } from '@/lib/pageProps';
import { resolveIcon } from '@/lib/icons';
import NextLink from '@/components/appLink';
import { useRouter } from 'next/router';
import {
  ChevronLeftIcon, ChevronRightIcon, Box, Button, Center, Flex, HStack, SimpleGrid, Spinner, Text,
  VStack, Wrap, WrapItem,
} from '@altterisk/game-hub/ui';
import {
  AttendancePanel, EventArt, EventTiming, ExchangePanel, PartnerChip, TimeControls, useNow, useServerTime,
} from '@/components/eventsBoard';
import EventBoxArt from '@/components/eventBoxArt';
import EventChibis from '@/components/eventChibis';
import EventUnits from '@/components/eventUnits';
import EventSideStories from '@/components/eventSideStories';
import {
  loadCharacters, loadEventArt, loadEvents, loadIcons, loadStoryIndex,
  type CharacterData, type EventArtIndex, type EventIndex, type IconManifest, type StoryIndex,
} from '@/lib/data';
import { remaining, sceneCount } from '@/lib/events';
import { gameText, useGameLang } from '@/lib/gameText';
import { useLang, useT } from '@/lib/i18n';
import { isFuture, useHideSpoilers } from '@/lib/spoilers';
import { StaticLinks } from '@/components/staticLinks';
import { useSpoilerGate } from '@/components/spoilers';

export const getStaticPaths = eventPaths;
export const getStaticProps = eventProps('en');

export default function EventPage({ seo }: { seo: EventSeo | null }) {
  const t = useT();
  const lang = useLang();
  const gameLang = useGameLang();
  const breadcrumbs = useBreadcrumbs();
  const router = useRouter();
  const id = typeof router.query.id === 'string' ? Number(router.query.id) : null;
  const [data, setData] = useState<EventIndex | null>(null);
  const [chars, setChars] = useState<CharacterData | null>(null);
  const [icons, setIcons] = useState<IconManifest | null>(null);
  const [eventArt, setEventArt] = useState<EventArtIndex | null>(null);
  const [story, setStory] = useState<StoryIndex | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [serverTime, setServerTime] = useServerTime();
  const now = useNow(30_000);

  useEffect(() => {
    loadEvents().then(setData).catch((e) => setError(String(e)));
    loadCharacters().then(setChars).catch(() => setChars(null));
    loadIcons().then(setIcons).catch(() => setIcons(null));
    loadEventArt().then(setEventArt).catch(() => setEventArt(null));
    loadStoryIndex().then(setStory).catch(() => setStory(null));
  }, []);

  const hideSpoilers = useHideSpoilers();
  const found = data?.events.find((e) => e.id === id);
  const gated = useSpoilerGate(data && router.isReady ? !!found && isFuture(found.start, now) : null, '/events');

  const seoName = found ? gameText(found.name, gameLang) : seo?.name;
  const head = (
    <Seo title={seoName} noindex={!seo} image={seo?.image}
      description={seoName ? plainText(`${t('seoDescEvent', { name: seoName })} ${seo?.desc ?? ''}`) : undefined}
      jsonLd={seo && id != null ? breadcrumbs([
        { name: 'MAD Viewer', path: '/' },
        { name: t('navStages'), path: '/stages/' },
        { name: seo.name, path: eventHref(id) },
      ]) : undefined} />
  );

  if (error) return <>{head}<Text color="red.400">{error}</Text></>;
  if (!data || !router.isReady || gated) {
    return (
      <>
        {head}
        <Center py={20}>
          <VStack><Spinner /><Text fontSize="sm" color="gray.500">{t('loading')}</Text></VStack>
        </Center>
        {seo && !gated && (
          <VStack align="stretch" spacing={2} className="mad-prerender-summary">
            <Text as="h1" fontSize="2xl" fontWeight="bold">{seo.name}</Text>
            {seo.desc && <Text fontSize="sm" color="gray.400">{seo.desc}</Text>}
            {seo.period && <Text fontSize="sm">{seo.period}</Text>}
            <StaticLinks links={seo.featured} />
            <StaticLinks links={seo.cast} />
          </VStack>
        )}
      </>
    );
  }
  const event = found;
  if (!event) return <Text color="gray.500">{t('noMatch')}</Text>;

  const name = gameText(event.name, gameLang);
  const pickups = event.pickups ?? [];
  const bonus = event.bonus ?? [];
  const cast = (event.cast ?? [])
    .filter((c) => !bonus.some((b) => b.code === c) && !pickups.includes(c)
      && chars?.characters[c]?.characterType === 1);
  const art = eventArt?.events[String(event.id)];
  const sideStories = story && Object.values(story.chapters).find((c) => c.kind === 'side' && c.event === event.id);
  const ghosted = art && sideStories && art.stickers.some((s) => sideStories.scenes.some((sc) => s.stories?.includes(sc.id)));
  const ordered = data.events.filter((e) => !hideSpoilers || !isFuture(e.start, now)).sort((a, b) => Date.parse(a.start) - Date.parse(b.start) || a.id - b.id);
  const at = ordered.findIndex((e) => e.id === event.id);
  const prev = ordered[at - 1];
  const next = ordered[at + 1];
  const boxDraws = event.exchange?.find((ex) => ex.kind === 'box')?.maxDraws;
  const stagesOpen = event.stagesEnd && now < Date.parse(event.stagesEnd) && now >= Date.parse(event.start);

  return (
    <VStack align="stretch" spacing={6}>
      {head}
      <Flex align="center" gap={2} wrap="wrap" fontSize="sm">
        <Text as={NextLink} href="/stages?mode=event" color="accent.300">{t('navStages')}</Text>
        <Text color="gray.600">/</Text>
        <Text color="gray.400">{name}</Text>
        <Box flex="1" />
        <TimeControls serverTime={serverTime} onChange={setServerTime} />
      </Flex>

      <Flex gap={2} wrap="wrap" justify="space-between">
        {prev ? (
          <Button as={NextLink} href={eventHref(prev.id)} size="sm" variant="ghost"
            leftIcon={<ChevronLeftIcon />} maxW="100%" whiteSpace="normal" textAlign="left">
            {gameText(prev.name, gameLang)}
          </Button>
        ) : <Box />}
        {next && (
          <Button as={NextLink} href={eventHref(next.id)} size="sm" variant="ghost"
            rightIcon={<ChevronRightIcon />} maxW="100%" whiteSpace="normal" textAlign="right" ml="auto">
            {gameText(next.name, gameLang)}
          </Button>
        )}
      </Flex>

      <Flex direction={{ base: 'column', md: 'row' }} gap={5}>
        <Box w={{ base: '100%', md: '360px' }} flexShrink={0}>
          <EventArt event={event} icons={icons} />
        </Box>
        <VStack align="stretch" spacing={2} minW={0} flex="1">
          <EventTiming event={event} now={now} serverTime={serverTime} />
          <Text as="h1" fontSize="2xl" fontWeight="bold">{name}</Text>
          {event.desc && (
            <Text fontSize="sm" color="gray.300" whiteSpace="pre-wrap">{gameText(event.desc, gameLang)}</Text>
          )}
          {event.accountDays && (
            <Text fontSize="xs" color="gray.500">{t('eventsAccountDays', { n: event.accountDays })}</Text>
          )}
          {stagesOpen && (
            <Text fontSize="xs" color="gray.500">
              {t('eventsStagesClose', { time: remaining(Date.parse(event.stagesEnd!) - now, lang) })}
            </Text>
          )}
          <HStack spacing={2} pt={2} wrap="wrap">
            {event.chapter && (
              <Button as={NextLink} href={`/story?chapter=${event.chapter}`} size="sm" colorScheme="accent">
                {t('eventsReadStory')} · {sceneCount(t, event.scenes ?? 0)}
              </Button>
            )}
            {event.stageGroup && (
              <Button as={NextLink} href={`/stages?group=${encodeURIComponent(event.stageGroup)}`}
                size="sm" variant="outline">
                {t('eventsStages')}
              </Button>
            )}
          </HStack>
        </VStack>
      </Flex>

      {art && art.chibis.length > 0 && <EventChibis art={art} />}

      {art && sideStories && ghosted && (
        <Box>
          <Text fontSize="lg" fontWeight="bold" mb={3}>{t('eventsSideStories')}</Text>
          <EventSideStories art={art} chapter={sideStories} />
        </Box>
      )}

      {(bonus.length > 0 || pickups.length > 0) && (
        <Box>
          <HStack spacing={3} mb={3} wrap="wrap" align="baseline">
            <Text fontSize="lg" fontWeight="bold">{t('eventsBonusUnits')}</Text>
            {bonus.length > 0 && (
              <Text fontSize="xs" color="gray.500">
                {t('eventsBonusNote', { max: data.bonusMax ?? 0 })}
              </Text>
            )}
          </HStack>
          <SimpleGrid columns={{ base: 1, sm: 2, lg: 4 }} spacing={2}>
            {(bonus.length ? bonus : pickups.map((code) => ({ code, rate: undefined }))).map((b) => (
              <PartnerChip key={b.code} code={b.code} chars={chars} icons={icons} gameLang={gameLang}
                pickup={pickups.includes(b.code)} rate={b.rate} />
            ))}
          </SimpleGrid>
        </Box>
      )}

      {cast.length > 0 && (
        <Box>
          <Text fontSize="lg" fontWeight="bold" mb={3}>{t('eventsCast')}</Text>
          <Wrap spacing={2}>
            {cast.map((code) => (
              <WrapItem key={code}>
                <PartnerChip code={code} chars={chars} icons={icons} gameLang={gameLang} />
              </WrapItem>
            ))}
          </Wrap>
        </Box>
      )}

      {art?.units?.length ? (
        <Box>
          <Text fontSize="lg" fontWeight="bold" mb={3}>{t('eventsUnits')}</Text>
          <EventUnits art={art} chars={chars} />
        </Box>
      ) : null}

      {event.songs?.length ? (
        <Box>
          <Text fontSize="lg" fontWeight="bold" mb={3}>{t('eventsSongs')}</Text>
          <SimpleGrid columns={{ base: 2, md: 4 }} spacing={3}>
            {event.songs.map((song) => {
              const title = gameText(song.name, gameLang);
              const art = resolveIcon(icons, 'song', [song.id]);
              return (
                <VStack key={song.id} align="stretch" spacing={1}>
                  {art && <Box as="img" src={art} alt={title} loading="lazy" w="100%" aspectRatio={1} borderRadius="md" />}
                  <Text fontSize="sm">{title}</Text>
                </VStack>
              );
            })}
          </SimpleGrid>
        </Box>
      ) : null}

      {event.attendance && (
        <AttendancePanel attendance={event.attendance} refs={data.refs} icons={icons} gameLang={gameLang} />
      )}

      {event.exchange && (
        <ExchangePanel exchange={event.exchange} refs={data.refs} icons={icons} gameLang={gameLang}
          boxArt={art && art.rigs.length > 0
            ? <EventBoxArt art={art} maxDraws={boxDraws} /> : undefined} />
      )}
    </VStack>
  );
}
