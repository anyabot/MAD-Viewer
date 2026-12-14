import { Box, Button, ButtonGroup, Flex } from '@altterisk/game-hub/ui';
import {
  createPixiApp, guardClippingSlot, loadSkeletonData, type PixiAppHandle,
} from '@altterisk/game-hub/spine';
import { CanvasStage } from '@altterisk/game-hub/viewer';
import { useEffect, useRef, useState } from 'react';

import { LayerTooltip } from '@/components/skinViewer/chrome';
import { LayersButton, LayersPanel, useLayers } from '@/components/skinViewer/useLayers';
import { mixFor } from '@/lib/audioBus';
import { playFrom, voiceClipUrls } from '@/lib/cdn';
import type { HubArt, HubClip, HubImage, HubPhoto, HubPlaced, HubRoom } from '@/lib/data';
import { useT } from '@/lib/i18n';
import { loadEventArchive, urlFor } from '@/lib/skinArchive';

type Frame = [number, number];
type Over = { x?: number; y?: number; alpha?: number; active?: number };

export function hubStem(tab?: string): string | undefined {
  return tab?.replace(/_Tab$/, '');
}

function sampleIndex(clip: HubClip, time: number): number {
  const length = Object.values(clip.tracks)[0]?.length ?? 1;
  return Math.max(0, Math.min(length - 1, Math.floor(time * clip.rate + 1e-6)));
}

function trackOf(clip: HubClip, path: string, index: number): Over {
  const get = (name: string) => clip.tracks[`${path}.${name}`]?.[index];
  return { x: get('x'), y: get('y'), alpha: get('alpha'), active: get('active') };
}

function percent(value: number, total: number): string {
  return `${(value / total) * 100}%`;
}

function placedStyle(item: HubPlaced, [fw, fh]: Frame, over: Over = {}, origin?: Frame) {
  const [w, h] = item.size;
  const x = over.x !== undefined && origin ? origin[0] + over.x : item.x;
  const y = over.y !== undefined && origin ? origin[1] + over.y : item.y;
  return {
    left: percent(x - item.pivot[0] * w, fw),
    bottom: percent(y - item.pivot[1] * h, fh),
    width: percent(w, fw),
    height: percent(h, fh),
    transformOrigin: `${item.pivot[0] * 100}% ${(1 - item.pivot[1]) * 100}%`,
    transform: `rotate(${-item.rotation}deg) scale(${item.scale[0]}, ${item.scale[1]})`,
  };
}

function applyImage(el: HTMLElement | null, image: HubImage, frame: Frame, over: Over) {
  if (!el) return;
  const style = placedStyle(image, frame, over, image.origin);
  el.style.left = style.left;
  el.style.bottom = style.bottom;
  el.style.opacity = String(over.alpha ?? image.alpha);
  el.style.display = (over.active ?? (image.active ? 1 : 0)) ? 'block' : 'none';
}

function HubImg({ image, frame, src, imgRef }: {
  image: HubImage; frame: Frame; src: string; imgRef: (el: HTMLImageElement | null) => void;
}) {
  return (
    <Box as="img" ref={imgRef} src={src} alt="" draggable={false} position="absolute" maxW="none"
      pointerEvents="none" opacity={image.alpha} display={image.active ? 'block' : 'none'}
      style={placedStyle(image, frame)} />
  );
}

function useArchiveUrls(key: string, names: string[]): Record<string, string> | null {
  const [urls, setUrls] = useState<Record<string, string> | null>(null);
  const wanted = names.join('\n');
  useEffect(() => {
    let live = true;
    setUrls(null);
    loadEventArchive(key).then((files) => {
      if (live) setUrls(Object.fromEntries(wanted.split('\n').map((n) => [n, urlFor(`event:${key}`, files, n)])));
    }).catch(() => { if (live) setUrls(null); });
    return () => { live = false; };
  }, [key, wanted]);
  return urls;
}

export function HubPhotoView({ photo }: { photo: HubPhoto }) {
  const frame = photo.size as Frame;
  const sprites = [...new Set([photo.sprite, ...(photo.clip.sprites ?? []), ...photo.images.map((i) => i.sprite)])];
  const urls = useArchiveUrls(photo.key, sprites.map((s) => `${s}.png`));
  const baseRef = useRef<HTMLImageElement | null>(null);
  const imageRefs = useRef<Record<string, HTMLImageElement | null>>({});

  useEffect(() => {
    if (!urls) return undefined;
    const start = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const { clip } = photo;
      const time = ((now - start) / 1000) % clip.duration;
      const index = sampleIndex(clip, time);
      const sprite = clip.sprites?.[clip.tracks['.sprite']?.[index] ?? -1];
      const base = baseRef.current;
      if (base && sprite && base.dataset.sprite !== sprite) {
        base.src = urls[`${sprite}.png`];
        base.dataset.sprite = sprite;
      }
      for (const image of photo.images) {
        applyImage(imageRefs.current[image.path], image, frame, trackOf(clip, image.path, index));
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [photo, urls, frame]);

  if (!urls) return null;
  return (
    <Box position="relative" w="100%" maxW="420px" style={{ aspectRatio: `${frame[0]} / ${frame[1]}` }}>
      <Box as="img" ref={baseRef} src={urls[`${photo.sprite}.png`]} alt="" draggable={false}
        position="absolute" inset={0} w="100%" h="100%" maxW="none" />
      {photo.images.map((image) => (
        <HubImg key={image.path} image={image} frame={frame} src={urls[`${image.sprite}.png`]}
          imgRef={(el) => { imageRefs.current[image.path] = el; }} />
      ))}
    </Box>
  );
}

type Transition = {
  phase: 'idle' | 'close' | 'open';
  time: number;
  selected: number;
  displayed: number;
  applied: boolean;
};

export function HubRoomView({ room }: { room: HubRoom }) {
  const t = useT();
  const frame = room.size as Frame;
  const { door } = room;
  const sprites = [...new Set([room.rooms.bright.sprite, room.rooms.dark.sprite,
    ...door.images.map((i) => i.sprite), ...room.shadow.images.map((i) => i.sprite)])];
  const urls = useArchiveUrls(room.key, [...sprites.map((s) => `${s}.png`), ...room.sfx.map((s) => `${s}.ogg`)]);
  const hostRef = useRef<HTMLDivElement>(null);
  const doorRefs = useRef<Record<string, HTMLImageElement | null>>({});
  const selectRef = useRef<((step: number) => void) | null>(null);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [displayed, setDisplayed] = useState(0);
  const [selected, setSelected] = useState(0);
  const layers = useLayers();
  const layersRef = useRef(layers);
  layersRef.current = layers;
  const doorFrame = door.size as Frame;

  useEffect(() => {
    if (!urls) return undefined;
    let destroyed = false;
    let pixi: PixiAppHandle | null = null;
    let detachHover: (() => void) | null = null;
    const surface = hostRef.current;
    setReady(false);
    setError(null);
    setDisplayed(0);
    setSelected(0);
    const state: Transition = { phase: 'idle', time: 0, selected: 0, displayed: 0, applied: true };
    const voice = new Audio();
    const sounds = room.sfx.map((name) => urls[`${name}.ogg`]);

    const doorAt = (clip: HubClip, time: number) => {
      const index = sampleIndex(clip, time);
      for (const image of door.images) {
        applyImage(doorRefs.current[image.path], image, doorFrame, trackOf(clip, image.path, index));
      }
    };

    (async () => {
      const PIXI = await import('pixi.js');
      const spineModule = await import('@esotericsoftware/spine-pixi-v8') as any;
      const archive = `event:${room.key}`;
      const files = await loadEventArchive(room.key);
      const skeletonData = await loadSkeletonData({
        PIXI, spine: spineModule, name: archive, files, atlas: room.rig.atlas, skeleton: room.rig.skel,
        scale: room.rig.dataScale,
      });
      const spine = new spineModule.Spine({ skeletonData });
      guardClippingSlot(spine);
      layersRef.current.store.bind(spine);
      spine.state.setAnimation(0, room.steps[0], true);
      spine.update(0);
      const shadows = await Promise.all(room.shadow.images.map(async (image) => {
        const img = new Image();
        img.src = urls[`${image.sprite}.png`];
        await img.decode();
        const sprite = new PIXI.Sprite(PIXI.Texture.from(img));
        sprite.anchor.set(image.pivot[0], 1 - image.pivot[1]);
        return { image, sprite };
      }));
      if (destroyed) return;
      pixi = await createPixiApp({ PIXI, host: surface!, cancelled: () => destroyed });
      if (!pixi) return;
      const { app } = pixi;
      const actor = new PIXI.Container();
      shadows.forEach(({ sprite }) => actor.addChild(sprite));
      actor.addChild(spine);
      app.stage.addChild(actor);

      const layout = () => {
        const s = surface!.clientWidth / frame[0];
        actor.position.set(room.rig.x * s, (frame[1] - room.rig.y) * s);
        actor.scale.set(s);
        spine.scale.set(room.rig.ppu);
        shadows.forEach(({ image, sprite }) => {
          sprite.width = image.size[0] * image.scale[0];
          sprite.height = image.size[1] * image.scale[1];
        });
      };
      layout();
      app.renderer.on('resize', layout);
      const point = { x: 0, y: 0 };
      spine.afterUpdateWorldTransforms = () => {
        const at = spine.getBonePosition(room.shadow.bone, point);
        if (!at) return;
        shadows.forEach(({ image, sprite }) => {
          sprite.position.set(at.x * room.rig.ppu + image.x, at.y * room.rig.ppu - image.y);
        });
      };

      const pose = (step: number) => {
        const entry = spine.state.setAnimation(0, room.steps[step], true);
        entry.mixDuration = 0;
      };
      const fire = (clip: HubClip, from: number, to: number) => {
        for (const event of clip.events ?? []) {
          if (event.time < from || event.time >= to) continue;
          if (event.name === 'PlaySFXByIndex' && sounds[event.int]) {
            const sound = new Audio(sounds[event.int]);
            sound.volume = mixFor('sfx');
            void sound.play().catch(() => {});
          }
          if (event.name === 'OnTransitionClosed' && !state.applied) {
            state.applied = true;
            state.displayed = state.selected;
            pose(state.displayed);
            setDisplayed(state.displayed);
          }
          if (event.name === 'PlayTransitionVoice' && room.voices.ids.length) {
            const id = room.voices.ids[Math.floor(Math.random() * room.voices.ids.length)];
            void voiceClipUrls(room.voices.folder, id).then((list) => { voice.volume = mixFor('voice'); return playFrom(voice, list); });
          }
        }
      };
      const beginClosing = () => {
        state.phase = 'close';
        state.time = 0;
        state.applied = false;
        fire(door.close, 0, 1e-6);
      };
      selectRef.current = (step: number) => {
        if (step === state.selected) return;
        state.selected = step;
        setSelected(step);
        if (state.phase === 'idle') beginClosing();
      };

      doorAt(door.open, door.open.duration);
      app.ticker.add((ticker: any) => {
        if (state.phase === 'idle') return;
        const dt = Math.min(0.1, ticker.deltaMS / 1000);
        let clip = state.phase === 'close' ? door.close : door.open;
        const from = state.time;
        state.time += dt;
        fire(clip, Math.max(from, 1e-6), Math.min(state.time, clip.duration) + 1e-6);
        if (state.time >= clip.duration && state.phase === 'close') {
          state.phase = 'open';
          state.time -= clip.duration;
          clip = door.open;
          fire(clip, 0, state.time + 1e-6);
        }
        if (state.time >= clip.duration && state.phase === 'open') {
          doorAt(clip, clip.duration);
          state.phase = 'idle';
          if (state.selected !== state.displayed) beginClosing();
          return;
        }
        doorAt(clip, state.time);
      });
      layersRef.current.store.show([{ spine, module: spineModule }]);
      detachHover = layersRef.current.attachHover(app, app.canvas);
      setReady(true);
    })().catch((e) => { if (!destroyed) setError(String(e)); });

    return () => {
      destroyed = true;
      selectRef.current = null;
      voice.pause();
      detachHover?.();
      layersRef.current.store.show([]);
      if (pixi) for (const child of [...pixi.app.stage.children]) child.destroy({ children: true });
      pixi?.dispose();
    };
  }, [room, urls, frame, door, doorFrame]);

  const background = displayed === 0 ? room.rooms.bright : room.rooms.dark;
  return (
    <Box w="100%" maxW="360px">
      <Box position="relative" w="100%" overflow="hidden" borderRadius="md" bg="blackAlpha.400"
        style={{ aspectRatio: `${frame[0]} / ${frame[1]}` }}>
        {urls && (
          <Box as="img" src={urls[`${background.sprite}.png`]} alt="" draggable={false} position="absolute"
            maxW="none" style={placedStyle(background, frame)} />
        )}
        <CanvasStage hostRef={hostRef} ready={ready} error={error} position="absolute" inset={0} />
        {urls && door.images.map((image) => (
          <HubImg key={image.path} image={image} frame={doorFrame} src={urls[`${image.sprite}.png`]}
            imgRef={(el) => { doorRefs.current[image.path] = el; }} />
        ))}
        <LayerTooltip tooltipRef={layers.tooltipRef} />
      </Box>
      <Flex mt={2} gap={2} wrap="wrap">
        <ButtonGroup size="sm" isAttached variant="outline" isDisabled={!ready}>
          {room.steps.map((name, step) => (
            <Button key={name} isActive={selected === step} title={name} onClick={() => selectRef.current?.(step)}
              aria-label={t('hubStep', { n: step })}>
              {step}
            </Button>
          ))}
        </ButtonGroup>
        <LayersButton layers={layers} />
      </Flex>
      {layers.open && <Box mt={2}><LayersPanel layers={layers} /></Box>}
    </Box>
  );
}

export function HubArtView({ art }: { art: HubArt }) {
  return art.kind === 'room' ? <HubRoomView room={art} /> : <HubPhotoView photo={art} />;
}
