import { useMemo, useState } from 'react';
import { Select } from '@altterisk/game-hub/ui';

import EventBoxArt from '@/components/eventBoxArt';
import { characterName } from '@/lib/characters';
import type { CharacterData, EventArt } from '@/lib/data';
import { pick, useLang, type Localized } from '@/lib/i18n';

const PIECE_NAME: Record<string, Localized> = {
  BOOK: { en: 'Magazine', ko: '잡지', ja: '雑誌', zh: '杂志' },
  COMPUTER: { en: 'Computer', ko: '컴퓨터', ja: 'コンピューター', zh: '电脑' },
  EV: { en: 'Elevator door', ko: '엘리베이터 문', ja: 'エレベーターの扉', zh: '电梯门' },
  EV_OLD: { en: 'Old elevator', ko: '구형 엘리베이터', ja: '旧型エレベーター', zh: '老式电梯' },
};

// One of the event's own unit rigs at a time; the surface lays every rig out in a single row.
export default function EventUnits({ art, chars }: { art: EventArt; chars: CharacterData | null }) {
  const lang = useLang();
  const units = useMemo(() => [...art.units ?? []].sort((a, b) => Number(!a.code) - Number(!b.code)), [art]);
  const [asset, setAsset] = useState(units[0]?.asset ?? '');
  const shown = useMemo(() => ({
    key: art.key, rigs: units.filter((u) => u.asset === asset), chibis: [], stickers: [],
  }), [art.key, units, asset]);
  const label = (code: string | undefined, asset: string) => {
    const entry = code ? chars?.characters[code] ?? null : null;
    const piece = PIECE_NAME[asset.replace(/^EV\d+_+(LOBBY_)?/, '')];
    const name = entry ? `${characterName(entry, lang)} (${code})` : piece ? pick(piece, lang) : code ?? asset;
    const twins = code ? units.filter((u) => u.code === code) : [];
    return twins.length > 1 ? `${name} ${twins.findIndex((u) => u.asset === asset) + 1}` : name;
  };
  if (!units.length) return null;
  return (
    <>
      <Select size="sm" maxW="sm" mb={2} value={asset} onChange={(e) => setAsset(e.target.value)}>
        {units.map((u) => <option key={u.asset} value={u.asset}>{label(u.code, u.asset)}</option>)}
      </Select>
      <EventBoxArt art={shown} />
    </>
  );
}
