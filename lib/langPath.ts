import type { UrlObject } from 'url';

export type Lang = 'en' | 'ko' | 'ja' | 'zh';

export const LANG_CODES: Lang[] = ['en', 'ko', 'ja', 'zh'];

export const LANG_COOKIE = 'mad_lang';

const PREFIX = /^\/(ko|ja|zh)(?=[/?#]|$)/;

export function langOfPath(path: string): Lang {
  return (PREFIX.exec(path)?.[1] as Lang | undefined) ?? 'en';
}

export function stripLang(path: string): string {
  const rest = path.replace(PREFIX, '');
  return rest.startsWith('/') ? rest : `/${rest}`;
}

// English keeps the unprefixed URL; only site-absolute paths are rewritten.
export function localizePath(path: string, lang: Lang): string {
  if (!path.startsWith('/') || path.startsWith('//')) return path;
  const bare = stripLang(path);
  return lang === 'en' ? bare : `/${lang}${bare}`;
}

export function localizeHref<T extends string | UrlObject>(href: T, lang: Lang): T {
  if (typeof href === 'string') return localizePath(href, lang) as T;
  const url = href as UrlObject;
  return (typeof url.pathname === 'string' ? { ...url, pathname: localizePath(url.pathname, lang) } : href) as T;
}

export function hrefFor(router: { pathname: string }, href: string): string {
  return localizePath(href, langOfPath(router.pathname));
}

export function saveLangCookie(lang: Lang): void {
  const secure = location.protocol === 'https:' ? '; Secure' : '';
  document.cookie = `${LANG_COOKIE}=${lang}; Path=/; Max-Age=31536000; SameSite=Lax${secure}`;
}
