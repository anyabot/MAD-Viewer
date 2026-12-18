export type Jiggler = {
  box?: string | null;
  bone?: string | null;
  strength?: number | null;
  maxDistance?: number | null;
  springStrength?: number | null;
  springDamping?: number | null;
};

type Spring = {
  box: string;
  bone: any;
  strength: number;
  maxDistance: number;
  stiffness: number;
  damping: number;
  ox: number;
  oy: number;
  vx: number;
  vy: number;
  // the held pointer's offset from rest, already inside `maxDistance`
  held: { x: number; y: number } | null;
  /** Local pose captured by `apply`, put back by `restore`. */
  baseX: number;
  baseY: number;
  applied: boolean;
};

export type JiggleHit = {
  box: string;
  bone: string;
  distance: number;
};

const MAX_STEP = 1 / 60;
const REST_EPSILON = 1e-4;
const HELD_DAMPING = 2;

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

// Damped spring per jiggle bone, in skeleton units.
export class JiggleField {
  private springs: Spring[] = [];
  private byBox = new Map<string, Spring>();

  constructor(jigglers: Jiggler[], findBone: (name: string) => any) {
    for (const j of jigglers) {
      if (!j?.box || !j?.bone) continue;
      const bone = findBone(j.bone);
      if (!bone) continue;
      const spring: Spring = {
        box: j.box,
        bone,
        strength: clamp01(j.strength ?? 1),
        maxDistance: Math.max(0, j.maxDistance ?? 0),
        stiffness: Math.max(0, j.springStrength ?? 0),
        damping: clamp01(j.springDamping ?? 0),
        ox: 0, oy: 0, vx: 0, vy: 0,
        held: null,
        baseX: 0, baseY: 0, applied: false,
      };
      this.springs.push(spring);
      this.byBox.set(spring.box, spring);
    }
  }

  get size(): number {
    return this.springs.length;
  }

  hasBox(box: string): boolean {
    return this.byBox.has(box);
  }

  boneFor(box: string): string | null {
    return this.byBox.get(box)?.bone?.data?.name ?? null;
  }

  private offsetTo(s: Spring, px: number, py: number): { x: number; y: number; distance: number } {
    const rest = restPosition(s.bone);
    const x = px - rest.x;
    const y = py - rest.y;
    return { x, y, distance: Math.hypot(x, y) };
  }

  // a tap jumps the bone `strength × maxDistance` toward the point
  pokeToward(box: string, px: number, py: number): JiggleHit | null {
    const s = this.byBox.get(box);
    if (!s) return null;
    const { x, y, distance } = this.offsetTo(s, px, py);
    const reach = s.maxDistance * s.strength;
    s.ox = distance > 0 ? (x / distance) * reach : 0;
    s.oy = distance > 0 ? (y / distance) * reach : -reach;
    s.vx = 0;
    s.vy = 0;
    return { box: s.box, bone: s.bone?.data?.name ?? '', distance };
  }

  // a held pointer pulls the bone after it until `release`
  hold(box: string, px: number, py: number): JiggleHit | null {
    const s = this.byBox.get(box);
    if (!s) return null;
    const { x, y, distance } = this.offsetTo(s, px, py);
    const k = distance > s.maxDistance ? s.maxDistance / distance : 1;
    s.held = { x: x * k, y: y * k };
    return { box: s.box, bone: s.bone?.data?.name ?? '', distance };
  }

  release(): void {
    for (const s of this.springs) s.held = null;
  }

  step(dt: number): void {
    if (!(dt > 0)) return;
    for (const s of this.springs) {
      if (!s.held && Math.abs(s.ox) < REST_EPSILON && Math.abs(s.oy) < REST_EPSILON
        && Math.abs(s.vx) < REST_EPSILON && Math.abs(s.vy) < REST_EPSILON) {
        s.ox = 0; s.oy = 0; s.vx = 0; s.vy = 0;
        continue;
      }
      for (let left = dt; left > 0; left -= MAX_STEP) advance(s, Math.min(left, MAX_STEP));
    }
  }

  /**
   * Must run after `AnimationState.apply` and before `updateWorldTransform`,
   * paired with `restore`: nothing keys a `gyro_*` bone, so an unpaired `+=`
   * compounds every frame and parks the bone off-figure permanently.
   */
  apply(): void {
    for (const s of this.springs) {
      if (!s.ox && !s.oy) continue;
      const local = toBoneParentSpace(s.bone, s.ox, s.oy);
      s.baseX = s.bone.x;
      s.baseY = s.bone.y;
      s.applied = true;
      s.bone.x += local.x;
      s.bone.y += local.y;
    }
  }

  /** Must run after `updateWorldTransform`: the render keeps the offset, the
   *  local pose does not. */
  restore(): void {
    for (const s of this.springs) {
      if (!s.applied) continue;
      s.bone.x = s.baseX;
      s.bone.y = s.baseY;
      s.applied = false;
    }
  }

  reset(): void {
    for (const s of this.springs) { s.ox = 0; s.oy = 0; s.vx = 0; s.vy = 0; s.held = null; }
  }
}

// One spring substep.
function advance(s: Spring, h: number): void {
  const omega = Math.sqrt(s.stiffness);
  const damping = s.damping * (s.held ? HELD_DAMPING : 1);
  const tx = s.held?.x ?? 0;
  const ty = s.held?.y ?? 0;
  s.vx += h * (s.stiffness * (tx - s.ox) - 2 * damping * omega * s.vx);
  s.vy += h * (s.stiffness * (ty - s.oy) - 2 * damping * omega * s.vy);

  // outward speed dies off as the offset nears the limit
  const r = Math.hypot(s.ox, s.oy);
  if (r > 0 && s.maxDistance > 0 && damping > 0) {
    const nx = s.ox / r;
    const ny = s.oy / r;
    const outward = s.vx * nx + s.vy * ny;
    if (outward > 0) {
      const q = Math.min(1, r / s.maxDistance) ** 2;
      const keep = q < 1 ? Math.exp(-2 * damping * h * omega * (Math.sqrt(1 + q) / (1 - q) - 1)) : 0;
      s.vx -= nx * outward * (1 - keep);
      s.vy -= ny * outward * (1 - keep);
    }
  }

  s.ox += h * s.vx;
  s.oy += h * s.vy;
  const length = Math.hypot(s.ox, s.oy);
  if (length > s.maxDistance) {
    s.ox *= s.maxDistance / length;
    s.oy *= s.maxDistance / length;
    s.vx = 0;
    s.vy = 0;
  }
}

function restPosition(bone: any): { x: number; y: number } {
  const p = bone?.parent;
  if (!p) return { x: bone.x, y: bone.y };
  return { x: p.a * bone.x + p.b * bone.y + p.worldX, y: p.c * bone.x + p.d * bone.y + p.worldY };
}

function toBoneParentSpace(bone: any, dx: number, dy: number): { x: number; y: number } {
  const p = bone?.parent;
  if (!p) return { x: dx, y: dy };
  const det = p.a * p.d - p.b * p.c;
  if (!det || !Number.isFinite(det)) return { x: dx, y: dy };
  return {
    x: (p.d * dx - p.b * dy) / det,
    y: (-p.c * dx + p.a * dy) / det,
  };
}
