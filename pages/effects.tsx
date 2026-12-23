// Finds a unit by what its skills do, rather than by what the roster says it is.
import { textMatch } from '@altterisk/game-hub/filters';
import { useEffect, useMemo, useState } from 'react';
import NextLink from '@/components/appLink';
import { Badge, Box, Flex, HStack, Text, VStack, Wrap, WrapItem } from '@altterisk/game-hub/ui';
import { EmptyState, FilterChip, FilterPanel, FilterRow, ListToolbar, LoadState, SearchBox } from '@altterisk/game-hub';
import { GameIcon, StarRating } from '@/components/gameIcon';
import { StateBadges } from '@/components/skillKit';
import {
  BUFF_CATEGORY, OP_SCHEME, SIDE_LABEL, SKILL_CATEGORY_LABEL, STAT_LABEL,
  SORT_LABEL, TARGET_LABEL, TRIGGER_LABEL, castSummary, characterName, colorRuns, gateSummary,
  hitSummary, isPlayable, labelOf, rosterNote, scaleSummary, skinsByCharacter,
  statAmount, typeIcons, typeOf, typeTint, typeLabel,
} from '@/lib/characters';
import {
  EFFECT_SECTIONS, EXTRA_GROUPS, GROUP_LABEL, SECTION_LABEL, buildKits, effectSection,
  facetOptions, matchedGroups, matchingSkills, opLabel, selectionCount,
  type CharacterKit, type EffectContext, type EffectSelection, type FacetOption,
  type KitSkill, type MatchedGroup,
} from '@/lib/effects';
import { characterIcon } from '@/lib/icons';
import { useSpoilerFilter } from '@/lib/spoilers';
import { useFilters } from '@/lib/filterStore';
import { dataText, text, useLang, useT, type Lang } from '@/lib/i18n';
import {
  loadCharacters, loadIcons, loadSkinList,
  type CharacterData, type IconManifest, type SkillOp, type SkinListEntry,
} from '@/lib/data';
import { Seo } from '@/components/seo';
import { PageTitle } from '@/components/pageTitle';
import { characterHref } from '@/lib/routes';

export default function EffectsPage() {
  const t = useT();
  return <><Seo title={t('navEffects')} description={t('seoDescEffects')} /><PageTitle>{t('navEffects')}</PageTitle><EffectsContent /></>;
}

function EffectsContent() {
  const t = useT();
  const lang = useLang();
  const [chars, setChars] = useState<CharacterData | null>(null);
  const [skins, setSkins] = useState<SkinListEntry[]>([]);
  const [icons, setIcons] = useState<IconManifest | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const { query, npcs, unreleased, picked } = useFilters((s) => s.effects);
  const set = useFilters((s) => s.setEffects);
  const toggle = useFilters((s) => s.toggleEffect);
  const clear = useFilters((s) => s.clearEffects);
  const { hide, facts } = useSpoilerFilter();

  useEffect(() => {
    loadCharacters().then(setChars).catch((e) => setError(String(e)));
    loadSkinList().then((l) => setSkins(l.skins)).catch(() => setSkins([]));
    loadIcons().then(setIcons).catch(() => setIcons(null));
  }, []);

  const byCharacter = useMemo(() => skinsByCharacter(skins), [skins]);
  const kits = useMemo(() => (chars ? buildKits(chars) : []), [chars]);

  // The roster scope decides which chips exist at all, so the counts are
  // computed against it rather than against the whole index.
  const scoped = useMemo(() => kits.filter((kit) => {
    const c = kit.entry;
    if (hide && (c.unreleased || facts?.units.has(c.code))) return false;
    if (c.unreleased) return unreleased;
    return npcs || isPlayable(c);
  }), [kits, npcs, unreleased, hide, facts]);

  const results = useMemo(() => {
    const q = query.trim();
    return scoped.flatMap((kit) => {
      const matched = matchingSkills(kit, picked);
      if (!matched.length) return [];
      if (!q) return [{ kit, skills: matched }];
      const c = kit.entry;
      const named = textMatch(q, [c.name, c.code, c.nameEn]);
      if (named) return [{ kit, skills: matched }];
      const bySkill = matched.filter((s) => textMatch(q, [s.skill.name]));
      return bySkill.length ? [{ kit, skills: bySkill }] : [];
    });
  }, [scoped, picked, query]);

  if (error || !chars || (hide && !facts)) {
    return <LoadState loading error={error} labels={{ loading: t('loading'), error }} />;
  }

  const effects = facetOptions(scoped, picked, 'effect', lang);
  const grants = facetOptions(scoped, picked, 'grant', lang);

  const activeFilters = selectionCount(picked);

  return (
    <VStack align="stretch" spacing={4}>
      <ListToolbar
        search={<SearchBox value={query} onChange={(v) => set({ query: v })}
          placeholder={t('search')} clearLabel={t('clearSearch')} />}
        count={t('countOf', { shown: results.length, total: scoped.length })}
        activeFilters={activeFilters} onClearFilters={clear}
        labels={{ clearFilters: t('clearFilters') }} />
      <FilterPanel open={filtersOpen} onToggle={() => setFiltersOpen(!filtersOpen)}
        activeCount={activeFilters}
        labels={{ filters: t('filtersTitle'), show: t('filtersShow'), hide: t('filtersHide'), more: t('moreFilters'), fewer: t('filtersFewer') }}
        more={{
          summary: EXTRA_GROUPS.map((group) => GROUP_LABEL[group][lang]).join(', '),
          active: EXTRA_GROUPS.reduce((n, group) => n + (picked[group]?.length ?? 0), 0),
          content: (
            <VStack align="stretch" spacing={2}>
              {EXTRA_GROUPS.map((group) => {
                const options = facetOptions(scoped, picked, group, lang);
                if (!options.length) return null;
                return (
                  <FilterRow key={group} label={GROUP_LABEL[group][lang]}>
                    {options.map((option) => (
                      <Chip key={option.value} option={option}
                        active={(picked[group] ?? []).includes(option.value)}
                        onClick={() => toggle(group, option.value)} />
                    ))}
                  </FilterRow>
                );
              })}
            </VStack>
          ),
        }}>
      <VStack align="stretch" spacing={2}>
        {EFFECT_SECTIONS.map((section) => {
          const options = effects.filter((o) => effectSection(o.value) === section);
          if (!options.length) return null;
          return (
            <FilterRow key={section} label={SECTION_LABEL[section][lang]}>
              {options.map((option) => (
                <Chip key={option.value} option={option}
                  active={(picked.effect ?? []).includes(option.value)}
                  onClick={() => toggle('effect', option.value)} />
              ))}
            </FilterRow>
          );
        })}
        {grants.length > 0 && (
          <FilterRow label={GROUP_LABEL.grant[lang]}>
            {grants.map((option) => (
              <Chip key={option.value} option={option}
                active={(picked.grant ?? []).includes(option.value)}
                onClick={() => toggle('grant', option.value)} />
            ))}
          </FilterRow>
        )}

        <Wrap spacing={2} align="center" pt={1}>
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

      <VStack align="stretch" spacing={2}>
        {results.map(({ kit, skills }) => (
          <ResultRow key={kit.entry.code} kit={kit} skills={skills} data={chars}
            icons={icons} skins={byCharacter.get(kit.entry.code) ?? []}
            selection={picked} lang={lang} />
        ))}
      </VStack>
      {results.length === 0 && <EmptyState title={t('noMatch')} />}
    </VStack>
  );
}

function Chip({ option, active, onClick }: {
  option: FacetOption; active: boolean; onClick: () => void;
}) {
  return <FilterChip active={active} onClick={onClick} count={option.count}>{option.label}</FilterChip>;
}

function ResultRow({ kit, skills, data, icons, skins, selection, lang }: {
  kit: CharacterKit; skills: KitSkill[]; data: CharacterData;
  icons: IconManifest | null; skins: SkinListEntry[];
  selection: EffectSelection; lang: Lang;
}) {
  const entry = kit.entry;
  const element = typeOf(entry, data.types, 'attribute');
  const role = typeOf(entry, data.types, 'role');
  const roster = rosterNote(entry, lang);
  const art = characterIcon(icons, entry, skins);

  return (
    <Flex borderWidth="1px" borderColor="whiteAlpha.200" borderRadius="md"
      bg="whiteAlpha.50" overflow="hidden" direction={{ base: 'column', sm: 'row' }}>
      <Flex as={NextLink} href={characterHref(entry.code)} className="mad-ring-inside"
        direction={{ base: 'row', sm: 'column' }} align="center" gap={2} p={2}
        minW={{ sm: '132px' }} bg="blackAlpha.300"
        _hover={{ bg: 'blackAlpha.500' }}>
        <Box boxSize={{ base: 12, sm: '84px' }} flexShrink={0}>
          {art && <Box as="img" src={art} alt="" w="100%" h="100%" objectFit="contain" />}
        </Box>
        <VStack align={{ base: 'start', sm: 'center' }} spacing={0.5} minW={0}>
          <Text fontSize="sm" fontWeight="bold" noOfLines={1}>
            {characterName(entry, lang)}
          </Text>
          <HStack spacing={1}>
            <GameIcon manifest={icons} group="ui" names={typeIcons(element)} size={4}
              tint={typeTint(element)} title={typeLabel(element, lang)} reserve={false} />
            <GameIcon manifest={icons} group="ui" names={typeIcons(role)} size={4}
              title={typeLabel(role, lang)} reserve={false} />
            {roster
              ? <Badge colorScheme={roster.scheme} fontSize="0.65rem">{roster.label}</Badge>
              : <StarRating manifest={icons} star={entry.defaultStar ?? 0} size={3} />}
          </HStack>
        </VStack>
      </Flex>

      <VStack align="stretch" spacing={1.5} p={2} minW={0}
        flex={{ base: '0 0 auto', sm: '1' }}>
        {skills.map((s) => (
          <SkillResult key={s.id} kitSkill={s} ctx={kit.ctx} data={data} icons={icons}
            selection={selection} lang={lang}
            // an enemy's slots all share one placeholder name
            showSlot={skills.filter((o) => o.skill.name === s.skill.name).length > 1} />
        ))}
      </VStack>
    </Flex>
  );
}

function SkillResult({ kitSkill, ctx, data, icons, selection, showSlot, lang }: {
  kitSkill: KitSkill; ctx: EffectContext; data: CharacterData;
  icons: IconManifest | null; selection: EffectSelection; showSlot?: boolean;
  lang: Lang;
}) {
  const { skill } = kitSkill;
  const groups = matchedGroups(skill, selection, ctx);
  const grants = (skill.behaviour?.stats ?? []).filter((s) => s.stat);
  return (
    <Box borderTopWidth="1px" borderColor="whiteAlpha.100" pt={1.5} className="mad-rule-first">
      <Wrap spacing={2} align="center">
        <WrapItem>
          <GameIcon manifest={icons} group="skill" name={skill.icon} size={5}
            borderRadius="sm" />
        </WrapItem>
        <WrapItem>
          <Text fontSize="sm" fontWeight="bold">
            {dataText(lang, skill.name, skill.nameEn)}
          </Text>
        </WrapItem>
        {showSlot && (
          <WrapItem>
            <Text fontFamily="mono" fontSize="0.65rem" color="gray.500">
              {text(lang, 'skillSlot', { n: skill.skillType })}
            </Text>
          </WrapItem>
        )}
        <WrapItem>
          <Badge fontSize="0.65rem">{SKILL_CATEGORY_LABEL[skill.categorize]?.[lang]}</Badge>
        </WrapItem>
        {skill.openStar > 1 && (
          <WrapItem>
            <Badge fontSize="0.65rem" colorScheme="accent">{skill.openStar}★</Badge>
          </WrapItem>
        )}
      </Wrap>

      {groups.map((group, i) => (
        <Box key={i} mt={1}>
          <Text fontSize="0.65rem" color="gray.500">{groupSummary(group, lang)}</Text>
          <Wrap spacing={2} mt={0.5}>
            {group.ops.map((op, j) => (
              <WrapItem key={j} maxW="100%">
                <OpChip op={op} ctx={ctx} data={data} icons={icons} lang={lang} />
              </WrapItem>
            ))}
          </Wrap>
        </Box>
      ))}

      {grants.length > 0 && (
        <Wrap spacing={2} mt={1}>
          {grants.map((grant, i) => (
            <WrapItem key={i}>
              <Badge fontSize="0.65rem" colorScheme="green">
                {labelOf(STAT_LABEL, grant.stat, lang)} {statAmount(grant)}
              </Badge>
            </WrapItem>
          ))}
        </Wrap>
      )}
    </Box>
  );
}

// Where the operations under it land: the hitbox and what it centres on, or
// the battle event that fires the passive.
function groupSummary(group: MatchedGroup, lang: Lang): string {
  const { hit, trigger } = group;
  if (hit) {
    const cast = hit.cast ? castSummary(hit.cast, lang) : '';
    const on = lang === 'ko' ? `대상: ${cast}` : lang === 'ja' ? `対象: ${cast}` : lang === 'zh' ? `目标: ${cast}` : `on ${cast}`;
    return [hitSummary(hit, lang), cast && on].filter(Boolean).join(' · ');
  }
  if (!trigger) return '';
  return [
    labelOf(TRIGGER_LABEL, trigger.on, lang),
    trigger.check ? labelOf(TARGET_LABEL, trigger.check, lang) : '',
    trigger.cooldown > 0 ? text(lang, 'cooldown', { n: trigger.cooldown }) : '',
    trigger.limit > 0 ? text(lang, 'perBattle', { n: trigger.limit }) : '',
  ].filter(Boolean).join(' · ');
}

// Structure only — which operation lands on whom and off which stat. The
// arithmetic that turns a coefficient into a battle number is not decoded.
function OpChip({ op, ctx, data, icons, lang }: {
  op: SkillOp; ctx: EffectContext; data: CharacterData; icons: IconManifest | null;
  lang: Lang;
}) {
  const scheme = (op.op && OP_SCHEME[op.op])
    ?? BUFF_CATEGORY[op.categorize ?? 0]?.scheme
    ?? 'gray';
  const scale = scaleSummary(op, lang);
  const where = [
    op.team ? labelOf(TARGET_LABEL, op.team, lang) : '',
    op.pick === 'ALL' ? text(lang, 'allInRange') : (op.count ? `${op.count}` : ''),
    op.sort ? labelOf(SORT_LABEL, op.sort, lang) : '',
    op.applyTo && op.applyTo !== 'HOLDER'
      ? text(lang, 'onSide', { side: labelOf(SIDE_LABEL, op.applyTo, lang) }) : '',
  ].filter(Boolean).join(' · ');
  return (
    <Flex wrap="wrap" columnGap={1.5} rowGap={0.5} align="center" minW={0}>
      {op.icon && <GameIcon manifest={icons} group="buff" name={op.icon} size={4} />}
      <Badge fontSize="0.65rem" colorScheme={scheme}>{opLabel(op, ctx, lang)}</Badge>
      {op.name && <GameText text={lang === 'ja' ? dataText(lang, op.name, op.nameEn) : lang === 'zh' ? dataText(lang, op.name, op.nameEn) : op.name} bold />}
      <StateBadges categorize={op.categorize} dispellable={op.dispellable} />
      {scale && <Text fontSize="0.65rem" color="gray.400">{scale}</Text>}
      {op.gate && (
        <Text fontSize="0.65rem" color="cyan.300">
          <GameText text={gateSummary(op.gate, data, lang)} />
        </Text>
      )}
      {where && <Text fontSize="0.65rem" color="gray.500">{where}</Text>}
    </Flex>
  );
}

// Skill text carries the game's own colour and `<br>` markup.
function GameText({ text, bold }: { text: string; bold?: boolean }) {
  return (
    <Text as="span" fontSize="xs" fontWeight={bold ? 'bold' : undefined}>
      {colorRuns(text).map((run, i) => (
        run.break ? <br key={i} /> : <Text as="span" key={i} color={run.color}>{run.text}</Text>
      ))}
    </Text>
  );
}
