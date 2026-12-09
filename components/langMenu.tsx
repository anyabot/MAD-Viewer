import { ChevronDownIcon, Flex, HStack, Menu, MenuButton, MenuItem, MenuList, Portal, Text } from '@altterisk/game-hub/ui';
import { Flag } from '@/components/flag';
import type { GameLang } from '@/lib/gameLangStore';

export type LangOption<T extends string> = { value: T; label: string; flag: GameLang };

export function LangMenu<T extends string>({ label, value, options, onChange, onWarm, showLabel = true }: {
  label: string;
  showLabel?: boolean;
  value: T;
  options: LangOption<T>[];
  onChange: (value: T) => void;
  onWarm?: (value: T) => void;
}) {
  const current = options.find((o) => o.value === value) ?? options[0];
  return (
    <Flex align="center" gap={1.5}>
      {showLabel && <Text fontSize="xs" color="gray.500" whiteSpace="nowrap">{label}</Text>}
      <Menu placement="bottom-end">
        <MenuButton aria-label={`${label}: ${current.label}`} h="1.75rem" px={2} borderWidth="1px"
          borderColor="whiteAlpha.200" borderRadius="md" bg="blackAlpha.300" fontSize="xs" color="gray.200"
          _hover={{ bg: 'whiteAlpha.100' }}>
          <HStack spacing={1.5}>
            <Flag lang={current.flag} />
            <Text as="span" whiteSpace="nowrap">{current.label}</Text>
            <ChevronDownIcon color="gray.500" />
          </HStack>
        </MenuButton>
        <Portal>
          <MenuList minW="11rem" fontSize="sm" zIndex="popover">
            {options.map((o) => {
              const active = o.value === value;
              return (
                <MenuItem key={o.value} icon={<Flag lang={o.flag} />} aria-current={active || undefined}
                  color={active ? 'accent.300' : undefined} fontWeight={active ? 'bold' : undefined}
                  onClick={() => onChange(o.value)}
                  onPointerEnter={onWarm && (() => onWarm(o.value))} onFocus={onWarm && (() => onWarm(o.value))}>
                  {o.label}
                </MenuItem>
              );
            })}
          </MenuList>
        </Portal>
      </Menu>
    </Flex>
  );
}
