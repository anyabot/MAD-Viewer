import { LangMenu } from '@/components/langMenu';
import { uiGameLang } from '@/lib/gameLangStore';
import { GAME_LANGS, useGameLangStore, type GameLangChoice } from '@/lib/gameText';
import { useRouteLang, useT } from '@/lib/i18n';

export function GameTextPicker() {
  const t = useT();
  const lang = useRouteLang();
  const choice = useGameLangStore((s) => s.choice);
  const setChoice = useGameLangStore((s) => s.setChoice);
  return (
    <LangMenu<GameLangChoice> label={t('gameText')} value={choice} onChange={setChoice} showLabel={false}
      options={[
        { value: 'auto', label: t('gameTextAuto'), flag: uiGameLang(lang) },
        ...GAME_LANGS.map((l) => ({ value: l.value, label: l.label, flag: l.value })),
      ]} />
  );
}
