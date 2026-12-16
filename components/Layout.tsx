import {
  FEEDBACK_LIMITS, LanguageSuggest, NavMenu, SettingRow, SiteShell, homeLink, routerLinks,
  type FeedbackLabels, type NavIconName, type SettingsLabels,
} from '@altterisk/game-hub';
import NextLink from '@/components/appLink';
import { useRouter } from 'next/router';
import type { ReactNode } from 'react';
import { GameTextPicker } from '@/components/gameTextPicker';
import { LangMenu } from '@/components/langMenu';
import { LinkPreview } from '@/components/linkPreview';
import { useUnseenReleases } from '@/components/changelog';
import { ArtSetting } from '@/components/artSetting';
import { SpoilerSetting } from '@/components/spoilers';
import { SyncButton, SyncConflict } from '@/components/syncButton';
import { LANGS, rememberLang, useRouteLang, useT, type Lang, type UiKey } from '@/lib/i18n';
import { LANG_CODES, hrefFor, localizePath, stripLang } from '@/lib/langPath';
import { ensureTextTable, uiGameLang } from '@/lib/gameLangStore';
import { quickSearchEntries, quickSearchSuggest } from '@/lib/quickSearch';
import { HOME_HERO } from '@/lib/homeArt';

type NavItem = { href: string; label: UiKey; match: (p: string) => boolean; icon?: NavIconName };

const HOME: NavItem = { href: '/', icon: 'home', label: 'navHome', match: (p: string) => p === '/' };

const NAV_GROUPS: { title: UiKey; items: NavItem[]; fold?: string }[] = [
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
    fold: 'tools',
    items: [
      { href: '/farm', icon: 'farm', label: 'navFarm', match: (p: string) => p === '/farm' },
      { href: '/party', icon: 'team', label: 'navParty', match: (p: string) => p === '/party' },
      { href: '/dps', icon: 'dps', label: 'navDps', match: (p: string) => p === '/dps' },
      { href: '/timeline', icon: 'events', label: 'navTimeline', match: (p: string) => p === '/timeline' },
      { href: '/positions', icon: 'enemies', label: 'navPositions', match: (p: string) => p === '/positions' },
      { href: '/tiers', icon: 'tiers', label: 'navTiers', match: (p: string) => p === '/tiers' },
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

const VERSION = process.env.NEXT_PUBLIC_BUILD_DATE;
// Set in the deploy's settings only; without it there is no feedback button.
const FEEDBACK_URL = process.env.NEXT_PUBLIC_FEEDBACK_URL;
const AMBIENCE = { image: HOME_HERO, opacity: 0.25, position: 'center 20%' };

const nextHome = homeLink(NextLink);
const nextLinks = routerLinks(NextLink);

// No Chinese: the browser tag cannot tell Simplified from Traditional, and the site's Chinese is Simplified.
const SUGGEST = {
  en: { message: 'This site is also available in English.', switchTo: 'Show English', keep: 'No thanks' },
  ko: { message: '이 사이트는 한국어로도 볼 수 있습니다.', switchTo: '한국어로 보기', keep: '괜찮습니다' },
  ja: { message: 'このサイトは日本語でも表示できます。', switchTo: '日本語で表示', keep: 'このままにする' },
};
const LANG_CONFIG = { languages: LANG_CODES, savedKey: 'mad.lang' };

function useSwitchLang() {
  const lang = useRouteLang();
  const router = useRouter();
  return async (next: Lang) => {
    rememberLang(next);
    if (next === lang) return;
    const target = localizePath(router.asPath, next);
    await Promise.all([ensureTextTable(uiGameLang(next)), router.prefetch(target)]);
    void router.push(target, undefined, { scroll: false });
  };
}

function LanguagePicker() {
  const t = useT();
  const lang = useRouteLang();
  const router = useRouter();
  const setLang = useSwitchLang();
  // Hover starts the loads the click waits for.
  const warm = (next: Lang) => {
    if (next === lang) return;
    void router.prefetch(localizePath(router.asPath, next));
    void ensureTextTable(uiGameLang(next));
  };
  return (
    <LangMenu<Lang> label={t('language')} value={lang} onChange={(next) => { void setLang(next); }} onWarm={warm} showLabel={false}
      options={LANGS.map((l) => ({ value: l.value, label: l.label, flag: uiGameLang(l.value) }))} />
  );
}

type T = ReturnType<typeof useT>;

function settingsLabels(t: T): Partial<SettingsLabels> {
  return {
    title: t('settings'), close: t('close'),
    motion: t('settingsMotion'), motionHint: t('settingsMotionHint'), motionSystem: t('settingsMotionSystem'),
    motionReduce: t('settingsMotionReduce'), motionFull: t('settingsMotionFull'),
    sound: t('settingsSound'), master: t('settingsMaster'), voice: t('settingsVoice'), music: t('settingsMusic'),
    feedback: t('settingsFeedback'), feedbackHint: t('settingsFeedbackHint'), feedbackButton: t('settingsFeedbackButton'),
    display: t('settingsDisplay'), ids: t('settingsIds'), idsHint: t('settingsIdsHint'),
    contrast: t('settingsContrast'), contrastHint: t('settingsContrastHint'), on: t('settingsOn'), off: t('settingsOff'),
    version: (v) => t('settingsVersion', { v }),
  };
}

function feedbackLabels(t: T): Partial<FeedbackLabels> {
  return {
    title: t('feedbackTitle'), close: t('close'), kind: t('feedbackKind'),
    bug: t('feedbackBug'), data: t('feedbackData'), idea: t('feedbackIdea'), other: t('feedbackOther'),
    message: t('feedbackMessage'), messageHint: t('feedbackMessageHint'),
    email: t('feedbackEmail'), emailHint: t('feedbackEmailHint'),
    send: t('settingsFeedbackButton'), sending: t('feedbackSending'), sent: t('feedbackSent'), sentHint: t('feedbackSentHint'),
    short: t('feedbackShort'), long: t('feedbackLong', { n: FEEDBACK_LIMITS.message }), badEmail: t('feedbackBadEmail'),
    cooldown: (n) => t('feedbackCooldown', { n }),
    rate: (sec) => (sec ? t('feedbackRate', { n: Math.ceil(sec / 60) }) : t('feedbackRateLater')),
    network: t('feedbackNetwork'), server: t('feedbackServer'), privacy: t('feedbackPrivacy'),
  };
}

export default function Layout({ children }: { children: ReactNode }) {
  const router = useRouter();
  const routeLang = useRouteLang();
  const switchLang = useSwitchLang();
  const { pathname, asPath, basePath } = router;
  const t = useT();
  const unseen = useUnseenReleases();
  const route = stripLang(pathname);
  const links = (items: NavItem[]) => items.map((item) => ({
    href: item.href, label: t(item.label), active: item.match(route), icon: item.icon,
    ...(item.href === '/changelog' && unseen > 0 ? { badge: unseen, badgeLabel: t('unseenUpdates', { n: unseen }) } : {}),
  }));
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
      actions={<SyncButton />}
      settings={{
        label: t('settings'),
        panel: {
          sound: true,
          ids: true,
          version: VERSION,
          labels: settingsLabels(t),
          sections: [
            { title: t('settingsSpoilers'), children: <SpoilerSetting /> },
            { title: t('settingsArt'), children: <ArtSetting /> },
            {
              title: t('language'),
              children: (
                <>
                  <SettingRow label={t('language')} hint={t('settingsLanguageHint')}><LanguagePicker /></SettingRow>
                  <SettingRow label={t('gameText')} hint={t('settingsGameTextHint')}><GameTextPicker /></SettingRow>
                </>
              ),
            },
          ],
        },
        feedback: FEEDBACK_URL ? { endpoint: FEEDBACK_URL, site: 'mad', labels: feedbackLabels(t) } : undefined,
      }}
      belowBar={<LanguageSuggest config={LANG_CONFIG} current={routeLang} labels={SUGGEST}
        onSwitch={(next) => { void switchLang(next); }} onKeep={rememberLang} />}
      displayFont
      ambience={AMBIENCE}
      menu={[{ items: links([HOME]) }, ...NAV_GROUPS.map((g) => ({ title: t(g.title), fold: g.fold, items: links(g.items) }))]}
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
