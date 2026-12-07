import type { ReactNode } from 'react';
import type { GameLang } from '@/lib/gameLangStore';

function star(cx: number, cy: number, r: number, turn = 0, points = 5, inner = 0.382): string {
  const step = Math.PI / points;
  const start = -Math.PI / 2 + turn;
  return Array.from({ length: points * 2 }, (_, i) => {
    const radius = i % 2 ? r * inner : r;
    const a = start + i * step;
    return `${(cx + radius * Math.cos(a)).toFixed(2)},${(cy + radius * Math.sin(a)).toFixed(2)}`;
  }).join(' ');
}

function towards(fromX: number, fromY: number, toX: number, toY: number): number {
  return Math.atan2(toY - fromY, toX - fromX) + Math.PI / 2;
}

const TRIGRAMS: [number, number, number][] = [[-1, -1, -33.69], [1, -1, 33.69], [-1, 1, 33.69], [1, 1, -33.69]];

const FLAGS: Record<GameLang, ReactNode> = {
  en: (
    <>
      <rect width="30" height="20" fill="#fff" />
      {[0, 2, 4, 6, 8, 10, 12].map((i) => <rect key={i} y={(i * 20) / 13} width="30" height={20 / 13} fill="#b22234" />)}
      <rect width="13" height={(7 * 20) / 13} fill="#3c3b6e" />
      {[0, 1, 2, 3].flatMap((row) => [0, 1, 2, 3, 4].map((col) => (
        <circle key={`${row}-${col}`} cx={1.5 + col * 2.5 + (row % 2) * 1.25} cy={1.6 + row * 2.6} r="0.55" fill="#fff" />
      )))}
    </>
  ),
  ko: (
    <>
      <rect width="30" height="20" fill="#fff" />
      <g transform="translate(15 10) rotate(33.69)">
        <circle r="5" fill="#0047a0" />
        <path d="M-5 0A5 5 0 0 1 5 0A2.5 2.5 0 0 1 0 0A2.5 2.5 0 0 0-5 0Z" fill="#cd2e3a" />
      </g>
      {TRIGRAMS.map(([x, y, a]) => (
        <g key={`${x}${y}`} transform={`translate(${15 + x * 9.2} ${10 + y * 6.1}) rotate(${a})`} fill="#000">
          <rect x="-2" y="-1.6" width="4" height="0.7" />
          <rect x="-2" y="-0.35" width="4" height="0.7" />
          <rect x="-2" y="0.9" width="4" height="0.7" />
        </g>
      ))}
    </>
  ),
  ja: (
    <>
      <rect width="30" height="20" fill="#fff" />
      <circle cx="15" cy="10" r="6" fill="#bc002d" />
    </>
  ),
  'zh-Hans': (
    <>
      <rect width="30" height="20" fill="#de2910" />
      <g fill="#ffde00">
        <polygon points={star(5, 5, 3)} />
        {([[10, 2], [12, 4], [12, 7], [10, 9]] as const).map(([x, y]) => (
          <polygon key={`${x}${y}`} points={star(x, y, 1, towards(x, y, 5, 5))} />
        ))}
      </g>
    </>
  ),
  'zh-Hant': (
    <>
      <rect width="30" height="20" fill="#fe0000" />
      <rect width="15" height="10" fill="#000095" />
      <polygon points={star(7.5, 5, 3.75, 0, 12, 0.6)} fill="#fff" />
      <circle cx="7.5" cy="5" r="2.1" fill="#000095" />
      <circle cx="7.5" cy="5" r="1.8" fill="#fff" />
    </>
  ),
  th: (
    <>
      <rect width="30" height="20" fill="#a51931" />
      <rect y="3.33" width="30" height="13.34" fill="#f4f5f8" />
      <rect y="6.67" width="30" height="6.66" fill="#2d2a4a" />
    </>
  ),
  es: (
    <>
      <rect width="30" height="20" fill="#aa151b" />
      <rect y="5" width="30" height="10" fill="#f1bf00" />
    </>
  ),
};

export function Flag({ lang }: { lang: GameLang }) {
  return (
    <svg className="mad-flag" viewBox="0 0 30 20" width="20" height="14" aria-hidden="true" focusable="false"
      preserveAspectRatio="none">
      {FLAGS[lang]}
    </svg>
  );
}
