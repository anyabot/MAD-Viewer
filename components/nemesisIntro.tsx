import { Box, Text } from '@altterisk/game-hub/ui';
import { nemesisIntroUrl } from '@/lib/cdn';
import { useT, type Lang } from '@/lib/i18n';

const INTRO_BOSSES = ['NP6012', 'NP6023'];

export function NemesisIntro({ bosses, lang }: { bosses: string[]; lang: Lang }) {
  const t = useT();
  const boss = INTRO_BOSSES.find((code) => bosses.includes(code));
  if (!boss) return null;
  return (
    <Box>
      <Text fontWeight="bold" mb={2}>{t('nemesisIntro')}</Text>
      <video key={`${boss}-${lang}`} className="mad-intro-video" src={nemesisIntroUrl(boss, lang)}
        controls playsInline preload="metadata" aria-label={t('nemesisIntro')} />
    </Box>
  );
}
