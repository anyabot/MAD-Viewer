import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/router';
import { SegmentedButtons, SettingRow } from '@altterisk/game-hub';
import { Box, Button, Flex, Text, useToast } from '@altterisk/game-hub/ui';
import { useT } from '@/lib/i18n';
import { hrefFor } from '@/lib/langPath';
import { useSpoilers } from '@/lib/spoilers';

export function SpoilerSetting() {
  const t = useT();
  const { show, setShow } = useSpoilers();
  const [asking, setAsking] = useState(false);
  const cancelRef = useRef<HTMLButtonElement>(null);
  useEffect(() => { if (asking) cancelRef.current?.focus(); }, [asking]);
  return (
    <SettingRow label={t('settingsSpoilers')} hint={t('spoilersHint')}>
      <SegmentedButtons label={t('settingsSpoilers')} selected={show ? 'on' : 'off'}
        options={[{ value: 'off', label: t('settingsHidden') }, { value: 'on', label: t('settingsShown') }]}
        onToggle={(v) => {
          if (v === 'off') { setAsking(false); setShow(false); } else if (!show) setAsking(true);
        }} />
      {asking && (
        <Box role="alertdialog" aria-label={t('spoilersConfirmTitle')} mt={2} p={3} borderWidth="1px" borderColor="red.400"
          borderRadius="md" bg="blackAlpha.300" fontSize="sm">
          <Text fontWeight="bold" mb={1}>{t('spoilersConfirmTitle')}</Text>
          <Text color="gray.300" mb={3}>{t('spoilersConfirmBody')}</Text>
          <Flex gap={2} justify="flex-end">
            <Button ref={cancelRef} size="sm" onClick={() => setAsking(false)}>{t('planCancel')}</Button>
            <Button size="sm" colorScheme="red" onClick={() => { setShow(true); setAsking(false); }}>
              {t('spoilersConfirm')}
            </Button>
          </Flex>
        </Box>
      )}
    </SettingRow>
  );
}

// Leaves a spoiler page for `back` with a warning while spoilers are hidden; `spoiler` is null while unknown.
export function useSpoilerGate(spoiler: boolean | null, back: string): boolean {
  const t = useT();
  const router = useRouter();
  const toast = useToast();
  const { show, ready } = useSpoilers();
  const blocked = ready && !show && spoiler === true;
  useEffect(() => {
    if (!blocked) return;
    toast({ id: 'spoiler-gate', status: 'warning', title: t('spoilersBlocked'), duration: 6000, isClosable: true });
    void router.replace(hrefFor(router, back));
  }, [blocked, back]); // eslint-disable-line react-hooks/exhaustive-deps
  return blocked;
}
