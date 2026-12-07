const LANGS = ['en', 'ko', 'ja', 'zh'];
const COUNTRY_LANG = { KR: 'ko', JP: 'ja', CN: 'zh', SG: 'zh' };
const PREFIXED = /^\/(ko|ja|zh)(\/|$)/;
const TRADITIONAL = /^zh-(hant|tw|hk|mo)\b/i;
const BOT = /bot|crawl|spider|slurp|preview|facebookexternalhit|embedly|whatsapp|telegram/i;
const COOKIE = /(?:^|;\s*)mad_lang=(en|ko|ja|zh)(?:;|$)/;

function acceptedLang(header) {
  const ranked = (header || '').split(',').map((part, i) => {
    const [tag, ...params] = part.trim().split(';');
    const q = params.map((p) => p.trim()).find((p) => p.startsWith('q='));
    const code = tag.trim();
    return { lang: TRADITIONAL.test(code) ? '' : code.slice(0, 2).toLowerCase(), q: q ? Number(q.slice(2)) || 0 : 1, i };
  }).filter((r) => r.q > 0).sort((a, b) => b.q - a.q || a.i - b.i);
  return ranked.find((r) => LANGS.includes(r.lang))?.lang ?? null;
}

export async function onRequest({ request, next }) {
  const url = new URL(request.url);
  if ((request.method !== 'GET' && request.method !== 'HEAD') || PREFIXED.test(url.pathname)
    || !(request.headers.get('Accept') || '').includes('text/html')
    || BOT.test(request.headers.get('User-Agent') || '')) {
    return next();
  }
  const lang = COOKIE.exec(request.headers.get('Cookie') || '')?.[1]
    ?? acceptedLang(request.headers.get('Accept-Language'))
    ?? COUNTRY_LANG[request.cf?.country]
    ?? 'en';
  if (lang === 'en') return next();
  return new Response(null, {
    status: 302,
    headers: {
      Location: `/${lang}${url.pathname}${url.search}`,
      'Cache-Control': 'private, no-store',
      Vary: 'Accept-Language, Cookie',
    },
  });
}
