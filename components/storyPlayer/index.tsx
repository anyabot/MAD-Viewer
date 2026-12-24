import { useCallback, useEffect, useRef, useState } from 'react';
import { Box, Button, Center, Flex, HStack, Spinner, Text, VStack, Wrap, WrapItem } from '@altterisk/game-hub/ui';
import { createPixiApp, type PixiAppHandle } from '@altterisk/game-hub/spine';
import NextLink from 'next/link';
import { useRouter } from 'next/router';
import { hrefFor } from '@/lib/langPath';
import {
  loadSceneAudio, loadSkinList, loadStoryBattles, loadStoryFx, loadStoryScript, loadStoryScriptIndex, type BondSceneKind, type StoryBark, type StoryPart,
} from '@/lib/data';
import type { FxIndex } from './fx';
import { playBgm, stopBgm, stopSfx } from '@/lib/sceneAudio';
import { loadEmoticons } from '@/lib/emoticons';
import { gameText, useGameLang } from '@/lib/gameText';
import { useT } from '@/lib/i18n';
import { useArtStore } from '@/lib/artStore';
import { LayerTooltip, StoreStrip } from '@/components/skinViewer/chrome';
import { STORE_KEYS } from '@/components/skinViewer/types';
import { LayersButton, LayersPanel, useLayers } from '@/components/skinViewer/useLayers';
import { GameUi } from './gameUi';
import { StoryRuntime, type PrinterId, type StoryUi } from './runtime';
import { SCENE_H, SCENE_W, StoryStage } from './stage';
import { hasStoreArt } from './storeArt';

type Printed = { author: string; actor: string | null; text: string; printer: PrinterId };
const REVEAL_MS = 22;
const THEATER_FRAME = { position: 'fixed', inset: 0, zIndex: 'var(--hub-z-theater)', bg: 'black', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' } as const;
// An upright phone turns the landscape scene so it fills the screen.
const THEATER_CSS = `.mad-story-theater-stage { width: min(100vw, calc(100dvh * ${SCENE_W} / ${SCENE_H})); flex-shrink: 0; touch-action: manipulation; }
@media (orientation: portrait) and (pointer: coarse) { .mad-story-theater-stage { width: min(100dvh, calc(100vw * ${SCENE_W} / ${SCENE_H})); transform: rotate(90deg); } }`;

// Sharp on dense screens, never past the scene's own reference width.
function densityFor(host: HTMLElement): number {
  return Math.max(1, Math.min(window.devicePixelRatio || 1, (SCENE_W * 100) / Math.max(host.clientWidth, 1)));
}

export default function StoryPlayer({ parts }: { parts: StoryPart[] }) {
  const partsKey = JSON.stringify(parts);
  const t = useT();
  const router = useRouter();
  const lang = useGameLang();
  const frameRef = useRef<HTMLDivElement>(null);
  const hostRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<(() => void) | null>(null);
  const runtimeRef = useRef<StoryRuntime | null>(null);
  const printerRef = useRef<HTMLDivElement>(null);
  const revealRef = useRef<{ full: number; shown: number; speed: number }>({ full: 0, shown: 0, speed: 1 });
  const revealedRef = useRef<(() => void) | null>(null);
  const [line, setLine] = useState<Printed | null>(null);
  const [shown, setShown] = useState(0);
  const [choices, setChoices] = useState<{ options: string[]; pick: (i: number) => void } | null>(null);
  const [place, setPlace] = useState<string | null>(null);
  const [missing, setMissing] = useState<[string, number][]>([]);
  const [state, setState] = useState<'loading' | 'playing' | 'done' | 'error'>('loading');
  const [error, setError] = useState<string | null>(null);
  const [run, setRun] = useState(0);
  const [sound, setSound] = useState(true);
  const [fxIndex, setFxIndex] = useState<FxIndex | null>(null);
  const [bark, setBark] = useState<StoryBark | null>(null);
  const [scene, setScene] = useState<{ kind: BondSceneKind; skin?: string; resume: () => void } | null>(null);
  const [theater, setTheater] = useState(false);
  const [uiHidden, setUiHidden] = useState(false);
  const [storeArt, setStoreArt] = useState(false);
  const store = useArtStore((s) => s.store);
  const setStore = useArtStore((s) => s.setStore);
  const stageRef = useRef<StoryStage | null>(null);
  const layers = useLayers();
  const layersRef = useRef(layers);
  layersRef.current = layers;
  const soundRef = useRef(sound);
  soundRef.current = sound;

  useEffect(() => {
    let destroyed = false;
    let pixi: PixiAppHandle | null = null;
    let stage: StoryStage | null = null;
    let runtime: StoryRuntime | null = null;
    let detachHover: (() => void) | null = null;
    const host = hostRef.current!;
    setState('loading');
    setLine(null);
    setChoices(null);
    setPlace(null);
    setMissing([]);
    setBark(null);
    setScene(null);
    setStoreArt(false);

    const sequence = JSON.parse(partsKey) as StoryPart[];
    (async () => {
      const PIXI = await import('pixi.js');
      const SPINE = await import('@esotericsoftware/spine-pixi-v8') as any;
      const [index, audio, emoticons, fx, skins, battles] = await Promise.all([
        loadStoryScriptIndex(), loadSceneAudio().catch(() => null), loadEmoticons().catch(() => null),
        loadStoryFx<FxIndex>().catch(() => null), loadSkinList().catch(() => null),
        sequence.some((p) => 'battle' in p) ? loadStoryBattles().catch(() => null) : Promise.resolve(null),
      ]);
      if (destroyed) return;
      pixi = await createPixiApp({ PIXI, host, cancelled: () => destroyed, init: { background: 0x000000, resolution: densityFor(host) } });
      if (!pixi) return;
      const app = pixi.app;
      const live = new StoryStage(PIXI, SPINE, app, index, (message) => console.warn('[story]', message));
      stage = live;
      stageRef.current = live;
      live.store = useArtStore.getState().store;
      live.onRig = (id, spine, holder, previous) => {
        if (destroyed) return;
        layersRef.current.store.bind(spine);
        layersRef.current.store.add({ spine, module: SPINE, label: id, holder }, previous);
      };
      // The game UI covers the canvas, so hover is read from the box around both.
      detachHover = layersRef.current.attachHover(app, host.parentElement!);
      live.emoticons = emoticons;
      live.fx = fx;
      setFxIndex(fx);
      live.skinStores = new Map((skins?.skins ?? []).map((s) => [s.key, s.stores]));
      const scripts = sequence.flatMap((p) => ('script' in p ? [p.script]
        : 'battle' in p ? (battles?.[String(p.battle)]?.steps ?? []).flatMap((s) => (s.script ? [s.script] : [])) : []));
      const linked = sequence.some((p) => 'scene' in p && !!p.skin && (live.skinStores.get(p.skin)?.length ?? 0) > 1);
      void Promise.all(scripts.map((name) => loadStoryScript(name).catch(() => null))).then((loaded) => {
        if (!destroyed) setStoreArt(linked || loaded.some((s) => !!s && hasStoreArt(s, index, fx?.cutscenes, live.skinStores)));
      });
      const layout = () => {
        const density = densityFor(host);
        if (Math.abs(density - app.renderer.resolution) > 0.01) app.renderer.resize(app.screen.width, app.screen.height, density);
        live.resize(app.screen.width, app.screen.height);
      };
      layout();
      app.renderer.on('resize', layout);
      const reports: Map<string, number>[] = [];
      const ui: StoryUi = {
        print: ({ author, actor, text, append, printer, speed }) => {
          revealedRef.current?.();
          const revealed = new Promise<void>((resolve) => { revealedRef.current = resolve; });
          setLine((prev) => {
            const body = append && prev ? `${prev.text}${text}` : text;
            revealRef.current = { full: body.length, shown: append && prev ? prev.text.length : 0, speed };
            setShown(revealRef.current.shown);
            return { author: author || (append && prev ? prev.author : ''), actor: actor ?? (append && prev ? prev.actor : null), text: body, printer };
          });
          return revealed;
        },
        hidePrinter: () => { revealedRef.current?.(); revealedRef.current = null; setLine(null); },
        waitInput: () => new Promise((resolve) => {
          // Commands run side by side can each wait: one press answers them all.
          const earlier = inputRef.current;
          inputRef.current = () => { earlier?.(); resolve(); };
        }),
        choose: (options) => new Promise((resolve) => {
          setChoices({ options, pick: (i) => { setChoices(null); resolve(i); } });
        }),
        place: (text) => setPlace(text),
        report: (unsupported) => {
          if (!reports.includes(unsupported)) reports.push(unsupported);
          const total = new Map<string, number>();
          for (const map of reports) for (const [k, v] of map) total.set(k, (total.get(k) ?? 0) + v);
          setMissing([...total.entries()].sort((x, y) => y[1] - x[1]));
        },
        sound: () => soundRef.current,
        shakePrinter: (x, y) => {
          const node = printerRef.current;
          const unit = host.clientHeight / SCENE_H;
          if (node) node.style.transform = x || y ? `translate(${x * unit}px, ${-y * unit}px)` : '';
        },
      };
      const play = async (name: string, keepMusic: boolean, labels?: string[]) => {
        const data = await loadStoryScript(name);
        if (destroyed) return;
        runtime = new StoryRuntime(data, live, index, lang, ui, audio);
        runtime.keepMusic = keepMusic;
        runtimeRef.current = runtime;
        await runtime.run(labels);
      };
      // A wait the viewer can cut short with a click.
      const pause = (seconds: number) => new Promise<void>((resolve) => {
        const timer = setTimeout(() => { inputRef.current = null; resolve(); }, seconds * 1000);
        inputRef.current = () => { clearTimeout(timer); resolve(); };
      });
      setState('playing');
      for (const part of sequence) {
        if (destroyed) return;
        if ('script' in part) { await play(part.script, false, part.labels); continue; }
        // A Bond Story's desire/affection scene is interactive; the skin viewer plays it.
        if ('scene' in part) {
          await new Promise<void>((resume) => setScene({ kind: part.scene, skin: part.skin, resume }));
          setScene(null);
          continue;
        }
        // The battle itself is not fought: its music, barks and in-battle scripts play in firing order, then the forced win.
        const battle = battles?.[String(part.battle)];
        if (!battle) continue;
        await live.reviveBackground(0.5);
        if (battle.bgm && soundRef.current) {
          const track = audio?.bgm?.find((x) => x.id === battle.bgm || x.loop === battle.bgm);
          if (track) void playBgm(audio, track.loop, track.intro, 0.5);
        }
        for (const step of battle.steps) {
          if (destroyed) return;
          if (step.wait) await pause(step.wait);
          if (step.barks) {
            for (const bark of step.barks) {
              if (bark.delay) await pause(bark.delay);
              setBark(bark);
              await pause(bark.hold);
              setBark(null);
            }
          }
          if (step.script) await play(step.script, true);
          if (step.end) break;
        }
        stopBgm(1);
      }
      if (!destroyed) setState('done');
    })().catch((e) => { if (!destroyed) { setError(String(e)); setState('error'); } });

    return () => {
      destroyed = true;
      runtime?.stop();
      inputRef.current?.();
      revealedRef.current?.();
      detachHover?.();
      layersRef.current.store.show([]);
      stageRef.current = null;
      stage?.dispose();
      pixi?.dispose();
    };
  }, [partsKey, lang, run]);

  useEffect(() => { stageRef.current?.setStore(store); }, [store]);

  useEffect(() => {
    if (!line) return undefined;
    // `RevealSpeed` multiplies the reveal rate; 100 shows the line at once.
    const timer = setInterval(() => {
      const reveal = revealRef.current;
      if (reveal.shown >= reveal.full) {
        clearInterval(timer);
        const done = revealedRef.current;
        revealedRef.current = null;
        done?.();
        return;
      }
      reveal.shown = Math.min(reveal.full, reveal.shown + Math.max(0.01, reveal.speed));
      setShown(Math.floor(reveal.shown));
    }, REVEAL_MS);
    return () => clearInterval(timer);
  }, [line]);

  const advance = useCallback(() => {
    if (choices) return;
    const reveal = revealRef.current;
    if (line && reveal.shown < reveal.full) {
      reveal.shown = reveal.full;
      setShown(reveal.full);
      const done = revealedRef.current;
      revealedRef.current = null;
      done?.();
      return;
    }
    const resolve = inputRef.current;
    inputRef.current = null;
    resolve?.();
  }, [choices, line]);

  const enterTheater = () => {
    setTheater(true);
    frameRef.current?.requestFullscreen?.()
      .then(() => (screen.orientation as ScreenOrientation & { lock?: (o: string) => Promise<void> }).lock?.('landscape'))
      .catch(() => undefined);
  };

  const exitTheater = useCallback(() => {
    setTheater(false);
    if (document.fullscreenElement) document.exitFullscreen().catch(() => undefined);
  }, []);

  useEffect(() => {
    if (!theater) return undefined;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') exitTheater(); };
    const onFullscreen = () => { if (!document.fullscreenElement) setTheater(false); };
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    document.addEventListener('fullscreenchange', onFullscreen);
    return () => {
      document.body.style.overflow = overflow;
      window.removeEventListener('keydown', onKey);
      document.removeEventListener('fullscreenchange', onFullscreen);
    };
  }, [theater, exitTheater]);

  const printed = line ? line.text.slice(0, shown) : '';

  return (
    <VStack align="stretch" spacing={2}>
      <Box ref={frameRef} {...(theater ? THEATER_FRAME : {})}>
        {theater && <style>{THEATER_CSS}</style>}
        <Box position="relative" w={theater ? undefined : '100%'} bg="black" borderRadius={theater ? undefined : 'md'} overflow="hidden"
          className={theater ? 'mad-story-theater-stage' : undefined} style={{ aspectRatio: `${SCENE_W} / ${SCENE_H}` }}
          onClick={uiHidden ? () => setUiHidden(false) : advance} cursor="pointer" userSelect="none">
          <Box ref={hostRef} position="absolute" inset={0} />
          <LayerTooltip tooltipRef={layers.tooltipRef} />
          {!uiHidden && (
            <GameUi line={line && { ...line, text: printed, waiting: shown >= line.text.length }} choices={choices} place={place}
              fx={fxIndex} printerRef={printerRef} bark={bark && { icon: bark.icon, side: bark.side, text: gameText(bark.text ?? undefined, lang) }} />
          )}
          {scene && (
            <Center position="absolute" inset={0} bg="blackAlpha.800" onClick={(e) => e.stopPropagation()} cursor="default">
              <VStack spacing={3} px={4}>
                <Text color="gray.100" fontWeight="bold">{t(scene.kind === 'desire' ? 'ctxDesireStory' : 'ctxAffectionStory')}</Text>
                <HStack spacing={2} flexWrap="wrap" justify="center">
                  {scene.skin && (
                    <Button as={NextLink} size="sm" variant="outline" target="_blank" rel="noopener"
                      href={hrefFor(router, `/viewer?skin=${encodeURIComponent(scene.skin)}&view=${scene.kind}_story`)}>
                      {t('storyOpenScene')}
                    </Button>
                  )}
                  <Button size="sm" onClick={scene.resume}>{t('storyContinue')}</Button>
                </HStack>
              </VStack>
            </Center>
          )}
          {state === 'loading' && <Center position="absolute" inset={0}><Spinner /></Center>}
          {state === 'done' && (
            <Center position="absolute" inset={0} bg="blackAlpha.600">
              <Text color="gray.200">{t('storyEnd')}</Text>
            </Center>
          )}
          {theater && (
            <Button size="xs" position="absolute" top={2} right={2} zIndex={1} opacity={0.7}
              onClick={(e) => { e.stopPropagation(); exitTheater(); }}>
              {t('btnExitTheatre')}
            </Button>
          )}
        </Box>
      </Box>
      <Flex gap={2} wrap="wrap" align="center">
        <Button size="xs" variant="outline" onClick={() => setRun((n) => n + 1)}>{t('storyReplay')}</Button>
        <Button size="xs" variant="outline" onClick={enterTheater}>{t('rowTheatre')}</Button>
        <Button size="xs" variant={uiHidden ? 'solid' : 'outline'} aria-pressed={uiHidden} onClick={() => setUiHidden(!uiHidden)}>
          {t('storyHideUi')}
        </Button>
        <Button size="xs" variant={sound ? 'solid' : 'outline'}
          onClick={() => {
            soundRef.current = !sound;
            if (sound) { stopBgm(0.3); stopSfx(null); } else runtimeRef.current?.resumeMusic();
            setSound(!sound);
          }}>
          {t(sound ? 'storySoundOn' : 'storySoundOff')}
        </Button>
        {storeArt && (
          <Box flex="0 0 9rem">
            <StoreStrip stores={STORE_KEYS} active={store} onSelect={setStore} />
          </Box>
        )}
        <LayersButton layers={layers} size="xs" />
        {error && <Text fontSize="xs" color="red.400">{error}</Text>}
      </Flex>
      {layers.open && <LayersPanel layers={layers} />}
      {missing.length > 0 && (
        <Box fontSize="0.65rem" color="gray.500">
          <Text mb={1}>{t('storyNotPlayed')}</Text>
          <Wrap spacing={1}>
            {missing.map(([name, count]) => (
              <WrapItem key={name}>
                <Text fontFamily="mono">{name} ×{count}</Text>
              </WrapItem>
            ))}
          </Wrap>
        </Box>
      )}
    </VStack>
  );
}
