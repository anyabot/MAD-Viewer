import { volumeFor, volumeSetting } from '@altterisk/game-hub';

export type AudioKind = 'voice' | 'music' | 'sfx';

// Every viewer player is created here so a recording can tap all of them at once.
const players = new Set<HTMLAudioElement>();
const sources = new Map<HTMLAudioElement, MediaElementAudioSourceNode>();
const kinds = new Map<HTMLAudioElement, AudioKind>();
const bases = new Map<HTMLAudioElement, number>();
let context: AudioContext | null = null;
let capture: MediaStreamAudioDestinationNode | null = null;
let listening = false;

// Sound effects follow the master level only.
export function mixFor(kind: AudioKind): number {
  return kind === 'sfx' ? volumeSetting.get().master : volumeFor(kind);
}

function apply(player: HTMLAudioElement) {
  player.volume = Math.min(1, Math.max(0, (bases.get(player) ?? 1) * mixFor(kinds.get(player) ?? 'sfx')));
}

export function busAudio(kind: AudioKind): HTMLAudioElement {
  const player = new Audio();
  // A streamed clip loaded without this is opaque to Web Audio and captures as silence.
  player.crossOrigin = 'anonymous';
  players.add(player);
  kinds.set(player, kind);
  apply(player);
  if (!listening) {
    listening = true;
    volumeSetting.subscribe(() => { for (const p of players) apply(p); });
  }
  if (capture) route(player);
  return player;
}

// The script's own level (0 to 1); the reader's volume settings are applied on top.
export function setLevel(player: HTMLAudioElement, level: number) {
  bases.set(player, Math.min(1, Math.max(0, level)));
  apply(player);
}

export function levelOf(player: HTMLAudioElement): number {
  return bases.get(player) ?? 1;
}

function route(player: HTMLAudioElement) {
  if (!context || !capture) return;
  let source = sources.get(player);
  if (!source) {
    source = context.createMediaElementSource(player);
    source.connect(context.destination);
    sources.set(player, source);
  }
  source.connect(capture);
}

/** Call from a user gesture: routing starts the context the players now feed. */
export function captureAudioTracks(): MediaStreamTrack[] {
  if (typeof AudioContext === 'undefined') return [];
  try {
    if (!context) context = new AudioContext();
    if (!capture) {
      capture = context.createMediaStreamDestination();
      // Chrome's muxer writes nothing until the audio track carries samples.
      const silence = context.createConstantSource();
      silence.offset.value = 0;
      silence.connect(capture);
      silence.start();
    }
    for (const player of players) route(player);
    void context.resume().catch(() => { /* resumes on the next gesture */ });
    return capture.stream.getAudioTracks();
  } catch {
    return [];
  }
}
