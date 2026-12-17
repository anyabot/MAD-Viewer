// The photo camera a desire script drives.

type PanelClock = { now(): number; schedule(run: () => void, seconds: number): number };

export const CAMERA_UI = 'Desire_CameraPanel';

const CAMERA_ANIM = 0.5;
const ALBUM_OPEN = 0.5;
const ALBUM_CLOSE = 0.333;
// the photo appears, settles, holds, then flies to the album
const SHOT_PHASES = [0.083, 0.1, 0.15, 0.5] as const;
const ALBUM_FLASH = 0.21;
const INSERT = 0.5;
const PANEL_FADE = 0.3;
const BATTERY_LEVELS = 4;

const clamp = (v: number) => Math.min(1, Math.max(0, v));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const pulse = (t: number) => 1 - Math.abs(t * 2 - 1);

type Keys = [number, number][];
const track = (keys: Keys, t: number): number => {
  const next = keys.findIndex(([at]) => at > t);
  if (next < 0) return keys[keys.length - 1][1];
  if (next === 0) return keys[0][1];
  const [t0, v0] = keys[next - 1];
  const [t1, v1] = keys[next];
  return mix(v0, v1, (t - t0) / (t1 - t0));
};

export type CameraState = 'hidden' | 'entering' | 'active' | 'leaving';
export type AlbumState = 'closed' | 'open' | 'closing';
export type ShotView = { image: string; scale: number; alpha: number; cover: number; flight: number };

export type CameraView = {
  opacity: number;
  box: number;
  view: number;
  grid: number;
  focus: number;
  focusScale: number;
  cover: number;
  shotX: number;
  shotReady: boolean;
  glow: number;
  ruler: number;
  battery: number | null;
  album: { state: AlbumState; grow: number; list: number; close: number; closeY: number };
  flash: number;
  bump: number;
  insert: { height: number; alpha: number; cover: number } | null;
  photos: string[];
  closeUp: string | null;
  shot: ShotView | null;
};

export class DesireCamera {
  camera: CameraState = 'hidden';

  album: AlbumState = 'closed';

  battery = 0;

  batteryVisible = true;

  photos: string[] = [];

  closeUp: string | null = null;

  private shown = false;

  private fade: { at: number; from: number; seconds: number } = { at: 0, from: 0, seconds: 0 };

  private cameraAt = 0;

  private cameraVersion = 0;

  private albumAt = 0;

  private albumVersion = 0;

  private shooting = false;

  private shotVersion = 0;

  private shot: { image: string; at: number } | null = null;

  private feedbackAt: number | null = null;

  private insertAt: number | null = null;

  private readonly clock: PanelClock;

  private readonly onShot: () => void;

  constructor(clock: PanelClock, onShot: () => void) {
    this.clock = clock;
    this.onShot = onShot;
  }

  private wait(seconds: number): Promise<void> {
    return new Promise((resolve) => { this.clock.schedule(resolve, seconds); });
  }

  private opacity(): number {
    const { at, from, seconds } = this.fade;
    const t = seconds > 0 ? clamp((this.clock.now() - at) / seconds) : 1;
    return mix(from, this.shown ? 1 : 0, t);
  }

  setVisible(visible: boolean, seconds: number | null): void {
    this.fade = { at: this.clock.now(), from: this.opacity(), seconds: seconds ?? PANEL_FADE };
    this.shown = visible;
  }

  get visible(): boolean { return this.shown || this.opacity() > 0; }

  get canShoot(): boolean { return this.shown && this.camera === 'active' && !this.shooting; }

  async invoke(action: string, params: Record<string, string>): Promise<void> {
    switch (action) {
      case 'EnterCamera': await this.enter(); break;
      case 'ExitCamera': await this.exit(); break;
      case 'Shoot': await this.shoot(params.image ?? ''); break;
      case 'SetBattery': this.battery = Math.min(BATTERY_LEVELS - 1, Math.max(0, Number(params.level) || 0)); break;
      case 'SetBatteryVisible': this.batteryVisible = params.visible !== 'false'; break;
      case 'OpenAlbum': await this.openAlbum(); break;
      case 'CloseAlbum': await this.closeAlbum(); break;
      case 'ClearAlbum': this.clearAlbum(); break;
      default: throw new Error(`unknown camera action ${action}`);
    }
  }

  async enter(): Promise<void> {
    if (this.camera === 'entering' || this.camera === 'active') return;
    const version = ++this.cameraVersion;
    this.camera = 'entering';
    this.cameraAt = this.clock.now();
    await this.wait(CAMERA_ANIM);
    if (version !== this.cameraVersion) return;
    this.camera = 'active';
    this.cameraAt = this.clock.now();
  }

  async exit(): Promise<void> {
    if (this.camera === 'hidden' || this.camera === 'leaving') return;
    const version = ++this.cameraVersion;
    this.camera = 'leaving';
    this.cameraAt = this.clock.now();
    await this.wait(CAMERA_ANIM);
    if (version === this.cameraVersion) this.camera = 'hidden';
  }

  async shoot(image: string): Promise<void> {
    if (!image.trim()) return;
    this.closeUp = null;
    this.shooting = true;
    const version = ++this.shotVersion;
    this.shot = { image, at: this.clock.now() };
    await this.wait(SHOT_PHASES.reduce((a, b) => a + b, 0));
    if (version !== this.shotVersion) return;
    this.shot = null;
    this.photos = [image, ...this.photos];
    const open = this.album === 'open';
    this.feedbackAt = this.clock.now();
    this.insertAt = open ? this.clock.now() : null;
    await this.wait(Math.max(ALBUM_FLASH, open ? INSERT : 0));
    if (version !== this.shotVersion) return;
    this.insertAt = null;
    this.feedbackAt = null;
    this.shooting = false;
  }

  async openAlbum(): Promise<void> {
    if (this.album !== 'closed') return;
    this.albumVersion += 1;
    this.album = 'open';
    this.albumAt = this.clock.now();
    await this.wait(ALBUM_OPEN);
  }

  async closeAlbum(): Promise<void> {
    if (this.album !== 'open') return;
    const version = ++this.albumVersion;
    this.album = 'closing';
    this.albumAt = this.clock.now();
    this.closeUp = null;
    await this.wait(ALBUM_CLOSE);
    if (version === this.albumVersion) this.album = 'closed';
  }

  clearAlbum(): void {
    this.shotVersion += 1;
    this.shot = null;
    this.closeUp = null;
    this.photos = [];
    this.shooting = false;
    this.feedbackAt = null;
    this.insertAt = null;
  }

  // --- the player's own buttons

  pressShot(): boolean {
    if (!this.canShoot) return false;
    this.onShot();
    return true;
  }

  pressAlbum(): void { if (!this.shooting) void this.openAlbum(); }

  pressAlbumClose(): void { if (!this.shooting) void this.closeAlbum(); }

  pressPhoto(image: string): void { if (!this.shooting && this.album !== 'closing') this.closeUp = image; }

  // --- the prefab's clips at this instant

  private shotView(now: number): ShotView | null {
    if (!this.shot) return null;
    const [appear, settle, hold, flight] = SHOT_PHASES;
    let t = now - this.shot.at;
    const at = (scale: number, alpha: number, cover = 0, fly = 0) => ({ image: this.shot!.image, scale, alpha, cover, flight: fly });
    if (t < appear) return at(mix(1, 1.02, t / appear), t / appear);
    t -= appear;
    if (t < settle) {
      const k = t / settle;
      return at(k < 0.5 ? mix(1.02, 0.99, k * 2) : mix(0.99, 1, k * 2 - 1), 1);
    }
    t -= settle;
    if (t < hold) return at(1, 1);
    const f = clamp((t - hold) / flight);
    return at(mix(1, 0.1, f), 1 - clamp((f - 0.8) / 0.2), clamp((f - 0.5) * 2), f);
  }

  view(): CameraView {
    const now = this.clock.now();
    const t = now - this.cameraAt;
    const c = this.camera;
    const anim = (enter: Keys, leave: Keys) => (c === 'hidden' ? 0 : c === 'active' ? enter[enter.length - 1][1]
      : track(c === 'entering' ? enter : leave, t));
    const a = now - this.albumAt;
    const open = this.album === 'open';
    const album = this.album === 'closed' ? { grow: 0, list: 0, close: 0, closeY: 0 } : open ? {
      grow: clamp(a / ALBUM_OPEN),
      list: track([[0, 0], [0.167, 0], [0.5, 1]], a),
      close: track([[0, 0], [0.25, 0], [0.5, 1]], a),
      closeY: track([[0, 0], [0.25, 24], [0.5, 0]], a),
    } : { grow: 1 - clamp(a / ALBUM_CLOSE), list: 1 - clamp(a / ALBUM_CLOSE), close: 1 - clamp(a / ALBUM_CLOSE), closeY: 0 };
    // an open album flashes; a closed one bumps its button
    const beat = this.feedbackAt === null ? 0 : pulse(clamp((now - this.feedbackAt) / ALBUM_FLASH));
    const i = this.insertAt === null ? null : now - this.insertAt;
    return {
      opacity: this.opacity(),
      box: anim([[0, 0], [0.5, 1]], [[0, 1], [0.5, 0]]),
      view: anim([[0, 0], [0.217, 0], [0.5, 1]], [[0, 1], [0.25, 0], [0.5, 0]]),
      grid: anim([[0, 0], [0.217, 0], [0.5, 1]], [[0, 1], [0.5, 0]]),
      focus: anim([[0, 0], [0.333, 0], [0.45, 1], [0.5, 1]], [[0, 1], [0.5, 0]]),
      focusScale: c === 'entering' ? track([[0, 1.1], [0.333, 1.1], [0.45, 0.975], [0.5, 1]], t) : 1,
      cover: anim([[0, 0], [0.25, 140], [0.5, 140]], [[0, 140], [0.133, 140], [0.5, 0]]),
      shotX: c === 'hidden' ? -70 : anim([[0, -70], [0.5, -140]], [[0, -140], [0.5, -70]]),
      shotReady: this.canShoot,
      glow: 0.8 * pulse(now % 1),
      ruler: -50 * (now % 2),
      battery: this.batteryVisible ? this.battery : null,
      album: { state: this.album, ...album },
      flash: this.album === 'closed' ? 0 : beat,
      bump: this.album === 'closed' ? 1 + 0.15 * beat : 1,
      insert: i === null ? null : {
        height: track([[0, 0], [0.167, 197], [0.217, 185], [0.267, 189], [0.333, 189]], i),
        alpha: track([[0, 0], [0.333, 1]], i),
        cover: track([[0, 0.8], [0.167, 0], [0.333, 0.8], [0.5, 0]], i),
      },
      photos: this.photos,
      closeUp: this.closeUp,
      shot: this.shotView(now),
    };
  }
}

// `UpdateFlight`: a quadratic arc lifted by a quarter of the area's height.
export function flightOffset(t: number, target: [number, number], height: number): [number, number] {
  const bend = 2 * (1 - t) * t;
  return [target[0] * (t * t + bend * 0.5), target[1] * (t * t + bend * 0.5) - bend * height * 0.25];
}
