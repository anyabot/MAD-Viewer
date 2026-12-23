// Every control carries a visible name. A fixed set of choices is a segmented
// control or an on/off row; only an open-ended, rig-dependent list is a
// dropdown.
import { Box, CopyIcon, Text } from '@altterisk/game-hub/ui';
import {
  LayerPanel as HubLayerPanel, OverlaySelect as HubOverlaySelect, SegmentedControl,
  ToggleRow as HubToggleRow, type LayerItem, type ViewerIconName,
  type SelectOption,
} from '@altterisk/game-hub/viewer';
import type { Ref } from 'react';
import { useLang, useT, type Localized } from '@/lib/i18n';
import type { StoreKey } from './types';

export {
  ActionButton, ControlRow, ControlSection, SegmentedControl,
  type LayerItem, type SegmentOption, type SelectOption,
} from '@altterisk/game-hub/viewer';

export function CopyImageButton({ onClick, disabled }: { onClick: () => void; disabled: boolean }) {
  const t = useT();
  return (
    <Box as="button" onClick={onClick} disabled={disabled} display="flex" alignItems="center" gap={1.5} px={2} py={1.5}
      borderRadius="md" bg="blackAlpha.600" border="1px solid" borderColor="whiteAlpha.200"
      color={disabled ? 'gray.600' : 'gray.100'} opacity={disabled ? 0.5 : 1} cursor={disabled ? 'not-allowed' : 'pointer'}
      transition="all 0.15s" _hover={disabled ? {} : { bg: 'blackAlpha.800', borderColor: 'whiteAlpha.400' }}>
      <CopyIcon boxSize="14px" />
      <Text fontSize="xs" whiteSpace="nowrap">{t('btnCopyImage')}</Text>
    </Box>
  );
}

export function ToggleRow(props: {
  label: string; value: boolean; onChange: (value: boolean) => void;
}) {
  const t = useT();
  return <HubToggleRow {...props} labels={{ on: t('toggleOn'), off: t('toggleOff') }} />;
}

// Portalled so the viewer's `overflow: hidden` cannot clip the open list.
export function OverlaySelect({ placeholder, ...props }: {
  icon: ViewerIconName;
  value: string;
  options: SelectOption[];
  onChange: (v: string) => void;
  minW?: string;
  label?: string;
  placeholder?: string;
}) {
  const t = useT();
  return <HubOverlaySelect {...props} placeholder={placeholder ?? t('optNone')} />;
}

export function LayerTooltip({ tooltipRef }: { tooltipRef: Ref<HTMLDivElement> }) {
  return (
    <Box ref={tooltipRef} role="tooltip" display="none" position="absolute"
      zIndex={3} pointerEvents="none" maxW="220px" px={2} py={1.5}
      borderRadius="md" bg="blackAlpha.800" color="gray.100" fontSize="xs"
      fontFamily="mono" lineHeight="short" whiteSpace="pre-line" boxShadow="md" />
  );
}

export function LayerPanel(props: {
  items: LayerItem[];
  hidden: Set<string>;
  onSet: (slots: string[], hide: boolean) => void;
  onReset: () => void;
  onClose: () => void;
}) {
  const t = useT();
  return (
    <HubLayerPanel {...props} labels={{
      title: t('layers'),
      hidden: (n) => t('layersHidden', { n }),
      reset: t('layersReset'),
      showAll: t('layersShowAll'),
      close: t('layersClose'),
      filter: t('layersFilter'),
      noMatch: t('layersNoMatch'),
      count: (n) => t('layersCount', { n }),
      showGroup: t('layersShowGroup'),
      hideGroup: t('layersHideGroup'),
      showGroupAria: (group) => t('layersShowGroupAria', { group }),
      hideGroupAria: (group) => t('layersHideGroupAria', { group }),
      showSlot: (slot) => t('layersShowSlot', { slot }),
      hideSlot: (slot) => t('layersHideSlot', { slot }),
    }} />
  );
}

// OneStore ships the uncensored art, Google Play the censored edit.
export const STORE_META: Record<StoreKey, { short: string; label: Localized; image: string }> = {
  onestore: {
    short: 'ONE',
    label: { en: 'ONE store — uncensored', ko: '원스토어 — 무수정', ja: 'ONE store — 無修正', zh: 'ONE store — 无删减' },
    image: 'stores/onestore.png',
  },
  google: {
    short: 'GP',
    label: { en: 'Google Play — censored', ko: '구글 플레이 — 수정판', ja: 'Google Play — 修正版', zh: 'Google Play — 删减版' },
    image: 'stores/google.png',
  },
};

// Static assets are served under the export's base path.
const PUBLIC_BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? '';

// Shown only for skins whose art actually diverges.
export function StoreStrip({ stores, active, onSelect }: {
  stores: StoreKey[]; active: StoreKey; onSelect: (k: StoreKey) => void;
}) {
  const t = useT();
  const lang = useLang();
  if (stores.length < 2) return null;
  return (
    <SegmentedControl<StoreKey> value={active} onChange={onSelect} ariaLabel={t('ariaStoreBuild')}
      options={stores.map((k) => ({
        value: k,
        label: STORE_META[k].short,
        title: STORE_META[k].label[lang],
        image: `${PUBLIC_BASE}/${STORE_META[k].image}`,
      }))} />
  );
}
