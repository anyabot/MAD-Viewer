import Document, { Html, Head, Main, NextScript, type DocumentContext, type DocumentInitialProps } from 'next/document';
import { settingsInitScript, sidebarInitScript } from '@altterisk/game-hub';
import { LANG_COOKIE, langOfPath, type Lang } from '@/lib/langPath';

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? '';

// optional, not swap: a late font must never re-wrap text that is already on screen.
const INTER_FACES = [
  ['inter-latin', 'U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD'],
  ['inter-latin-ext', 'U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C4, U+2113, U+2C60-2C7F, U+A720-A7FF'],
].map(([file, range]) => `@font-face{font-family:Inter;font-style:normal;font-weight:100 900;font-display:optional;src:url(${BASE}/fonts/${file}.woff2) format("woff2");unicode-range:${range}}`).join('');

// A saved game-text or spoiler choice applies after hydration; hide the content until then instead of re-wrapping it.
const RESTORE_GATE = `(function(){try{var r=function(k){var v=localStorage.getItem(k);if(v==null)return null;try{v=JSON.parse(v)}catch(e){return v}return v&&typeof v==='object'&&'data' in v?v.data:v};var g=r('mad.gameLang'),s=r('mad.spoilers');if((g&&g!=='auto'&&g!=='en')||s===true){var h=document.documentElement;h.setAttribute('data-restoring','');addEventListener('load',function(){setTimeout(function(){h.removeAttribute('data-restoring')},3000)})}}catch(e){}})()`;

// An unprefixed URL is English; a saved choice, else the browser's languages, moves it to /ko/, /ja/ or /zh/ before it paints.
const LANG_REDIRECT = `(function(){try{var b=${JSON.stringify(BASE)},p=location.pathname;if(b&&p.indexOf(b)===0)p=p.slice(b.length)||'/';if(/^[/](ko|ja|zh)([/]|$)/.test(p)||/bot|crawl|spider|slurp|preview/i.test(navigator.userAgent))return;var m=document.cookie.match(/(?:^|; )${LANG_COOKIE}=(en|ko|ja|zh)(?:;|$)/),l=m&&m[1];if(!l){var v=localStorage.getItem('mad.lang');try{v=JSON.parse(v)}catch(e){}if(v&&typeof v==='object'&&'data' in v)v=v.data;if(v==='en'||v==='ko'||v==='ja'||v==='zh'){l=v;document.cookie='${LANG_COOKIE}='+l+'; Path=/; Max-Age=31536000; SameSite=Lax'}}if(!l){var a=navigator.languages||[navigator.language];for(var i=0;i<a.length;i++){var t=String(a[i]||''),c=/^zh-(hant|tw|hk|mo)([-_]|$)/i.test(t)?'':t.slice(0,2).toLowerCase();if(c==='en'||c==='ko'||c==='ja'||c==='zh'){l=c;break}}}if(l==='ko'||l==='ja'||l==='zh')location.replace(b+'/'+l+p+location.search+location.hash)}catch(e){}})()`;

export default class MadDocument extends Document<{ lang: Lang }> {
  static async getInitialProps(ctx: DocumentContext): Promise<DocumentInitialProps & { lang: Lang }> {
    return { ...await Document.getInitialProps(ctx), lang: langOfPath(ctx.pathname) };
  }

  render() {
    return (
      <Html lang={this.props.lang === 'zh' ? 'zh-Hans' : this.props.lang} data-game="mad">
        <Head>
          <meta name="color-scheme" content="dark" />
          <link rel="icon" type="image/png" href={`${BASE}/icon.png`} />
          <link rel="apple-touch-icon" href={`${BASE}/icon.png`} />
          <link rel="preconnect" href="https://hub.altterisk.cc" />
          <link rel="preload" href={`${BASE}/fonts/inter-latin.woff2`} as="font" type="font/woff2" crossOrigin="anonymous" />
          <style dangerouslySetInnerHTML={{ __html: `html{background:#0b0f17;color-scheme:dark}${INTER_FACES}html[data-restoring] .hub-shell__main{visibility:hidden}` }} />
          <script dangerouslySetInnerHTML={{ __html: LANG_REDIRECT }} />
          <script dangerouslySetInnerHTML={{ __html: RESTORE_GATE }} />
          <script dangerouslySetInnerHTML={{ __html: sidebarInitScript }} />
          <script dangerouslySetInnerHTML={{ __html: settingsInitScript }} />
        </Head>
        <body>
          <Main />
          <NextScript />
        </body>
      </Html>
    );
  }
}
