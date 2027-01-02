// The game's own item slot: a plate, the art, the grade-coloured band, and on equipment and vouchers the tier in the corner.
import type { ComponentProps } from 'react';
import NextLink from '@/components/appLink';
import { Box, Text } from '@altterisk/game-hub/ui';

type BoxProps = Omit<ComponentProps<typeof Box>, 'manifest' | 'name'>;
import { GameIcon } from '@/components/gameIcon';
import { resolveIcon, type IconGroup, type IconManifest } from '@/lib/icons';

/** `Item_Data.item_grade` -> the tint the client puts on the slot band. */
export const ITEM_GRADE_COLOR: Record<number, string> = {
  1: '#ECECEC',
  2: '#7ED62B',
  3: '#00B0FF',
  4: '#B530FF',
  5: '#FFDF00',
};

const UNGRADED_COLOR = '#CFD3DE';

const PLATE = '#A6A9BE';
// the tier number is the same two-stop gradient at every tier; only the band carries the grade colour
const TIER_GRADIENT = 'linear(to-b, #53A5FF, #39FFF2)';

// The band bleeds into the frame and is clipped with it. It stays under the art:
// at list size the art would lose its lower third if the band covered it.
const BAND_HEIGHT = '29%';
// The client's own band. Its shading is in the alpha channel over flat white,
// so a mask filled with the grade colour is what the client draws, and it is
// stretched rather than fitted — the sprite is 256x49 in a 3:1 box.
const BAND_SPRITE = 'Slot_Item_Grade_Bg';

function compactCount(count: string | number): string {
  const n = typeof count === 'number' ? count : Number(count);
  if (!Number.isFinite(n) || Math.abs(n) < 10000) return String(count);
  const [div, unit] = Math.abs(n) >= 1e6 ? [1e6, 'M'] : [1e3, 'K'];
  return `${Number((n / div).toFixed(1))}${unit}`;
}

function bandMask(url: string) {
  return {
    maskImage: `url("${url}")`, maskSize: '100% 100%', maskRepeat: 'no-repeat',
    WebkitMaskImage: `url("${url}")`, WebkitMaskSize: '100% 100%',
    WebkitMaskRepeat: 'no-repeat',
  };
}

export function ItemIcon({
  manifest, group, name, names, grade, tier, count, size = 7, title, href, ...rest
}: {
  manifest: IconManifest | null;
  group: IconGroup;
  name?: string | null;
  names?: (string | null | undefined)[];
  /** Nothing below 1 — an ungraded item is drawn on a bare plate, as in game. */
  grade?: number | null;
  // only equipment and vouchers carry one; the game prints it in the corner and nothing for any other item
  tier?: number | null;
  /** Drawn where the game draws a stack count, over the band. */
  count?: string | number | null;
  size?: BoxProps['boxSize'];
  title?: string;
  href?: string;
} & Omit<BoxProps, 'children'>) {
  const color = (grade && ITEM_GRADE_COLOR[grade]) || UNGRADED_COLOR;
  const band = resolveIcon(manifest, 'ui', [BAND_SPRITE]);
  return (
    // the text sizes are fractions of the slot, so the slot is the query
    // container — one component covers a 22px preview and a 40px row
    <Box position="relative" boxSize={size} flexShrink={0} overflow="hidden"
      borderRadius="15%" bg={PLATE} borderWidth="1px" borderColor="whiteAlpha.800"
      style={{ containerType: 'size' }}
      title={count != null && compactCount(count) !== String(count)
        ? `${title ? `${title} ` : ''}×${Number(count).toLocaleString()}` : title}
      {...(href ? { as: NextLink, href, tabIndex: -1, _hover: { borderColor: 'accent.300' } } : {})} {...rest}>
      <Box position="absolute" left="-1px" right="-1px" bottom="-1px"
        h={BAND_HEIGHT} bg={color}
        style={band ? bandMask(band) : undefined} borderRadius={band ? undefined : '1px'} />
      {/* the game insets the art 10px inside its 160px slot */}
      <Box position="absolute" inset="6.25%">
        <GameIcon manifest={manifest} group={group} name={name} names={names}
          size="100%" reserve={false} />
      </Box>
      {tier ? (
        <Box position="absolute" top="3%" left="6%" lineHeight={1} textAlign="center">
          <Text lineHeight={0.9} fontWeight="extrabold" fontSize="34cqh" bgGradient={TIER_GRADIENT} bgClip="text"
            color="transparent" style={{ WebkitTextStroke: '0.025em rgba(8, 18, 32, 0.85)' }}>
            {tier}
          </Text>
          <Text className="mad-tier-label" lineHeight={1} fontWeight="extrabold" fontSize="9cqh" color="#0B0F18" letterSpacing="0.02em">
            TIER
          </Text>
        </Box>
      ) : null}
      {count ? (
        <Text position="absolute" right="5%" bottom="1%" lineHeight={1} fontWeight="bold"
          fontSize="clamp(30cqh, 10.4px, 38cqh)" color="white" textShadow="0 1px 2px rgba(0,0,0,0.6)"
          whiteSpace="nowrap">
          {compactCount(count)}
        </Text>
      ) : null}
    </Box>
  );
}
