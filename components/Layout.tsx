import { Box, HStack } from '@altterisk/game-hub/ui';
import { NavMenu, SiteShell, homeLink, routerLinks, type NavIconName } from '@altterisk/game-hub';
import NextLink from '@/components/appLink';
import { useRouter } from 'next/router';
import type { ReactNode } from 'react';
import { GameTextPicker } from '@/components/gameTextPicker';
import { LinkPreview } from '@/components/linkPreview';
import { SpoilerToggle } from '@/components/spoilers';
import { SyncButton, SyncConflict } from '@/components/syncButton';
import { LANGS, rememberLang, useRouteLang, useT, type Lang, type UiKey } from '@/lib/i18n';
import { hrefFor, localizePath, stripLang } from '@/lib/langPath';
import { ensureTextTable } from '@/lib/gameLangStore';
import { quickSearchEntries, quickSearchSuggest } from '@/lib/quickSearch';

type NavItem = { href: string; label: UiKey; match: (p: string) => boolean; icon?: NavIconName };

const HOME: NavItem = { href: '/', icon: 'home', label: 'navHome', match: (p: string) => p === '/' };

const NAV_GROUPS: { title: UiKey; items: NavItem[] }[] = [
  {
    title: 'navDatabase',
    items: [
      { href: '/viewer', icon: 'cards', label: 'navViewer', match: (p: string) => p === '/viewer' },
      { href: '/characters', icon: 'units', label: 'navCharacters', match: (p: string) => p.startsWith('/character') },
      { href: '/story', icon: 'story', label: 'navStory', match: (p: string) => p === '/story' },
      { href: '/stages', icon: 'stages', label: 'navStages', match: (p: string) => p.startsWith('/stage') || p === '/events' },
      { href: '/items', icon: 'items', label: 'navItems', match: (p: string) => p === '/items' || p === '/item' },
      { href: '/effects', icon: 'buffs', label: 'navEffects', match: (p: string) => p === '/effects' },
      { href: '/artists', icon: 'people', label: 'navArtists', match: (p: string) => p === '/artists' },
      { href: '/jukebox', icon: 'music', label: 'navJukebox', match: (p: string) => p === '/jukebox' },
      { href: '/chibis', icon: 'collection', label: 'navChibis', match: (p: string) => p === '/chibis' },
      { href: '/rewards', icon: 'quests', label: 'navRewards', match: (p: string) => p === '/rewards' },
      { href: '/shop', icon: 'cost', label: 'navShop', match: (p: string) => p === '/shop' },
      { href: '/gacha', icon: 'gacha', label: 'navGacha', match: (p: string) => p === '/gacha' },
    ],
  },
  {
    title: 'navTools',
    items: [
      { href: '/farm', icon: 'farm', label: 'navFarm', match: (p: string) => p === '/farm' },
      { href: '/party', icon: 'team', label: 'navParty', match: (p: string) => p === '/party' },
      { href: '/dps', icon: 'dps', label: 'navDps', match: (p: string) => p === '/dps' },
      { href: '/timeline', icon: 'events', label: 'navTimeline', match: (p: string) => p === '/timeline' },
      { href: '/formula', icon: 'statuses', label: 'navFormula', match: (p: string) => p === '/formula' },
      { href: '/field', icon: 'weather', label: 'navField', match: (p: string) => p === '/field' },
    ],
  },
  {
    title: 'navSite',
    items: [
      { href: '/changelog', icon: 'changelog', label: 'navChangelog', match: (p: string) => p === '/changelog' },
    ],
  },
];

const nextHome = homeLink(NextLink);
const nextLinks = routerLinks(NextLink);

function LanguagePicker() {
  const t = useT();
  const lang = useRouteLang();
  const router = useRouter();
  // Hover starts the loads the click waits for.
  const warm = (next: Lang) => {
    if (next === lang) return;
    void router.prefetch(localizePath(router.asPath, next));
    void ensureTextTable(next);
  };
  // Waiting for both keeps the switch to one render instead of chrome first and game text later.
  const setLang = async (next: Lang) => {
    rememberLang(next);
    if (next === lang) return;
    const target = localizePath(router.asPath, next);
    await Promise.all([ensureTextTable(next), router.prefetch(target)]);
    void router.push(target, undefined, { scroll: false });
  };
  return (
    <HStack spacing={0.5} role="group" aria-label={t('language')}
      p={0.5} borderWidth="1px" borderColor="whiteAlpha.200" borderRadius="lg"
      bg="blackAlpha.300">
      {LANGS.map((option) => {
        const active = option.value === lang;
        return (
          <Box key={option.value} as="button" px={2.5} py={1.5} borderRadius="md"
            minW="2.5rem" fontSize="xs"
            aria-pressed={active} onClick={() => { void setLang(option.value); }}
            onPointerEnter={() => warm(option.value)} onFocus={() => warm(option.value)}
            bg={active ? 'whiteAlpha.200' : 'transparent'}
            color={active ? 'accent.300' : 'gray.400'}
            fontWeight={active ? 'bold' : 'normal'}
            _hover={{ bg: 'whiteAlpha.100', color: 'gray.100' }}
            transition="background 0.15s, color 0.15s">
            {option.label}
          </Box>
        );
      })}
    </HStack>
  );
}

export default function Layout({ children }: { children: ReactNode }) {
  const router = useRouter();
  const { pathname, asPath, basePath } = router;
  const t = useT();
  const route = stripLang(pathname);
  const links = (items: NavItem[]) => items.map((item) => ({ href: item.href, label: t(item.label), active: item.match(route), icon: item.icon }));
  return (
    <SiteShell
      game="mad"
      homeHref={`${basePath}/`}
      barLabels={{
        switchGame: t('hubSwitchGame'), allGames: t('hubAllGames'), here: t('hubHere'),
        menu: t('navMenu'), closeMenu: t('navClose'),
      }}
      renderHomeLink={nextHome}
      nav={NAV_GROUPS.map((g) => (
        <NavMenu key={g.title} label={t(g.title)} showActiveLabel renderLink={nextLinks} items={links(g.items)} />
      ))}
      actions={<><SyncButton /><SpoilerToggle /><GameTextPicker /><LanguagePicker /></>}
      menu={[{ items: links([HOME]) }, ...NAV_GROUPS.map((g) => ({ title: t(g.title), items: links(g.items) }))]}
      renderLink={nextLinks}
      search={{
        load: () => quickSearchEntries([HOME, ...NAV_GROUPS.flatMap((g) => g.items)].map((i) => [i.href, t(i.label)])),
        suggest: quickSearchSuggest,
        navigate: (href) => { void router.push(hrefFor(router, href)); },
        labels: {
          button: t('quickSearch'), placeholder: t('quickSearchPlaceholder'), recent: t('quickSearchRecent'),
          empty: t('quickSearchEmpty'), loading: t('loading'), results: t('quickSearchResults'),
        },
      }}
      sidebar={{ labels: { nav: t('navSections'), collapse: t('navCollapse'), expand: t('navExpand') } }}
      footer={{
        labels: {
          source: t('hubSource'), portfolio: t('hubPortfolio'), allGames: t('hubAllGames'),
          rights: (owner, title) => t('hubRights', { owner, title }),
          unowned: t('hubUnowned'), license: t('hubLicense'),
        },
      }}
      resetKey={pathname}
      errorLabels={{ title: t('hubErrorTitle'), hint: t('hubErrorHint'), retry: t('hubErrorRetry') }}
      skipLabel={t('hubSkip')}
      contentWidth="90rem"
      contained>
      <SyncConflict />
      <LinkPreview key={asPath} />
      {children}
    </SiteShell>
  );
}
