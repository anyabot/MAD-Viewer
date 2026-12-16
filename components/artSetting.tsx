import { SegmentedButtons, SettingRow } from '@altterisk/game-hub';
import { useArtStore } from '@/lib/artStore';
import { useT } from '@/lib/i18n';

export function ArtSetting() {
  const t = useT();
  const store = useArtStore((s) => s.store);
  const setStore = useArtStore((s) => s.setStore);
  return (
    <SettingRow label={t('settingsArt')} hint={t('settingsArtHint')}>
      <SegmentedButtons label={t('settingsArt')} selected={store}
        options={[{ value: 'onestore', label: t('settingsArtUncensored') }, { value: 'google', label: t('settingsArtCensored') }]}
        onToggle={(v) => setStore(v === 'google' ? 'google' : 'onestore')} />
    </SettingRow>
  );
}
