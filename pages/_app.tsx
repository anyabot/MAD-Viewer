import { useEffect, useLayoutEffect, useState } from 'react';
import type { AppProps } from 'next/app';
import dynamic from 'next/dynamic';
import Head from 'next/head';
import { useRouter } from 'next/router';
import { Toaster } from '@altterisk/game-hub/ui';
import '@altterisk/game-hub/ui-reset.css';
import '@altterisk/game-hub/ui.css';
import '@altterisk/game-hub/hub.css';
import '@altterisk/game-hub/components.css';
import '@altterisk/game-hub/fonts.css';
import '@/styles/site.css';
import Layout from '@/components/Layout';
import { Seo } from '@/components/seo';
import { LangProvider, dataText, useLangStore } from '@/lib/i18n';
import { langOfPath } from '@/lib/langPath';
import { ensureTextTable, uiGameLang } from '@/lib/gameLangStore';
import { setTextResolver } from '@/lib/characters';
import { restoreGameLang, useGameLang } from '@/lib/gameText';
import { restoreFarm } from '@/lib/farmStore';
import { restoreCollection } from '@/lib/collectionStore';
import { restoreParty } from '@/lib/partyStore';
import { restoreTiers } from '@/lib/tierStore';
import { restoreSkillView } from '@/lib/skillViewStore';
import { restoreSeen } from '@/lib/seenStore';
import { restoreSpoilers } from '@/lib/spoilers';
import { restoreArtStore } from '@/lib/artStore';
import { startSync } from '@/lib/sync';

const ChangelogDialog = dynamic(() => import('@/components/changelog').then((m) => m.ChangelogDialog), { ssr: false });

setTextResolver(dataText);

const useClientLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

// Firefox leaves a half-visible control where it is on focus, and Chromium does the same sideways.
function revealFocused({ target }: FocusEvent) {
  if (!(target instanceof Element) || target.closest('.hub-bar') || !target.matches(':is(a, button, input, select, textarea, summary):focus-visible')) return;
  target.scrollIntoView({ block: 'nearest', inline: 'nearest' });
}

const KOREAN_FONT = 'https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@400;500;700;800&display=optional';
const JAPANESE_FONT = 'https://fonts.googleapis.com/css2?family=Noto+Sans+JP:wght@400;500;700;800&display=optional';
const CHINESE_FONT = 'https://fonts.googleapis.com/css2?family=Noto+Sans+SC:wght@400;500;700;800&display=optional';

// The stylesheet alone is 90 KiB, so only a visitor reading that script pays for it.
function useFont(href: string, wanted: boolean) {
  useEffect(() => {
    if (!wanted || document.querySelector(`link[href="${href}"]`)) return;
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = href;
    document.head.appendChild(link);
  }, [href, wanted]);
}

export default function App({ Component, pageProps }: AppProps) {
  const [restored, setRestored] = useState(false);
  useEffect(restoreGameLang, []);
  useEffect(restoreFarm, []);
  useEffect(restoreCollection, []);
  useEffect(restoreParty, []);
  useEffect(restoreTiers, []);
  useEffect(restoreSkillView, []);
  useEffect(restoreSeen, []);
  useEffect(restoreSpoilers, []);
  useEffect(restoreArtStore, []);
  // batched with the restores above, so the content reveals on the render that applies them
  useEffect(() => setRestored(true), []);
  useClientLayoutEffect(() => { if (restored) document.documentElement.removeAttribute('data-restoring'); }, [restored]);
  useEffect(startSync, []);
  useEffect(() => {
    document.addEventListener('focusin', revealFocused);
    return () => document.removeEventListener('focusin', revealFocused);
  }, []);
  const lang = langOfPath(useRouter().pathname);
  const gameLang = useGameLang();
  useFont(KOREAN_FONT, lang === 'ko' || gameLang === 'ko');
  useFont(JAPANESE_FONT, lang === 'ja' || gameLang === 'ja');
  useFont(CHINESE_FONT, lang === 'zh' || gameLang === 'zh-Hans');
  useEffect(() => {
    useLangStore.setState({ lang });
    void ensureTextTable(uiGameLang(lang));
    document.documentElement.lang = lang === 'zh' ? 'zh-Hans' : lang;
  }, [lang]);
  return (
    <LangProvider value={lang}>
      <Head>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </Head>
      <Seo />
      <Layout>
        <ChangelogDialog />
        <Component {...pageProps} />
      </Layout>
      <Toaster />
    </LangProvider>
  );
}
