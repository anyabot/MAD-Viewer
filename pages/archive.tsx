import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/router';
import { Seo } from '@/components/seo';
import NextLink from '@/components/appLink';
import {
  Badge, Box, Button, ButtonGroup, Center, Flex, HStack, SimpleGrid, Spinner, Text, VStack, Wrap,
  WrapItem,
} from '@altterisk/game-hub/ui';
import { PartnerChip, TimeControls, useNow, useServerTime } from '@/components/eventsBoard';
import { ArtBox } from '@/components/artBox';
import { GameIcon } from '@/components/gameIcon';
import { ItemIcon } from '@/components/itemIcon';
import {
  loadArchive, loadCharacters, loadIcons, loadStages,
  type ArchiveIndex, type CharacterData, type IconManifest, type StageData,
} from '@/lib/data';
import { formatMoment, remaining, zoneLabel } from '@/lib/events';
import { gameName, gameText, useGameLang } from '@/lib/gameText';
import { pick, useLang, useT, type Localized } from '@/lib/i18n';
import { isFuture, useHideSpoilers } from '@/lib/spoilers';
import { useSpoilerGate } from '@/components/spoilers';
import { hasIcon } from '@/lib/icons';
import { itemHref } from '@/lib/items';
import { DROP_ICON_GROUPS, enemyCodes, levelRange } from '@/lib/stages';
import { characterHref } from '@/lib/routes';

const TAG_LABEL: Record<string, Localized> = {
  BURST: { en: 'Burst', ko: '버스트', ja: 'バースト', zh: '爆发' },
  SHIELD: { en: 'Shield', ko: '보호막', ja: 'シールド', zh: '护盾' },
  HEAL: { en: 'Heal', ko: '회복', ja: '回復', zh: '治疗' },
  NORMAL_ATTACK: { en: 'Normal attack', ko: '일반 공격', ja: '通常攻撃', zh: '普通攻击' },
  SKILL_2: { en: 'Skill 2', ko: '스킬 2', ja: 'スキル2', zh: '技能2' },
  DEFENSE: { en: 'Defense', ko: '방어', ja: '防御', zh: '防御' },
  BURN: { en: 'Burn', ko: '화상', ja: '火傷', zh: '灼烧' },
  CRITICAL: { en: 'Critical', ko: '치명타', ja: '会心', zh: '暴击' },
  STUN: { en: 'Stun', ko: '기절', ja: 'スタン', zh: '眩晕' },
  POISON: { en: 'Poison', ko: '중독', ja: '毒', zh: '中毒' },
  CHARM: { en: 'Charm', ko: '매혹', ja: '魅了', zh: '魅惑' },
  SILENCE: { en: 'Silence', ko: '침묵', ja: '沈黙', zh: '沉默' },
  ATTACK: { en: 'Attack', ko: '공격', ja: '攻撃', zh: '攻击' },
};

export default function ArchivePage() {
  const t = useT();
  return <><Seo title={t('archiveTitle')} description={t('seoDescArchive')} /><ArchiveContent /></>;
}

function ArchiveContent() {
  const t = useT();
  const lang = useLang();
  const gameLang = useGameLang();
  const [data, setData] = useState<ArchiveIndex | null>(null);
  const [stages, setStages] = useState<StageData | null>(null);
  const [chars, setChars] = useState<CharacterData | null>(null);
  const [icons, setIcons] = useState<IconManifest | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [difficulty, setDifficulty] = useState(1);
  const [serverTime, setServerTime] = useServerTime();
  const now = useNow(30_000);
  const hideSpoilers = useHideSpoilers();
  const router = useRouter();

  useEffect(() => {
    loadArchive().then(setData).catch((e) => setError(String(e)));
    loadStages().then(setStages).catch(() => setStages(null));
    loadCharacters().then(setChars).catch(() => setChars(null));
    loadIcons().then(setIcons).catch(() => setIcons(null));
  }, []);

  const season = data?.seasons.find((s) => String(s.id) === router.query.season)
    ?? data?.seasons.find((s) => s.open && now <= Date.parse(s.open.end)
      && !(hideSpoilers && isFuture(s.open.start, now)))
    ?? data?.seasons[data.seasons.length - 1];
  const path = season?.difficulties.find((d) => d.difficulty === difficulty) ?? season?.difficulties[0];
  const poolOrder = useMemo(() => [...new Set((season?.difficulties ?? [])
    .flatMap((d) => d.nodes.flatMap((n) => n.pools ?? [])))]
    .sort((a, b) => Number(a) - Number(b)), [season]);

  const gated = useSpoilerGate(data ? isFuture(season?.open?.start, now) : null, '/stages');

  if (error) return <Text color="red.400">{error}</Text>;
  if (!data || !season || gated) {
    return (
      <Center py={20}>
        <VStack><Spinner /><Text fontSize="sm" color="gray.500">{t('loading')}</Text></VStack>
      </Center>
    );
  }
  const title = gameText(data.title, gameLang) || t('archiveTitle');
  const open = season.open;
  const running = open && now >= Date.parse(open.start) && now <= Date.parse(open.end);

  return (
    <VStack align="stretch" spacing={6}>
      <Seo title={title} description={t('seoDescArchive')} />
      <Flex align="center" gap={2} wrap="wrap" fontSize="sm">
        <Text as={NextLink} href="/stages?mode=ascent" color="accent.300">{t('navStages')}</Text>
        <Text color="gray.500">/</Text>
        <Text color="gray.400">{title}</Text>
        <Box flex="1" />
        <TimeControls serverTime={serverTime} onChange={setServerTime} />
      </Flex>

      <Flex direction={{ base: 'column', md: 'row' }} gap={5}>
        <ArtBox manifest={icons} w={{ base: '100%', md: '360px' }}
          sources={[['banner', 'Ascent_Infinity'], ['banner', 'Thumbnail_PastStory_Content_ArchiveAscent']]} />
        <VStack align="stretch" spacing={2} minW={0} flex="1">
          <Wrap spacing={1.5} align="center">
            {running && <WrapItem><Badge colorScheme="pink" variant="solid">{t('stageLive')}</Badge></WrapItem>}
            {running && open && (
              <WrapItem>
                <Text fontSize="xs" color="gray.300">
                  {t('eventsEndsIn', { time: remaining(Date.parse(open.end) - now, lang) })}
                </Text>
              </WrapItem>
            )}
            {open && (
              <WrapItem>
                <Badge colorScheme="blue" textTransform="none" fontWeight="normal">
                  {formatMoment(open.start, lang, serverTime)} – {formatMoment(open.end, lang, serverTime)} {zoneLabel(serverTime)}
                </Badge>
              </WrapItem>
            )}
          </Wrap>
          <Text as="h1" fontSize="2xl" fontWeight="bold">{title} · {t('archiveSeason', { n: season.id })}</Text>
          <Text fontSize="sm" color="gray.400">{t('archiveStartCount', { n: season.startCount })}</Text>
          <Wrap spacing={2} pt={1}>
            {([
              ['archiveMinStar', season.minimum.star], ['archiveMinLevel', season.minimum.level],
              ['archiveMinNormal', season.minimum.normalSkill], ['archiveMinBurst', season.minimum.burstSkill],
              ['archiveMinTier', season.minimum.equipmentTier],
            ] as const).map(([key, n]) => (
              <WrapItem key={key}><Badge textTransform="none" fontSize="xs">{t(key, { n })}</Badge></WrapItem>
            ))}
          </Wrap>
        </VStack>
      </Flex>

      <Box>
        <Text fontSize="lg" fontWeight="bold" mb={3}>{t('archiveSupport')}</Text>
        <Wrap spacing={2}>
          {season.support.map((code) => (
            <WrapItem key={code}><PartnerChip code={code} chars={chars} icons={icons} gameLang={gameLang} /></WrapItem>
          ))}
        </Wrap>
      </Box>

      <Box>
        <Text fontSize="lg" fontWeight="bold" mb={3}>{t('archiveScores')}</Text>
        <Wrap spacing={2}>
          {season.scores.map((tier) => (
            <WrapItem key={tier.score}>
              <VStack spacing={1} p={2} borderRadius="md" bg="whiteAlpha.50" minW="80px">
                <Text fontSize="xs" fontFamily="mono">{tier.score.toLocaleString()}</Text>
                <HStack spacing={1}>
                  {tier.rewards.map((r, i) => {
                    const entry = r.ref ? data.refs[r.ref] : null;
                    const group = DROP_ICON_GROUPS.find((g) => hasIcon(icons, g, entry?.icon)) ?? 'item';
                    return (
                      <ItemIcon key={i} manifest={icons} group={group} name={entry?.icon} grade={entry?.grade}
                        size={10} count={r.amount?.[0]} href={r.ref ? itemHref(r.ref) : undefined}
                        title={entry ? gameText(entry.name, gameLang) : r.type} />
                    );
                  })}
                </HStack>
              </VStack>
            </WrapItem>
          ))}
        </Wrap>
      </Box>

      <Box>
        <HStack spacing={3} mb={3} wrap="wrap">
          <Text fontSize="lg" fontWeight="bold">{t('archivePath')}</Text>
          <ButtonGroup size="xs" isAttached variant="outline">
            {season.difficulties.map((d) => (
              <Button key={d.difficulty} isActive={d.difficulty === (path?.difficulty ?? 1)}
                onClick={() => setDifficulty(d.difficulty)}>{t('archiveDifficulty', { n: d.difficulty })}</Button>
            ))}
          </ButtonGroup>
        </HStack>
        <SimpleGrid columns={{ base: 1, sm: 2, lg: 4 }} spacing={2}>
          {path?.nodes.map((node) => {
            if (node.type === 'augment') {
              return (
                <HStack key={node.order} p={2} borderRadius="md" borderWidth="1px" borderColor="purple.400"
                  borderStyle="dashed" spacing={2} wrap="wrap" minW={0}>
                  <Text fontSize="xs" color="gray.500" w="1.5rem">{node.order}</Text>
                  <Text fontSize="sm" fontWeight="bold">{t('archivePick')}</Text>
                  {(node.pools ?? []).map((p) => (
                    <Badge key={p} colorScheme="purple" textTransform="none">{t('archivePool', { n: p })}</Badge>
                  ))}
                </HStack>
              );
            }
            const key = node.groups?.[0];
            const list = key && stages ? stages.stages.filter((s) => s.group === key) : [];
            const enemies = [...new Set(list.flatMap((s) => enemyCodes(s)))].slice(0, 6);
            const levels = list.map(levelRange).filter((r): r is [number, number] => !!r);
            return (
              <HStack key={node.order} as={NextLink} href={`/stages?group=${encodeURIComponent(key ?? '')}`}
                p={2} borderRadius="md" borderWidth="1px" borderColor="whiteAlpha.200" spacing={2}
                _hover={{ borderColor: 'accent.400' }} minW={0}>
                <Text fontSize="xs" color="gray.500" w="1.5rem">{node.order}</Text>
                <Box minW={0} flex="1">
                  <Text fontSize="sm" fontWeight="bold">
                    {t('archiveBattle')} · {t('stageCount', { n: list.length })}
                  </Text>
                  {levels.length > 0 && (
                    <Text fontSize="xs" color="gray.500">
                      {t('stageLevelRange', { from: Math.min(...levels.map((l) => l[0])), to: Math.max(...levels.map((l) => l[1])) })}
                    </Text>
                  )}
                </Box>
                <HStack spacing={-1.5}>
                  {enemies.map((code) => (
                    <GameIcon key={code} manifest={icons} group="char"
                      names={[stages?.enemies[code]?.iconPath, `Icon_${code}`]} size={6} borderRadius="full" />
                  ))}
                </HStack>
              </HStack>
            );
          })}
        </SimpleGrid>
      </Box>

      <Box>
        <Text fontSize="lg" fontWeight="bold" mb={3}>{t('archivePacks')}</Text>
        <VStack align="stretch" spacing={4}>
          {poolOrder.map((pool) => (
            <Box key={pool}>
              <Text fontSize="sm" fontWeight="bold" color="gray.400" mb={2}>
                {t('archivePool', { n: pool })} · {data.pools[pool].length}
              </Text>
              <SimpleGrid columns={{ base: 1, md: 2, xl: 3 }} spacing={2}>
                {data.pools[pool].map((id) => {
                  const a = data.augments[String(id)];
                  if (!a) return null;
                  return (
                    <Flex key={id} gap={3} p={2} borderRadius="md" bg="whiteAlpha.50" align="start">
                      <Box position="relative" flexShrink={0}>
                        <GameIcon manifest={icons} group="archive" name={a.icon} size={10} />
                        <GameIcon manifest={icons} group="archive" name={a.trigger} size={5}
                          position="absolute" right="-6px" bottom="-6px" reserve={false} />
                      </Box>
                      <Box minW={0}>
                        <HStack spacing={1.5} wrap="wrap">
                          <Text fontSize="sm" fontWeight="bold">{gameText(a.name, gameLang)}</Text>
                          {a.rarity === 'rare' && <Badge colorScheme="accent" fontSize="0.65rem">{t('gradeRare')}</Badge>}
                          {a.joinCode && (
                            <Badge as={NextLink} href={characterHref(a.joinCode)} textTransform="none" fontSize="0.65rem">
                              {gameName(chars?.characters[a.joinCode]?.name, chars?.characters[a.joinCode]?.nameEn, gameLang) || a.joinCode}
                            </Badge>
                          )}
                        </HStack>
                        <Text fontSize="xs" color="gray.300" whiteSpace="pre-wrap">{gameText(a.desc, gameLang)}</Text>
                        {a.tags && (
                          <Text fontSize="2xs" color="gray.500" mt={0.5}>{a.tags.map((tag) => (TAG_LABEL[tag] ? pick(TAG_LABEL[tag], lang)
                            : gameName(chars?.characters[tag]?.name, chars?.characters[tag]?.nameEn, gameLang) || tag)).join(' · ')}</Text>
                        )}
                      </Box>
                    </Flex>
                  );
                })}
              </SimpleGrid>
            </Box>
          ))}
        </VStack>
      </Box>
    </VStack>
  );
}
