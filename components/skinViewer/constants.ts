// Nothing here touches Pixi, Spine or React state, so both the viewer and its
// control surface can import it.
import type { SelectOption } from '@/components/skinViewer/chrome';
import { text, type Lang, type Localized } from '@/lib/i18n';

export const EFFECT_COLOR: Record<string, number> = {
  reaction: 0xff4444,
  region: 0xffaa33,
  physics: 0x44dd88,
  generic: 0x4488ff,
};

export const DRAG_COLOR = 0xffe600;

export const EFFECT_LABEL: Record<string, Localized> = {
  reaction: { en: 'reaction clip', ko: '리액션 클립', ja: 'リアクションクリップ', zh: '反应片段' },
  region: { en: 'region clip', ko: '영역 클립', ja: '範囲クリップ', zh: '区域片段' },
  physics: { en: 'jiggle only — no animation', ko: '흔들림만 — 애니메이션 없음', ja: '揺れのみ — アニメーションなし', zh: '仅晃动 — 无动画' },
  generic: { en: 'generic touch', ko: '일반 터치', ja: '通常タッチ', zh: '通用触摸' },
  // Home-screen outcomes.
  touch: { en: 'variation touch clip', ko: '변형 터치 클립', ja: 'バリエーションのタッチクリップ', zh: '变体触摸片段' },
  jiggle: { en: 'jiggle only', ko: '흔들림만', ja: '揺れのみ', zh: '仅晃动' },
  // Scenario-driven outcomes.
  state: { en: 'state change only — no clip', ko: '상태 변경만 — 클립 없음', ja: '状態変更のみ — クリップなし', zh: '仅状态变化 — 无片段' },
  inert: { en: 'nothing armed here yet', ko: '아직 활성화된 것 없음', ja: 'まだ何も有効になっていない', zh: '此处尚未启用任何内容' },
};

// The Free play lanes only: driven playback puts a clip on the track its own
// name declares, via `spineTrack`.
export const TRACK_BODY = 0;
export const TRACK_FACE = 1;
export const TRACK_OVERLAY = 2;
// SkeletonCharacterAnimation.SetMouth's track; its alpha follows the voice envelope.
export const TRACK_MOUTH = 100;

// This composition uses the widest authored CutsceneOffset key even when the
// viewer panel itself is narrower than the game's long-screen presentation.
export const WIDE_CUTSCENE_STAGING_SKINS = new Set(['ds_ch0022']);

// World width the game's camera frames at `cam` scale 1, in skeleton units.
// Only the width is fixed; the height is this over the display aspect.
export const REFERENCE_VIEW_WIDTH = 3840;

// The same factor drives the Spine clock, the idle timers and the voice.
const SPEEDS = [0.5, 0.75, 1, 1.5, 2, 3, 4];

export function speedOptions(lang: Lang): SelectOption[] {
  return SPEEDS.map((rate) => ({
    value: String(rate),
    label: `${rate}x`,
    hint: rate === 1 ? text(lang, 'optAuthoredSpeed') : undefined,
  }));
}

// Seconds after a lobby line is staged during which a touch is refused, so a
// double-tap does not restage the same line twice.
export const TOUCH_INTERRUPT_DELAY = 0.5;

// Particle units -> skeleton units for an emote. A prefab authors only the
// ratios inside itself, so this sets the absolute size: chosen so an emote
// reads as a bubble over the head rather than across the body.
export const EMOTE_UNIT_SCALE = 4;

// Upper bound only; `maxExportDim` lowers it to the device's texture limit.
export const MAX_EXPORT_DIM = 16384;

// Position in the sorted per-attachment source-pixel scales.
export const EXPORT_SCALE_PERCENTILE = 0.1;

export { RECORD_MAX_DIM as MAX_RECORD_DIM } from '@altterisk/game-hub/capture';

// Affections namespace with "/" (lobby/idle); standings use a numeric prefix
// ("00_idle_normal", "01_anger").
export function animGroup(name: string): string {
  const slash = name.indexOf('/');
  if (slash > 0) return name.slice(0, slash);
  const m = /^(\d+)_/.exec(name);
  return m ? m[1] : '';
}

const FACE_GROUPS = new Set(['01', 'mouth']);

export function isFaceAnim(name: string): boolean {
  return FACE_GROUPS.has(animGroup(name));
}

// "01_anger" -> "anger".
export function animLabel(name: string): string {
  return name.replace(/^\d+_/, '').replace(/^[^/]+\//, '');
}

// Shoelace area of a flat [x,y,...] polygon, which picks the most specific
// touch region when several overlap.
export function polygonArea(verts: ArrayLike<number>): number {
  let sum = 0;
  for (let i = 0; i < verts.length; i += 2) {
    const j = (i + 2) % verts.length;
    sum += verts[i] * verts[j + 1] - verts[j] * verts[i + 1];
  }
  return Math.abs(sum) / 2;
}

export function pickDefault(names: string[], preferred?: string): string {
  if (preferred && names.includes(preferred)) return preferred;
  return names[0] ?? '';
}

// Filed under the animation group, by a stable sort since `animations` arrives
// in skeleton order. A rig with one group gets no headings.
export function groupedOptions(names: string[]): SelectOption[] {
  const groups = Array.from(new Set(names.map(animGroup)));
  const showGroup = groups.length > 1;
  const order = new Map(groups.map((g, i) => [g, i]));
  return names
    .map((n, i) => ({ n, i }))
    .sort((a, b) => (showGroup
      ? (order.get(animGroup(a.n))! - order.get(animGroup(b.n))!) || (a.i - b.i)
      : a.i - b.i))
    .map(({ n }) => ({
      value: n,
      label: animLabel(n),
      group: showGroup && animGroup(n) ? animGroup(n) : undefined,
    }));
}
