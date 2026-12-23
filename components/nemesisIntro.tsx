import { useEffect, useState } from 'react';
import { Box, Text } from '@altterisk/game-hub/ui';
import { nemesisIntroUrl } from '@/lib/cdn';
import { loadNemesisIntros, type NemesisIntroIndex } from '@/lib/data';
import { useT, type Lang } from '@/lib/i18n';

export function NemesisIntro({ bosses, lang }: { bosses: string[]; lang: Lang }) {
  const t = useT();
  const [intros, setIntros] = useState<NemesisIntroIndex>({});
  useEffect(() => {
    loadNemesisIntros().then(setIntros).catch(() => setIntros({}));
  }, []);
  const boss = bosses.find((code) => intros[code]?.length);
  if (!boss) return null;
  const spoken = intros[boss].includes(lang) ? lang : intros[boss][0];
  return (
    <Box>
      <Text fontWeight="bold" mb={2}>{t('nemesisIntro')}</Text>
      <video key={`${boss}-${spoken}`} className="mad-intro-video" src={nemesisIntroUrl(boss, spoken)}
        controls playsInline preload="metadata" aria-label={t('nemesisIntro')} />
    </Box>
  );
}
