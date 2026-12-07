// In-game text follows its own setting; the site's own labels stay on the UI language.
import { useLang, type Lang } from '@/lib/i18n';
import { uiGameLang, useGameLangStore, useTextTables, type GameLang, type GameLangChoice } from '@/lib/gameLangStore';

export { GAME_LANGS, restoreGameLang, useGameLangStore } from '@/lib/gameLangStore';
export type { GameLang, GameLangChoice } from '@/lib/gameLangStore';
export type GameLocalized = Partial<Record<GameLang, string>>;

export function resolveGameLang(choice: GameLangChoice, ui: Lang): GameLang {
  return choice === 'auto' ? uiGameLang(ui) : choice;
}

export function useGameLang(): GameLang {
  const ui = useLang();
  const choice = useGameLangStore((s) => s.choice);
  return resolveGameLang(choice, ui);
}

// A name the older data files carry only in Korean and English.
export function gameName(ko: string | null | undefined, en: string | null | undefined, lang: GameLang): string {
  if (lang === 'ko') return ko || en || '';
  if (lang === 'en') return en || ko || '';
  return (ko && useTextTables.getState().tables[lang]?.[ko]) || en || ko || '';
}

export function gameText(value: GameLocalized | null | undefined, lang: GameLang): string {
  if (!value) return '';
  return value[lang] || value.en || value.ko || '';
}
