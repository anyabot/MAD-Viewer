import { useEffect, useReducer, useRef, type CSSProperties, type ReactNode } from 'react';
import { Box } from '@altterisk/game-hub/ui';
import { flightOffset, type DesireCamera } from '@/components/skinViewer/desireCamera';
import type { StoreKey } from '@/components/skinViewer/types';

const REF = { w: 2340, h: 1080 };
const ROOT = `${process.env.NEXT_PUBLIC_BASE_PATH ?? ''}/scene_ui`;
const art = (name: string) => `${ROOT}/desire_camera/${name}.webp`;
const GAUGES = ['Gauge_4', 'Gauge_3', 'Gauge_2', 'Gauge_1'];
const GAUGE_SIZE: [number, number][] = [[26, 42], [75, 28], [75, 28], [75, 28]];
const SHOT_AREA = { pad: 644, shift: 262, top: 0.16, ratio: 512 / 316 };

const abs = (style: CSSProperties): CSSProperties => ({ position: 'absolute', ...style });
// A slice one pixel short of the sprite's half leaves CSS a middle to stretch, as Unity does.
const sliced = (name: string, slice: number, width = slice): CSSProperties => ({
  boxSizing: 'border-box', borderStyle: 'solid', borderWidth: width, borderColor: 'transparent',
  borderImage: `url("${art(name)}") ${slice} fill / ${width}px stretch`,
});
const fill = (name: string): CSSProperties => ({ background: `url("${art(name)}") center / 100% 100% no-repeat` });
const bare: CSSProperties = { background: 'none', border: 0, padding: 0, cursor: 'pointer' };

function Photo({ image, store, frame, cover, children }: {
  image: string; store: StoreKey; frame: 'Pic_Frame_1' | 'Pic_Frame_2'; cover: number; children?: ReactNode;
}) {
  const mask = `url("${art('Pic_Bg')}") center / 100% 100% no-repeat`;
  const inset = frame === 'Pic_Frame_1' ? 10 : 0;
  return (
    <>
      <Box as="img" src={`${ROOT}/photo/${store}/${image}.webp`} alt="" draggable={false}
        style={abs({ inset, width: `calc(100% - ${inset * 2}px)`, height: `calc(100% - ${inset * 2}px)`, objectFit: 'cover', mask, WebkitMask: mask })} />
      {cover > 0 && <div style={abs({ inset: 10, ...sliced('Box_03', 49, 10), opacity: cover, mixBlendMode: 'plus-lighter' })} />}
      <div style={abs({ inset: frame === 'Pic_Frame_1' ? 0 : -7, ...sliced(frame, 30) })} />
      {children}
    </>
  );
}

// The camera the player holds in a photo scene, laid out on the prefab's 2340×1080 canvas.
export function DesireCameraPanel({ camera, store, labels }: {
  camera: DesireCamera; store: StoreKey; labels: { shoot: string; album: string; close: string };
}) {
  const host = useRef<HTMLDivElement>(null);
  const [, redraw] = useReducer((n: number) => n + 1, 0);
  useEffect(() => {
    let frame = requestAnimationFrame(function step() {
      redraw();
      frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  const size = { w: host.current?.clientWidth ?? 0, h: host.current?.clientHeight ?? 0 };
  const scale = Math.min(size.w / REF.w, size.h / REF.h);
  const v = camera.view();
  const W = scale ? size.w / scale : 0;
  const H = scale ? size.h / scale : 0;

  const areaH = H * (1 - SHOT_AREA.top * 2);
  const shotW = Math.max(0, Math.min(W - SHOT_AREA.pad, areaH * SHOT_AREA.ratio));
  const shotH = shotW / SHOT_AREA.ratio;
  const center = { x: W / 2 + SHOT_AREA.shift, y: H / 2 };
  // the closed album's button, or the open album's first photo
  const target = v.album.state === 'closed' ? { x: 140 + 24 + 180, y: 48 + 50 } : { x: 140 + 24 + 180, y: 48 + 35 + 24 + 94 };
  const flight = v.shot ? flightOffset(v.shot.flight, [target.x - center.x, target.y - center.y], shotH) : [0, 0];
  const photoBox = (extra: CSSProperties): CSSProperties => abs({
    left: center.x - shotW / 2, top: center.y - shotH / 2, width: shotW, height: shotH, ...extra,
  });
  const albumH = 100 + (H - 180 - 100) * v.album.grow;

  return (
    <div ref={host} style={abs({ inset: 0, overflow: 'hidden', pointerEvents: 'none', zIndex: 2, opacity: v.opacity })}>
      {scale > 0 && (
        <div style={{ width: W, height: H, transform: `scale(${scale})`, transformOrigin: '0 0', position: 'relative' }}>
          <div style={abs({ inset: 0, opacity: v.box })}>
            <div style={abs({ left: 0, right: 0, bottom: 0, height: 200, ...fill('Vignetting'), opacity: 0.58 })} />
            <div style={abs({ left: 0, right: 0, top: 0, height: 128, ...fill('Vignetting'), opacity: 0.25, transform: 'scaleY(-1)' })} />
            <div style={abs({ left: 0, top: 0, bottom: 0, width: v.cover, background: 'rgba(0,0,0,.533)' })} />
            <div style={abs({ right: 0, top: 0, bottom: 0, width: v.cover, background: 'rgba(0,0,0,.533)' })} />
          </div>

          <div style={abs({ left: 140, right: 140, top: 0, bottom: 0, opacity: v.view })}>
            <div style={abs({ inset: 0, opacity: v.grid })}>
              {[0.34, 0.67].map((y) => <div key={y} style={abs({ left: 0, right: 0, top: `calc(${y * 100}% - 4px)`, height: 8, ...fill('Line') })} />)}
              {[0.33, 0.66].map((x) => <div key={x} style={abs({ top: 0, bottom: 0, left: `calc(${x * 100}% - 4px)`, width: 8, ...fill('Line') })} />)}
              <div style={abs({
                left: 'calc(33% - 8px)', right: 'calc(34% - 8px)', top: 'calc(34% - 8px)', bottom: 'calc(33% - 8px)',
                ...sliced('Focus', 127), opacity: v.focus, transform: `scale(${v.focusScale})`,
              })} />
            </div>
            <div style={abs({ left: 0, right: 0, bottom: 20, height: 46, overflow: 'hidden' })}>
              <div style={abs({ left: -400 + v.ruler, right: -400, top: 0, bottom: 0, background: `url("${art('Tile')}") repeat-x` })} />
            </div>
            <button type="button" aria-label={labels.shoot} disabled={!v.shotReady} onClick={() => camera.pressShot()}
              style={abs({
                ...bare, right: -v.shotX - 85, top: 'calc(50% - 85px)', width: 170, height: 170, pointerEvents: v.shotReady ? 'auto' : 'none',
              })}>
              <div style={abs({ inset: 0, ...fill('Box_02') })} />
              <div style={abs({ inset: 12, ...fill('Icon_03') })} />
              <div style={abs({ inset: -12, ...fill('Box_03_Glow'), opacity: v.glow, mixBlendMode: 'plus-lighter' })} />
            </button>
          </div>

          {v.closeUp && <div style={abs({ inset: 0, pointerEvents: 'auto', cursor: 'pointer' })} onClick={() => { camera.closeUp = null; }} />}

          {v.album.state === 'closed' ? (
            <button type="button" aria-label={labels.album} onClick={() => camera.pressAlbum()}
              style={abs({ ...bare, left: 164, top: 48, width: 360, height: 100, pointerEvents: v.opacity === 1 ? 'auto' : 'none', transform: `scale(${v.bump})` })}>
              <div style={abs({ inset: 0, ...sliced('Box_01', 49) })} />
              <div style={abs({ left: 134, top: 17, width: 92, height: 66, ...fill('Icon_01') })} />
            </button>
          ) : (
            <div style={abs({ left: 164, top: 48, width: 360, height: albumH })}>
              <div style={abs({ inset: 0, ...sliced('Box_01', 49) })} />
              <div style={abs({ left: 27, right: 27, top: 35, bottom: 31, overflowY: 'auto', scrollbarWidth: 'none', opacity: v.album.list, pointerEvents: 'auto' })}>
                <div style={{ padding: '24px 0', display: 'grid', gap: 6 }}>
                  {v.photos.map((image, i) => {
                    const insert = i === 0 ? v.insert : null;
                    return (
                      <button type="button" key={`${v.photos.length - i}`} onClick={() => camera.pressPhoto(image)}
                        style={{ ...bare, position: 'relative', width: 306, height: insert?.height ?? 189, opacity: insert?.alpha ?? 1, overflow: 'hidden' }}>
                        <Photo image={image} store={store} frame="Pic_Frame_1" cover={insert?.cover ?? 0} />
                      </button>
                    );
                  })}
                </div>
              </div>
              {v.flash > 0 && <div style={abs({ inset: -10, ...sliced('Box_03_Glow', 49), opacity: v.flash, mixBlendMode: 'plus-lighter' })} />}
              <button type="button" aria-label={labels.close} onClick={() => camera.pressAlbumClose()}
                style={abs({ ...bare, left: 130, bottom: -50 + v.album.closeY, width: 100, height: 100, opacity: v.album.close, pointerEvents: 'auto' })}>
                <div style={abs({ inset: 0, ...fill('Icon_04') })} />
              </button>
            </div>
          )}

          {v.battery !== null && (
            <div style={abs({ right: 172, top: 48, width: 220, height: 100 })}>
              <div style={abs({ inset: 0, ...sliced('Box_01', 49) })} />
              <div style={abs({ left: 51, top: 19, width: 118, height: 62, ...fill('Icon_02'), opacity: v.battery === 0 ? 0.41 : 1 })} />
              <div style={abs({
                left: 115 - GAUGE_SIZE[v.battery][0] / 2, top: 50 - GAUGE_SIZE[v.battery][1] / 2,
                width: GAUGE_SIZE[v.battery][0], height: GAUGE_SIZE[v.battery][1], ...fill(`Icon_02_${GAUGES[v.battery]}`),
              })} />
            </div>
          )}

          {v.closeUp && (
            <div style={photoBox({})}><Photo image={v.closeUp} store={store} frame="Pic_Frame_2" cover={0} /></div>
          )}
          {v.shot && (
            <div style={photoBox({ opacity: v.shot.alpha, transform: `translate(${flight[0]}px, ${flight[1]}px) scale(${v.shot.scale})` })}>
              <Photo image={v.shot.image} store={store} frame="Pic_Frame_2" cover={v.shot.cover} />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
