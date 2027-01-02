// Fetched at runtime: refreshing the data needs no rebuild.
import { createJsonLoader, trimSlash } from '@altterisk/game-hub/data';
import type { SkinKind, StoreKey } from '@/components/skinViewer/types';
import type { DataLocalized, Localized } from '@/lib/i18n';
import type { SceneTimelineData } from '@/components/skinViewer/scenes';
import type { VoiceIndex } from '@/lib/voice';
import type { SceneAudioIndex } from '@/lib/sceneAudio';
import type { GameLang, GameLocalized } from '@/lib/gameText';
import type { ItemIndex } from '@/lib/items';

const PUBLIC_BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? '';
const DATA_BASE = trimSlash(
  process.env.NEXT_PUBLIC_DATA_SOURCE === 'bucket'
    ? (process.env.NEXT_PUBLIC_DATA_BASE ?? '')
    : `${PUBLIC_BASE}/data`,
);

export type SkinListEntry = {
  key: string;
  kind: SkinKind;
  character: string;
  /** Two entries means the art diverges between store builds. */
  stores: StoreKey[];
  animations: number;
  faces: number;
  bodyGroups?: string[];
  hasBg: boolean;
  /** Uncensored attachments present in the ONE store build. */
  uncensored?: boolean;
  bytes?: Partial<Record<StoreKey, number>>;
};

export type SkinList = {
  skins: SkinListEntry[];
};

export type SdCharacter = {
  code: string;
  name: string;
  archive: string;
  skel: string;
  atlas: string;
  textures: string[];
  animations: string[];
  bounds: { x: number; y: number; width: number; height: number };
  dataScale: number;
  ppu: number | null;
  defaultAnimation: string | null;
  loop: boolean | null;
  cutin: {
    animation: string;
    duration: number;
    loop: boolean;
    camera: { name: string | null; start: number; duration: number; timeScale: number }[];
    audio: { name: string | null; start: number; duration: number; timeScale: number }[];
    activations: {
      track: string; name: string | null; start: number; duration: number; timeScale: number;
    }[];
    effects: {
      track: string;
      name: string;
      start: number;
      duration: number;
      bone: string | null;
      anchor: 'bone' | 'character' | 'camera' | 'ground';
      // the bone follower's flags; absent before the 2026-10-16 export
      followRotation?: boolean;
      followScale?: boolean;
      // sequencer-spawned prefabs: bone offset, Unit_Front placement, SortingGroup order
      offset?: [number, number];
      layer?: 'front';
      groupOrder?: number;
      emitters: (EmoteEmitter & {
        order?: number;
        blend?: 'add' | 'normal' | 'multiply' | 'screen';
        // 4 = draw `cutin.meshes[mesh]` per particle instead of a quad
        renderMode?: number;
        mesh?: string;
      })[];
    }[];
    // the skeleton renderer's sorting order; a lower emitter order draws behind it
    skeletonOrder?: number;
    // the battle unit root's scale: world units per skeleton unit
    unitScale?: number;
    meshes?: Record<string, { verts: number[]; uvs: number[]; tris: number[] }>;
    // CharacterCamera `m_FollowOffset` per axis and its euler z (`roll`, degrees): [time, a, b, c, d], value = ((a*dt + b)*dt + c)*dt + d
    cameraOffset?: Record<'x' | 'y' | 'z', number[][]> & { roll?: number[][] };
    shakes: {
      name: string | null; start: number; duration: number; timeScale: number;
      minAmplitude: number; maxAmplitude: number; frequency: number; useCurve: boolean;
      curve: { time: number; value: number; inSlope: number; outSlope: number }[];
    }[];
    tracks: {
      name: string; parent: number | null; infiniteClip: string | null;
      clips: {
        name: string | null; start: number; duration: number;
        timeScale: number; asset: string | null;
      }[];
    }[];
    voiceMarkers: { time: number; fast: boolean }[];
  } | null;
};

export type SdIndex = {
  characters: Record<string, SdCharacter>;
};

// `*En` is the game's own English column, null where that row is untranslated.
export type CharacterEntry = {
  code: string;
  /** No `Character_Base` row: a resources row and a prefab, nothing else. */
  unreleased?: boolean;
  /** Scenario-only rig — no base row either, and never fought. */
  storyOnly?: boolean;
  /** Unreleased, but already speaks in a story chapter that is out. */
  inStory?: boolean;
  /** ISO date the skins become available; absent once they are listed. */
  skinsLockedUntil?: string;
  /** The id the scripts address this character by, e.g. `dandelion`. */
  actorId?: string;
  name: string;
  nameEn: string | null;
  desc: string;
  descEn: string | null;
  iconPath: string | null;
  resourcesId: string | null;
  voiceGroupId: string | null;
  artist: string | null;
  artistEn: string | null;
  cv: string | null;
  cvEn: string | null;
  id?: number;
  characterType?: number;
  nameKey?: string;
  // indices into the matching table in `CharacterData.types`
  roleType?: number;
  divisionType?: number;
  factionType?: number;
  attributeType?: number;
  positionType?: number;
  approach?: number;
  hitRadius?: number;
  tribeType?: number;
  charGrade?: number;
  defaultStar?: number;
  nameUppercaseKey?: string;
  /** All-caps English gloss; a second, independent romanisation. */
  nameUppercase?: string | null;
  birthday?: number[] | null;
  // absent while the row is still a placeholder
  hobby?: string | null;
  hobbyEn?: string | null;
  specialty?: string | null;
  specialtyEn?: string | null;
  likes?: string | null;
  likesEn?: string | null;
  comment?: string | null;
  commentEn?: string | null;
  birthdayComment?: string | null;
  birthdayCommentEn?: string | null;
  /** Three liked gift item ids, indexing `CharacterData.items`. */
  giftItems?: number[];
  /** The regions dates are chosen from; their venues are `places[division]`. */
  dateDivisions?: number[];
  /** The venues the date script visits, in author order; a region holds more. */
  datePlaces?: number[];
  /** Join key into `CharacterData.skillSets`. */
  skillSetGroup?: number;
  /** Join key into `GrowthData.skill.groups`; playable roster only. */
  skillMaterialGroup?: number | null;
  /** Three equipment slot type ids, indexing `CharacterData.equipment`. */
  equipmentSlots?: number[];
  /** `start` runs once at the opening, `repeat` loops. */
  battlePatterns?: { start?: BattlePattern[]; repeat?: BattlePattern[] };
  /** Level 1, by star grade then `STAT_TYPE`; grade 6 is a cap row, not reachable. */
  baseStats?: Record<string, Record<string, number>>;
  // unannounced unit: level-1 stats only, no level growth
  statsProvisional?: boolean;
  /** What each level after the first adds, keyed the same way as `baseStats`. */
  levelStats?: Record<string, Record<string, number>>;
  /** Per affection rank from index 0; ranks accumulate. */
  loveStats?: Record<string, number>[];
  /** Playable roster only; `piece` pays the deep path. */
  infusion?: { piece: InfusionItem | null; nodes: InfusionNode[] };
};

export type InfusionPath = 'surface' | 'deep';

// `calc` follows `EquipmentOption`; `special` marks a skill damage rate, which is not a unit stat.
export type InfusionBonus = {
  stat: string | null;
  calc: string | null;
  value: number;
  special?: true;
};

export type InfusionNode = {
  path: InfusionPath;
  step: number;
  grade: number;
  core: boolean;
  cost: number;
  name: string | null;
  nameEn: string | null;
  icon: string | null;
  bonuses: InfusionBonus[];
};

export type InfusionItem = {
  ref: string;
  name: string | null;
  nameEn: string | null;
  icon: string | null;
};

export type InfusionInfo = {
  /** Pays the surface path. */
  material: InfusionItem | null;
  paths: Record<InfusionPath, { name: string | null; nameEn: string | null }>;
  labels: Record<string, { ko: string | null; en: string | null }>;
};

// The first row in `order` whose condition holds is the loop, re-checked before every cast.
export type BattlePattern = {
  name?: string | null;
  nameEn?: string | null;
  order: number;
  condition: number;
  conditionValue: string[];
  steps: number[];
};

// Value at level L is `value + perLevel * (L - 1)`; `ADDTION` is flat, `MULTIPLICATION` a fraction of base.
export type EquipmentOption = {
  stat: string | null;
  calc: string | null;
  value: number;
  perLevel: number;
};

export type EquipmentTier = {
  tier: number;
  maxLevel: number;
  icon: string | null;
  options: EquipmentOption[];
};

// `icon` is the empty slot's art; a tier carries the filled art.
export type EquipmentEntry = {
  name: string | null;
  nameEn: string | null;
  icon: string | null;
  tiers?: EquipmentTier[];
};

// `STAT_UI_DISPLAY_TYPE`: 1 whole number, 2 two-decimal percentage, 0 raw; base and equipment delta round separately.
export type StatTypeEntry = {
  name: string | null;
  en: string | null;
  display: number;
  order: number;
};

export type StatCaps = {
  level: number;
  star: number;
  love: number;
};

// Magnitude and duration are carried per skill level.
export type BuffEntry = {
  name: string | null;
  nameEn: string | null;
  desc: string | null;
  descEn: string | null;
  icon: string | null;
  /** 1 buff, 2 debuff, 3 crowd control, 0 uncategorised. */
  categorize: number;
  seconds: number;
  maxStack: number;
  dispellable: boolean;
};

export type ItemEntry = {
  name: string | null;
  nameEn: string | null;
  desc: string | null;
  descEn: string | null;
  flavor: string | null;
  flavorEn: string | null;
  icon: string | null;
};

export type PlaceEntry = {
  id: number;
  name: string | null;
  nameEn: string | null;
  desc: string | null;
  descEn: string | null;
  thumbnail: string | null;
};

// `base + up * (L - 1) + extra * floor((L - 1) / levelPeriod)`, one entry per value slot.
export type SkillMagnitude = {
  base: number[];
  up: number[];
  extra: number[];
};

/** `name` is null for the internal markers a skill sets and then clears. */
export type SkillDetailValue = {
  name: string | null;
  nameEn: string | null;
  id: string;
  // further ids merged under the same display name; a clear removes them too
  more?: string[];
};

// Individual states, not categories; the category fields hold `DURATION_CATEGORIZE_TYPE` / `ONETIME_CATEGORIZE_TYPE`.
export type SkillDetail = {
  kind: 'state' | 'instant' | 'durationCategory' | 'instantCategory';
  values: SkillDetailValue[];
};

// `SKILL_EFFECT_GIVE_CONDITION` decides what the values mean: state, `*_type` id, character id, HP fraction or stacks.
export type SkillGate = {
  condition: string | null;
  /** Whose property is tested: `CASTER` or `HOLDER`. */
  on: string | null;
  values: SkillDetailValue[];
};

export type SkillOp = {
  kind: 'onetime' | 'duration';
  op: string | null;
  /** Who the operation lands on: `CASTER` or `HOLDER`. */
  applyTo: string | null;
  /** The stat the magnitude scales off, and whose stat it is. */
  scale: string | null;
  scaleOf: string | null;
  // how the work picks its targets
  team: string | null;
  pick: string | null;
  sort: string | null;
  count: number;
  /** The coefficient on `scale`, per skill level. Absent when it is all zero. */
  value?: SkillMagnitude;
  /** Which states or categories a clear/immunity operation names. */
  detail?: SkillDetail;
  /** The condition the effect is only given under. */
  gate?: SkillGate;
  // proc chance 0-1; absent = always
  chance?: number;
  // a passive work's own check, e.g. a state at N stacks
  when?: { check: string | null; on: string | null; state: string | null; op: string | null; value: string | null };
  // a passive work's target: HOLDER, TRIGGER_TARGET or TRIGGER_INSTIGATOR
  via?: string | null;
  // the instant define a TRIGGER_TYPE_ONETIME_DEFINE_APPLY trigger listens for
  instant?: string;
  // set by foldRelays: a later step of a relayed trigger, and that step's per-battle limit
  then?: boolean;
  perBattle?: number;
  // duration operations only
  define?: string;
  name?: string | null;
  nameEn?: string | null;
  icon?: string | null;
  /** 1 buff, 2 debuff, 3 crowd control, 0 uncategorised. */
  categorize?: number;
  dispellable?: boolean;
  /** How long the state lasts, per skill level. */
  seconds?: SkillMagnitude;
  maxStack?: number;
  // the duration row; a STACK define stacks per row up to rowMaxStack (0 = no cap)
  row?: string;
  rowMaxStack?: number;
  stacking?: string | null;
  /** Seconds between ticks, when the state repeats its operation. */
  interval?: number;
  // % of the value each landing deals: one number for all, or one per landing; absent = 100
  weight?: number | number[];
  // % per detection tick inside one landing
  tickWeights?: number[];
  // lands on each target once per cast however many times the hitbox detects
  once?: boolean;
  // set by the resolver: fires only on a unit this cast already hit this many times
  repeat?: number;
};

// `count` is how many times the skill spawns this same hitbox.
export type SkillHit = {
  /** `X_AXIS`, `CIRCLE` or `GLOBAL`. */
  shape: string | null;
  range: number;
  /** Detections inside one spawn, and the seconds between them. */
  ticks: number;
  cycle: number;
  delay: number;
  count: number;
  offset?: 'FORWARD' | 'BACKWARD';
  offsetValue?: number;
  offsetZ?: number;
  fieldCenter?: boolean;
  lifetime?: number;
  attach?: 'ATTACH_TARGET' | 'ATTACH_DISPATCHER';
  // units per second the hitbox's effect travels toward the cast target
  chase?: number;
  // opened when the dispatcher's effect reaches its cast target, not at cast
  arrive?: boolean;
  flight?: Flight;
  // the dispatcher spawns a visible effect
  effect?: boolean;
  /** What the hitbox anchors on, not who it affects; authored per event. */
  cast?: {
    team: string | null;
    range: string | null;
    rangeValue: number;
    pick: string | null;
    sort: string | null;
    count: number;
  };
  ops: SkillOp[];
};

// A passive's flat grant, applied for the whole battle.
export type SkillStat = {
  stat: string | null;
  scale: string | null;
  multiple: number;
  /** A party-composition gate, when the grant is conditional. */
  condition: string | null;
  conditionValue: string[];
};

// `on` is a `PASSIVE_TRIGGER_TYPE`.
export type SkillTrigger = {
  on: string | null;
  check: string | null;
  cooldown: number;
  limit: number;
  // the define a duration trigger listens to, or the trigger's threshold
  value?: string[];
  ops: SkillOp[];
  // set by foldRelays: the state the triggering unit must hold
  holds?: string;
};

export type SkillMoveTarget = {
  type: string;
  cast?: SkillHit['cast'];
  offset?: number;
  seconds?: number;
  lookAtTarget?: boolean;
};

// An active skill has `hits`, a passive `stats` and `triggers`; the battle arithmetic over them is not decoded.
export type SkillBehaviour = {
  attack?: boolean;
  fever?: number;
  /** Non-hitbox events the cast fires, e.g. `MOVE_TO_TARGET`. */
  moves?: string[];
  // per move event: whom it goes to and the x offset past (+) or short of (−) the target
  moveTargets?: SkillMoveTarget[];
  hits?: SkillHit[];
  stats?: SkillStat[];
  triggers?: SkillTrigger[];
  summons?: SkillSummon[];
};

// `unit` keys `CharacterData.summons`; a row spawns only while its check holds
export type SkillSummon = {
  unit: number; replace?: boolean; delay?: number; seconds: number;
  when?: { on: string | null; check: string | null; state: string; op: string | null; value: string };
};

export type SummonEntry = Pick<CharacterEntry, 'battlePatterns' | 'baseStats' | 'levelStats'> & {
  code: string; id: number; skillSetGroup: number;
};

// One pre-rendered `desc` per skill level, carrying the game's `<color=#rrggbb>` markup.
export type SkillVariant = {
  when: {
    check: string | null; type: string | null; define: string;
    name: string | null; nameEn: string | null; value: number; op: string | null;
  };
  action: string | null;
  behaviour: SkillBehaviour | null;
};

export type SkillEntry = {
  name: string | null;
  nameEn: string | null;
  desc: string[];
  descEn: string[] | null;
  /** The states it applies, one list per skill level; aligned with `desc`. */
  buffs: BuffEntry[][];
  icon: string | null;
  /** Star grade at which the slot unlocks. Passive tiers are 3 / 4 / 5. */
  openStar: number;
  /** 1 attack, 2 active, 3 burst, 4 passive, 5 trigger. */
  categorize: number;
  /** Unique among one character's skills; a rotation step names it. */
  skillType: number;
  maxLevel: number;
  levelable: boolean;
  /** The period of the extra growth step; see `SkillMagnitude`. */
  levelPeriod: number;
  /** What it does, as opposed to what its description says it does. */
  behaviour?: SkillBehaviour;
  variant?: SkillVariant;
};

// `icons` is every icon column in preference order.
export type TypeEntry = {
  name: string;
  en?: string | null;
  nameKey: string | null;
  icon: string | null;
  icons?: string[];
  color?: string;
};

export type CharacterData = {
  characters: Record<string, CharacterEntry>;
  types: {
    attribute: Record<string, TypeEntry>;
    role: Record<string, TypeEntry>;
    position: Record<string, TypeEntry>;
    division: Record<string, TypeEntry>;
    faction: Record<string, TypeEntry>;
  };
  /** Keyed by item id; only the ones some character likes. */
  items: Record<string, ItemEntry>;
  /** Keyed by division type. */
  places: Record<string, PlaceEntry[]>;
  /** Keyed by slot type id. */
  equipment: Record<string, EquipmentEntry>;
  /** Keyed by `STAT_TYPE` constant. */
  statTypes: Record<string, StatTypeEntry>;
  statCaps: StatCaps;
  battle?: { minusDefDamageAmpCap?: number };
  /** Index 0 is affection level 1. */
  loveTitles: { name: string | null; en: string | null }[];
  /** `skillSetGroup` -> star grade -> the skill ids that grade has. */
  skillSets: Record<string, Record<string, number[]>>;
  skills: Record<string, SkillEntry>;
  infusion?: InfusionInfo;
  summons?: Record<string, SummonEntry>;
};

// An enemy is a `Character_Base` row: same code, kit already in `skillSets` / `skills`.
export type StageEnemy = {
  code: string;
  name: string | null;
  nameEn: string | null;
  iconPath: string | null;
  roleType?: number | null;
  attributeType?: number | null;
  positionType?: number | null;
  skillSetGroup?: number | null;
};

/** One slot in a wave's line-up; the list keeps the game's own ordering. */
export type WaveSlot = {
  /** Absent when the id resolves to no character code. */
  code?: string;
  /** The raw id, only when it resolves to no code. */
  id?: number;
  level?: number | null;
  // keys into `StageData.enemyStats.base` / `.level`
  baseStat?: number;
  levelStat?: number;
  // the wave's attribute override, replacing the character's own
  attribute?: number;
};

export type WaveEvent = {
  trigger?: string | null;
  /** A named `WAVE_CUSTOM_ACTIVE_EVENT_TYPE`, or its raw constant. */
  kind: string;
  value?: string | null;
  lines?: { order: number; icon: string | null; text: DataLocalized | null }[] | null;
};

export type StageWave = {
  sequence: number;
  encounter?: string | null;
  bossCode?: string;
  bgm?: string | null;
  events?: WaveEvent[] | null;
  enemies: WaveSlot[];
};

/** One payout row. `ref` keys `StageData.drops` when the reward names a thing. */
export type StageDrop = {
  /** A named `REWARD_TYPE`, or its raw constant. */
  type: string;
  id: number;
  /** One amount, or a min/max pair when the reward is authored as a range. */
  amount: number[];
  /** A named `DROP_TYPE`; `always` is guaranteed. */
  drop: string;
  /** Absent when the drop is certain. */
  chance?: number;
  ref?: string;
};

export type DropEntry = {
  name: string | null;
  nameEn: string | null;
  icon: string | null;
  grade?: number;
  // equipment and vouchers only: the number the game prints in the slot corner
  tier?: number;
};

/** `first` is the one-time clear, `star` the mission reward, `repeat` per clear. */
export type StageRewards = Partial<Record<'first' | 'star' | 'repeat', StageDrop[]>>;

export type StageEntry = {
  id: number;
  mode: string;
  zoneId?: number;
  order?: number;
  /** The only difficulty signal a story stage carries. */
  nameKey?: string;
  /** The game's `{0}`-style template; the arguments are filled by `stageName`. */
  nameTemplate?: DataLocalized;
  /** Korean authoring name, the only name a narrative stage has. */
  devName?: string;
  /** The Nemesis boss this stage fields, where the family names one. */
  bossName?: string;
  recommendLevel?: string;
  weakAttribute?: number;
  stamina?: number;
  /** What one clear costs and in which currency; varies by mode. `ref` keys `StageData.drops`. */
  entry?: { ref: string; amount: number };
  subMissionGroup?: string;
  /** Field prefab stem; the art itself is not extracted. */
  background?: string;
  bgm?: string;
  waveGroup: number;
  /** Key into `StageData.groups`. */
  group: string;
  rewards?: StageRewards;
  waves: StageWave[];
};

export type StageZone = {
  id: number;
  order?: number;
  difficulty?: string;
  /** Absent for the story zones, whose `zone_name_id` has no `Lang_Data` row. */
  name?: DataLocalized;
  /** Korean authoring name; the story zones' only name. */
  devName?: string;
  /** `zone` icon group. Only the story and event zones have one. */
  image?: string;
};

// Not the same axis in every mode: a story chapter, a Nemesis season, or one event.
export type StageGroup = {
  key: string;
  mode: string;
  name?: DataLocalized;
  devName?: string;
  /** Sort key within the mode. */
  order?: number;
  chapter?: number;
  difficulty?: string;
  /** Resolve through `GROUP_ICON_GROUPS`; a season's art is a boss portrait. */
  image?: string;
  /** The page logo, in the `banner` group; only extracted pages have one. */
  banner?: string;
  zoneId?: number;
  archiveDifficulty?: number;
  archiveNode?: number;
  /** ISO dates, on the modes the game schedules. */
  from?: string;
  to?: string;
};

export type StageSubMission = {
  id: number;
  type: number;
  /** A party check's first value is a row of `checkTable`, not a count. */
  values: number[];
  checkTable?: keyof CharacterData['types'];
  text: DataLocalized | null;
};

export type StageData = {
  modes: { key: string; label: DataLocalized; tile?: string }[];
  /** Keyed by zone id. */
  zones: Record<string, StageZone>;
  /** Keyed by `StageEntry.group`. */
  groups: Record<string, StageGroup>;
  /** Keyed by sub-mission group id. */
  subMissions: Record<string, StageSubMission[]>;
  /** Keyed by character code. */
  enemies: Record<string, StageEnemy>;
  enemyStats?: {
    base: Record<string, Record<string, number>>;
    level: Record<string, Record<string, number>>;
  };
  // baseStat -> pattern group ids; a wave enemy runs its wave row's rotation
  enemyPatterns?: Record<string, { start?: string; repeat?: string }>;
  // steps are `skill_type`s, unresolved ones kept
  patternGroups?: Record<string, BattlePattern[]>;
  /** Keyed `<type>:<id>` — what a drop's `ref` points at. */
  drops: Record<string, DropEntry>;
  stages: StageEntry[];
  /** Per mode, the stages dropped because the pack carries no waves for them. */
  _skipped?: Record<string, number>;
};

const json = createJsonLoader({ urls: (name) => [dataUrl(name)] });

export function dataUrl(name: string): string {
  return `${DATA_BASE}/${name}`;
}

function fetchJson<T>(name: string): Promise<T> {
  return json.load<T>(name);
}

export function loadSkinList(): Promise<SkinList> {
  return fetchJson<SkinList>('skin_list.json');
}

export type SdNpc = Omit<SdCharacter, 'name' | 'cutin' | 'ppu' | 'defaultAnimation' | 'loop'>
  & { ppu?: number; defaultAnimation?: string; loop?: boolean };

export function loadSdNpcIndex(): Promise<{ characters: Record<string, SdNpc> }> {
  return fetchJson<{ characters: Record<string, SdNpc> }>('sd_npc.json');
}

export type NemesisIntroIndex = Record<string, string[]>;

export function loadNemesisIntros(): Promise<NemesisIntroIndex> {
  return fetchJson<NemesisIntroIndex>('nemesis_intro.json');
}

export function loadSdIndex(): Promise<SdIndex> {
  return fetchJson<SdIndex>('sd.json');
}

export function loadSceneTimelines(): Promise<SceneTimelineData> {
  return fetchJson<SceneTimelineData>('scene_timelines.json');
}

export function loadVoice(): Promise<VoiceIndex> {
  return fetchJson<VoiceIndex>('voice.json');
}

export function loadSceneAudio(): Promise<SceneAudioIndex> {
  return fetchJson<SceneAudioIndex>('scene_audio.json');
}

// Event, screen and cut-in codes have no entry, so callers fall back to the code.
export function loadCharacters(): Promise<CharacterData> {
  return fetchJson<CharacterData>('characters.json').then(dropPlaceholderTiers);
}

// A tier that repeats the tier below on every slot is unreleased; an open tier can still repeat it on some slots.
export function dropPlaceholderTiers(data: CharacterData): CharacterData {
  const slots = Object.values(data.equipment ?? {});
  const open = new Set(slots.flatMap((slot) => (slot.tiers ?? [])
    .filter((row, i, all) => !i || JSON.stringify(row.options) !== JSON.stringify(all[i - 1].options))
    .map((row) => row.tier)));
  for (const slot of slots) {
    if (slot.tiers) slot.tiers = slot.tiers.filter((row) => open.has(row.tier));
  }
  return data;
}

// What the icon pipeline published, so an unpublished icon is never rendered.
export type IconManifest = {
  groups: Partial<Record<
    'ui' | 'char' | 'cutin' | 'skin' | 'item' | 'skill' | 'place' | 'buff' | 'equip'
    | 'zone' | 'tile' | 'banner' | 'infusion' | 'archive' | 'story' | 'deco' | 'tier' | 'song',
    string[]>>;
};

export function loadStages(): Promise<StageData> {
  return fetchJson<StageData>('stages.json');
}

export function loadBattleData<T>(name: 'kits' | 'story' | 'ascent' | 'event' | 'archive'): Promise<T> {
  return fetchJson<T>(`battle/${name}.json`);
}

export function loadIcons(): Promise<IconManifest> {
  return fetchJson<IconManifest>('icons.json');
}

/** One line of a growth bill. `ref` is keyed the same way a stage drop is. */
export type MaterialCost = { ref: string; amount: number };

/** Charged per point of experience applied, on top of the experience itself. */
export type LevelFee = { ref: string; perExp: number } | null;

export type GrowthMaterial = {
  name?: string | null;
  nameEn?: string | null;
  icon?: string | null;
  /** What the tracker groups it under: `goods`, `skill`, `equipPiece`, … */
  kind?: string;
  grade?: number;
  // equipment and vouchers only: the number the game prints in the slot corner
  tier?: number;
};

// `skill.costs` is keyed by the level being left; `accumExp` is a total, not a step.
export type GrowthData = {
  /** Keyed `<type>:<id>`, the same key a stage drop's `ref` uses. */
  materials: Record<string, GrowthMaterial>;
  /** Bills naming an item this pack ships no row for — tier 5 on eight slots. */
  _noItemRow?: string[];
  skill: {
    /** `SKILL_CATEGORIZE_TYPE` -> the level the material table reaches. */
    maxLevel: Record<string, number>;
    /** `CharacterEntry.skillMaterialGroup` -> categorize -> cost curve id. */
    groups: Record<string, Record<string, number>>;
    costs: Record<string, Record<string, MaterialCost[]>>;
  };
  equipment: {
    tiers: { tier: number; maxLevel: number }[];
    accumExp: Record<string, number>;
    /** The stored balance's ref — where a feed's excess ends up. */
    pool: string;
    /** Ref -> the experience it is worth; the balance itself is worth one. */
    expItems: Record<string, number>;
    levelFee: LevelFee;
    /** Tier reached -> slot type -> that tier's bill. */
    tierUp: Record<string, Record<string, MaterialCost[]>>;
  };
  unit: {
    accumExp: Record<string, number>;
    pool: string;
    expItems: Record<string, number>;
    levelFee: LevelFee;
  };
  star: StarGrowth;
  infusion?: { material: string };
};

/** A purchase tier holds through that lifetime count; a null `through` is the last, uncapped one. */
export type ExchangeTier = { through: number | null; price: number };

/** Memories, the second economy: a unit's own memory item plus the currency the shop takes. */
export type StarGrowth = {
  max: number;
  /** Star being left -> memories it costs. */
  upgrade: Record<string, number>;
  upgradeFee: Record<string, MaterialCost> | null;
  /** Default star -> memories to unlock an unowned unit. */
  open: Record<string, number>;
  /** Default star -> what one duplicate pays. */
  duplicate: Record<string, { pieces: number; amount: number }>;
  duplicateRef: string | null;
  /** Character code -> its memory item's ref. */
  pieces: Record<string, string>;
  exchange: {
    ref: string | null;
    name: string;
    resets: boolean;
    tiers: ExchangeTier[];
    codes: string[];
    /** Only the characters priced off the shared ladder. */
    ladders: Record<string, ExchangeTier[]> | null;
  } | null;
};

export function loadGrowth(): Promise<GrowthData> {
  return fetchJson<GrowthData>('growth.json');
}

// Placement is authored: an emote names a slot, a rig the bone and offset; only the size factor is applied in code.
export type EmoticonSlot = 'Mouth' | 'OutsideHead' | 'InsideHead';

// Time, value, in slope, out slope; a null slope is Unity's infinite tangent, which steps.
export type EmoteCurveKey = [number, number, number | null, number | null];

// Unity `MinMaxCurve`: `m` 0 constant, 1 curve, 2 two curves, 3 two constants; `s` value or maximum, `n` mode 3 minimum.
export type EmoteCurve = {
  m: number;
  s: number;
  n?: number;
  k?: EmoteCurveKey[];
  j?: EmoteCurveKey[];
};

/** A `Gradient`: colour keys `[t, r, g, b]`, alpha keys `[t, a]`, `f` 1 = step. */
export type EmoteGradientStops = {
  c: [number, number, number, number][];
  a: [number, number][];
  f: number;
};

// Unity `MinMaxGradient`: `m` 0 colour, 1 gradient, 2 two colours, 3 two gradients, 4 a random point.
export type EmoteGradient = {
  m: number;
  c?: [number, number, number, number];
  d?: [number, number, number, number];
  g?: EmoteGradientStops;
  h?: EmoteGradientStops;
};

export type EmoteBurst = {
  t: number;
  n: EmoteCurve;
  cycles: number;
  interval: number;
  probability: number;
};

export type EmoteEmitter = {
  name: string;
  /** Key into `EmoticonManifest.sheets`, and the file under `emoticons/fx/`. */
  sheet: string;
  // one of the four FX Shader Graphs: tiling UV from particle Custom1 (null without the custom stream), alpha mask, HDR tint
  shaderGraph?: {
    shader: string; hdrOn: boolean; hdr: [number, number, number]; alphaStrength: number;
    tile?: [EmoteCurve, EmoteCurve] | null; offset?: [EmoteCurve, EmoteCurve] | null; maskChannel?: 'a' | 'r' | null; mask?: string;
  };
  // the fraction of particles whose quad the renderer mirrors on x and y
  rendererFlip?: [number, number];
  // the material's blend (shader pass factors), the renderer's sorting order, mesh-mode geometry
  blend?: 'normal' | 'add' | 'multiply' | 'screen';
  order?: number;
  mesh?: { verts: number[]; uvs: number[]; tris: number[] };
  tiles: [number, number];
  /** The emitter's own transform, relative to the prefab root. */
  position: [number, number];
  angle: number;
  scale: [number, number];
  duration: number;
  looping: boolean;
  startDelay: EmoteCurve;
  simulationSpeed: number;
  maxParticles: number;
  /** `ParticleSystemRenderer.renderAlignment`. */
  align: number;
  flip?: number;
  // `scalingMode`: 0 hierarchy, 1 local (own transform only), 2 shape (size unscaled)
  scaling?: number;
  ownScale?: [number, number];
  pivot: [number, number];
  start: {
    lifetime: EmoteCurve;
    speed: EmoteCurve;
    size: EmoteCurve;
    sizeY?: EmoteCurve;
    // mesh-mode emitters only
    sizeZ?: EmoteCurve;
    rotationX?: EmoteCurve;
    rotationY?: EmoteCurve;
    rotation: EmoteCurve;
    color: EmoteGradient;
    gravity: EmoteCurve;
    flipRotation: number;
  };
  emission?: { rate: EmoteCurve; bursts: EmoteBurst[] };
  shape?: {
    // `ParticleSystemShapeType`, Unity's numbering.
    type: number;
    radius: number;
    radiusThickness: number;
    arc: number;
    /** 0 random, 3 spread across one burst. */
    arcMode: number;
    rotation: number;
    position: [number, number];
    randomDirection: number;
    alignToDirection: boolean;
    scale?: [number, number, number];
    rotation3?: [number, number, number];
    donutRadius?: number;
    angle?: number;
    length?: number;
  };
  size?: { curve: EmoteCurve; y: EmoteCurve; separateAxes: boolean };
  color?: { gradient: EmoteGradient };
  velocity?: {
    x: EmoteCurve;
    y: EmoteCurve;
    radial: EmoteCurve;
    speedModifier: EmoteCurve;
    inWorldSpace: boolean;
  };
  spin?: { curve: EmoteCurve };
  force?: { x: EmoteCurve; y: EmoteCurve; randomizePerFrame: boolean };
  uv?: {
    frame: EmoteCurve;
    startFrame: EmoteCurve;
    cycles: number;
    animationType: number;
    rowMode: number;
    rowIndex: number;
  };
  // render mode None: the particles draw nothing, only their trail
  renderNone?: boolean;
  trail?: {
    mode: number;
    ratio: number;
    lifetime: EmoteCurve;
    minVertexDistance: number;
    textureMode: number;
    worldSpace: boolean;
    dieWithParticles: boolean;
    sizeAffectsWidth: boolean;
    sizeAffectsLifetime: boolean;
    inheritParticleColor: boolean;
    color: EmoteGradient;
    width: EmoteCurve;
    colorOverTrail: EmoteGradient;
  };
};

export type EmoticonManifest = {
  /** Sheet name -> pixel size, for the tile grid. */
  sheets: Record<string, [number, number]>;
  emotes: Record<string, {
    slot: EmoticonSlot;
    height: number;
    aspect: number;
    emitters: EmoteEmitter[];
  }>;
  actors: Record<string, {
    /** The rig's baked look direction; mirrors an emote whose slot has no side. */
    look: 'Center' | 'Left' | 'Right';
    bones: Record<EmoticonSlot, string>;
    offsets: Record<EmoticonSlot, [number, number]>;
  }>;
};

export function loadEmoticons(): Promise<EmoticonManifest> {
  return fetchJson<EmoticonManifest>('emoticons.json');
}

// `grades` is the result grades that pick this rig: child 1 and 2, adult 3.
export type GachaRig = {
  key: string;
  asset: string;
  skel: string;
  atlas: string;
  pages: string[];
  /** `SkeletonDataAsset.scale`, applied at parse time as the game applies it. */
  dataScale: number;
  grades: number[];
  animations: string[];
  durations: Record<string, number>;
  cameraBone: string | null;
  jiggleBone: string | null;
};

export type GachaIndex = {
  drawer: { pixelPerUnit: number };
  jiggler: { maxDistance: number; springStrength: number; springDamping: number };
  rigs: Record<'child' | 'adult', GachaRig>;
};

export type ArchiveWindow = { start: string; end: string };

export type ArchiveIndex = {
  title?: GameLocalized;
  seasons: {
    id: number;
    open?: ArchiveWindow;
    progress?: ArchiveWindow;
    reward?: ArchiveWindow;
    support: string[];
    startCount: number;
    minimum: { star: number; level: number; normalSkill: number; burstSkill: number; equipmentTier: number };
    scores: { score: number; rewards: EventReward[] }[];
    difficulties: {
      difficulty: number;
      nodes: { order: number; type: 'battle' | 'augment'; groups?: string[]; pools?: string[] }[];
    }[];
  }[];
  augments: Record<string, {
    name?: GameLocalized; desc?: GameLocalized; icon?: string; trigger?: string; rarity?: string;
    appear?: string; appearValue?: number; tags?: string[]; joinCode?: string;
  }>;
  pools: Record<string, number[]>;
  refs: Record<string, EventRef>;
};

export function loadArchive(): Promise<ArchiveIndex> {
  return fetchJson<ArchiveIndex>('archive.json');
}

export type RewardWindow = { start: string; end: string };

export type RewardQuest = {
  id: number;
  name?: GameLocalized;
  desc?: GameLocalized;
  complete: number;
  levels: { count: number; points?: number; rewards?: string }[];
};

export type RewardMissionSet = {
  id: number | null;
  type?: 'daily' | 'weekly' | 'achievement' | 'event_hub' | 'main_event';
  retired?: boolean;
  name?: GameLocalized;
  event?: number;
  pickup?: string;
  tab?: string;
  open?: RewardWindow;
  reset?: 'daily' | 'weekly' | 'monthly';
  point?: { name?: GameLocalized; icon?: string; steps: { need: number; rewards?: string }[] };
  groups: { id: number; name?: GameLocalized; quests: RewardQuest[] }[];
};

export type RewardIndex = {
  arena: {
    tile?: string;
    banner?: string;
    tiers: { type: number; name?: GameLocalized; icon?: string; needScore: number }[];
    seasons: {
      id: number; order: number; open?: RewardWindow; progress?: RewardWindow; reward?: RewardWindow;
      stage?: {
        id: number; name?: GameLocalized; time?: number;
        effects?: string[];
      };
      during?: { condition: string; value: number; rewards?: string }[];
      end?: { condition: string; value: number; rewards?: string }[];
    }[];
  };
  nemesis: {
    tile?: string;
    tiers: { type: number; name?: GameLocalized; icon?: string; topPercent: number }[];
    seasons: {
      id: number; name?: GameLocalized; banner?: string; tile?: string;
      open?: RewardWindow; progress?: RewardWindow; reward?: RewardWindow;
      zones?: { zone: number; name?: GameLocalized; effects: { key: string; from: number }[] }[];
      scores?: { score: number; rewards: string }[];
      tiers?: { tier: number; rewards: string }[];
      missions?: {
        order: number; type: string; text?: GameLocalized; values?: number[];
        zones?: (GameLocalized | null)[]; rewards?: string;
      }[];
    }[];
  };
  missions: RewardMissionSet[];
  passes: {
    id: number; type: string; name?: GameLocalized; open?: RewardWindow; levelExp: number; maxLevel: number;
    categories?: { name?: GameLocalized; reset?: string; quests: RewardQuest[] }[];
    levels?: {
      level: number; free?: string; paid?: string; highlightFree?: boolean; highlightPaid?: boolean; core?: boolean;
    }[];
  }[];
  effects: Record<string, { title?: GameLocalized; desc?: GameLocalized; icon?: string }>;
  rewardGroups: Record<string, EventReward[]>;
  refs: Record<string, EventRef>;
};

export type ShopProduct = {
  id: number;
  code?: string;
  rewards?: (EventReward & { code?: string })[];
  price?: { ref?: string; amount: number };
  ladder?: { upTo?: number; price: number }[];
  limit?: number;
  requires?: string;
  open?: RewardWindow;
};

export type ShopEntry = {
  id: number;
  kind: 'common' | 'event' | 'mileage';
  name?: GameLocalized;
  open?: RewardWindow;
  refresh?: 'daily' | 'weekly' | 'monthly';
  reset?: { days: number[]; time: string };
  event?: number;
  eventName?: GameLocalized;
  stagesEnd?: string;
  banner?: number;
  bannerName?: GameLocalized;
  products: ShopProduct[];
};

export type ShopIndex = { shops: ShopEntry[]; refs: Record<string, EventRef> };

export function loadShops(): Promise<ShopIndex> {
  return fetchJson<ShopIndex>('shops.json');
}

export function loadRewards(): Promise<RewardIndex> {
  return fetchJson<RewardIndex>('rewards.json');
}

// A projectile lands `seconds` after launch, or after distance / `speed`.
export type Flight = { speed?: number; seconds?: number };

export type SkillTiming = {
  clip?: string; seconds?: number; cooldown?: number;
  hits?: number[]; pause?: { from?: number; to?: number };
  effects?: { at: number; flight?: Flight }[];
};

// `appear`: a summon's `00_summon` clip, played before it first acts
export type SkillTimingDoc = { characters: Record<string, Record<string, SkillTiming>>; appear?: Record<string, number> };

export function loadSkillTiming(): Promise<SkillTimingDoc> {
  return fetchJson<SkillTimingDoc>('skilltiming.json');
}

export type VoiceLine = { id: string; cat: string; text?: GameLocalized };

export function loadVoiceLines(): Promise<{ characters: Record<string, VoiceLine[]> }> {
  return fetchJson<{ characters: Record<string, VoiceLine[]> }>('voicelines.json');
}

export function loadItems(): Promise<ItemIndex> {
  return fetchJson<ItemIndex>('items.json');
}

export function loadGachaIndex(): Promise<GachaIndex> {
  return fetchJson<GachaIndex>('gacha.json');
}

export type EventArtRig = {
  asset: string;
  skel: string;
  atlas: string;
  dataScale: number;
  animations: string[];
  role: 'character' | 'box' | 'unit';
  // a unit rig's character or summon code
  code?: string;
  start: string;
  idle?: string[];
  actions?: string[];
  reactions?: string[];
};

export type ChibiClip = {
  duration: number;
  loop: boolean;
  rate: number;
  sprites?: string[];
  sprite?: number[];
  rotation?: number[];
  scaleX?: number[];
  scaleY?: number[];
};

export type EventChibi = {
  name: string;
  role: 'leader' | 'follower';
  facesRight: boolean;
  size: [number, number];
  x: number;
  runSpeed: number;
  run: ChibiClip;
  idle: ChibiClip;
};

export type EventSticker = {
  name: string;
  sprite: string;
  size: [number, number];
  pivot: [number, number];
  x: number;
  rotation: number;
  scale: [number, number];
  idle?: ChibiClip;
  stories?: number[];
};

export type EventDraw =
  | { style: 'bead'; beadFrom: string; beadTo: string }
  | { style: 'box'; restIdle: number; drawIdle: number; boxRest: string; boxOpen: string; boxDelay?: number };

export type EventArt = {
  key: string;
  rigs: EventArtRig[];
  units?: EventArtRig[];
  chibis: EventChibi[];
  stickers: EventSticker[];
  draw?: EventDraw;
  // sprite -> pixel hash, so a renamed copy reads as the same picture
  hashes?: Record<string, string>;
};

export type HubImage = {
  path: string;
  sprite: string;
  x: number;
  y: number;
  size: [number, number];
  pivot: [number, number];
  scale: [number, number];
  rotation: number;
  origin: [number, number];
  alpha: number;
  active: boolean;
};

export type HubClip = {
  duration: number;
  loop: boolean;
  rate: number;
  tracks: Record<string, number[]>;
  sprites?: string[];
  events?: { time: number; name: string; int: number }[];
};

export type HubPlaced = Omit<HubImage, 'path' | 'sprite' | 'origin' | 'alpha' | 'active'>;

export type HubRoom = {
  key: string;
  kind: 'room';
  size: [number, number];
  rig: {
    asset: string; skel: string; atlas: string; dataScale: number; ppu: number;
    animations: string[]; x: number; y: number;
  };
  steps: string[];
  mix: number;
  rooms: { bright: HubPlaced & { sprite: string }; dark: HubPlaced & { sprite: string } };
  shadow: { bone: string; images: HubImage[] };
  door: HubPlaced & { images: HubImage[]; close: HubClip; open: HubClip };
  sfx: string[];
  voices: { folder: string; ids: string[] };
};

export type HubPhoto = {
  key: string;
  kind: 'photo';
  size: [number, number];
  sprite: string;
  images: HubImage[];
  clip: HubClip;
};

export type HubMission = { id: number; name: GameLocalized; open?: RewardWindow };

export type HubArt = (HubRoom | HubPhoto) & { mission?: HubMission };

export type EventArtIndex = { events: Record<string, EventArt>; hub?: Record<string, HubArt> };

export function loadEventArt(): Promise<EventArtIndex> {
  return fetchJson<EventArtIndex>('event_art.json');
}

export type GameEvent = {
  id: number;
  kind: 'main' | 'luckyDraw';
  name: GameLocalized;
  desc?: GameLocalized;
  start: string;
  end: string;
  stagesEnd?: string;
  accountDays?: number;
  banner?: string;
  goodsIcon?: string;
  stageGroup?: string;
  chapter?: number;
  scenes?: number;
  pickups?: string[];
  cast?: string[];
  exchange?: EventExchange[];
  attendance?: { days: { day: number; rewards: EventReward[] }[] }[];
  songs?: { id: string; name: GameLocalized }[];
  bonus?: { code: string; rate: number }[];
};

export type EventReward = { ref?: string; type?: string; id?: number; amount?: number[] };

export type EventExchange =
  | {
    kind: 'shop';
    products: { rewards: EventReward[]; price?: { ref: string; amount: number }; limit?: number }[];
  }
  | {
    kind: 'box';
    cost: { ref: string; amount: number };
    maxDraws?: number;
    milestones?: { draws: number; rewards: EventReward[] }[];
    rounds: {
      round: number; repeat: boolean;
      items: { rewards: EventReward[]; count: number; grade?: string }[];
      collection?: { grade?: string; count: number; rewards: EventReward[] }[];
    }[];
  };

export type EventRef = { name?: GameLocalized; icon?: string; grade?: number };

export type EventIndex = {
  offset: string; bonusMax?: number; events: GameEvent[]; refs: Record<string, EventRef>;
  banners?: { start: string; end: string; codes: string[] }[];
};

export function loadEvents(): Promise<EventIndex> {
  return fetchJson<EventIndex>('events.json');
}

export type StoryScene = {
  id: number;
  route: 'main' | 'high' | 'low';
  name?: GameLocalized;
  desc?: GameLocalized;
  script?: string;
  battle?: number;
  // dialogue, battle, dialogue, in play order; absent when the scene is one script
  parts?: StoryPart[];
  lines?: number;
  voiced?: number;
};

// `labels` plays those sections of the script in order; a `scene` part hands over to the skin viewer's story scene.
export type StoryPart = { script: string; labels?: string[] } | { battle: number } | { scene: BondSceneKind; skin?: string };

export type StoryBark = { icon: string | null; text: GameLocalized | null; side: 'left' | 'right'; delay: number; hold: number };

export type StoryBattle = {
  bgm: string | null;
  steps: { wait: number; barks?: StoryBark[]; script?: string; end?: boolean }[];
};

export type StoryChapter = {
  id: number;
  episode: number;
  kind: 'main' | 'event' | 'nemesis' | 'side';
  name: GameLocalized;
  desc?: GameLocalized;
  background?: string;
  art?: string;
  event?: number;
  cast?: string[];
  scenes: StoryScene[];
};

export type StoryEpisode = {
  id: number;
  kind: StoryChapter['kind'];
  name?: GameLocalized;
  chapters: number[];
};

export type StoryIndex = {
  langs: GameLang[];
  episodes: StoryEpisode[];
  labels?: Partial<Record<StoryChapter['kind'], GameLocalized>>;
  chapters: Record<string, StoryChapter>;
};

export type StoryLine = {
  k: 'line' | 'narration' | 'place' | 'choice' | 'chat';
  t: string;
  n?: string;
  c?: string;
  v?: string;
};

export type StoryChapterText = { scenes: Record<string, StoryLine[]> };

export function loadStoryIndex(): Promise<StoryIndex> {
  return fetchJson<StoryIndex>('story/index.json');
}

export function loadStoryChapter(lang: GameLang, chapter: number): Promise<StoryChapterText> {
  return fetchJson<StoryChapterText>(`story/${lang}/${chapter}.json`);
}

export type StoryCommand = {
  class: string;
  line?: number;
  inline?: number;
  indent?: number;
  label?: string | null;
  fields: Record<string, string>;
  text?: string;
  texts?: GameLocalized;
  author?: string;
  loc?: Record<string, GameLocalized>;
};

export type StoryScript = { path: string; commands: StoryCommand[] };

export type StoryScriptIndex = {
  actors: Record<string, string>;
  facing: Record<string, number>;
  names: Record<string, GameLocalized>;
  backgrounds: Record<string, [number, number]>;
  scripts: Record<string, string[]>;
};

export function loadStoryScriptIndex(): Promise<StoryScriptIndex> {
  return fetchJson<StoryScriptIndex>('story_scripts/index.json');
}

export function loadStoryScript(path: string): Promise<StoryScript> {
  return fetchJson<StoryScript>(`story_scripts/${path}.json`);
}

export function storyBackgroundUrl(name: string): string {
  return `${DATA_BASE}/story_scripts/bg/${encodeURIComponent(name)}.webp`;
}

export function storyAssetUrl(folder: string, name: string): string {
  return `${DATA_BASE}/story_scripts/${folder}/${encodeURIComponent(name)}.webp`;
}

export function loadStoryFx<T>(): Promise<T> {
  return fetchJson<T>('story_scripts/fx.json');
}

export function loadStoryBattles(): Promise<Record<string, StoryBattle>> {
  return fetchJson<Record<string, StoryBattle>>('story_scripts/battles.json');
}

export type BondSceneKind = 'desire' | 'affection';
export type BondScene = { key?: string; kind: BondSceneKind; name?: GameLocalized; thumb?: string };
export type BondChat = {
  id: number;
  level: number;
  name?: GameLocalized;
  rewards?: EventReward[];
  scene?: BondScene;
  lines?: number;
  story?: number;
  play?: ({ script: string } | { scene: BondSceneKind })[];
};
export type BondIndex = { refs: Record<string, EventRef>; characters: Record<string, BondChat[]> };
export type BondMessage =
  | { k: 'msg'; t: string; n?: string; c?: string; u?: 1; p?: 1 }
  | { k: 'reply'; o: string[] }
  | { k: 'system'; t: string }
  | { k: 'story' };
export type BondStoryPart = { k: 'text'; lines: StoryLine[] } | { k: 'scene'; kind: BondSceneKind };
export type BondText = { chats: Record<string, { chat?: BondMessage[]; story?: BondStoryPart[] }> };

export function loadBondIndex(): Promise<BondIndex> {
  return fetchJson<BondIndex>('bond/index.json');
}

export function loadBondText(lang: GameLang, code: string): Promise<BondText> {
  return fetchJson<BondText>(`bond/${lang}/${code}.json`);
}

export const KIND_LABEL: Record<SkinKind, Localized> = {
  standing: { en: 'Standing', ko: '스탠딩', ja: '立ち絵', zh: '立绘' },
  affection: { en: 'Affection', ko: '어펙션', ja: 'アフェクション', zh: '好感' },
  desire: { en: 'Desire', ko: '데자이어', ja: 'デザイア', zh: '欲望' },
  pleasure: { en: 'Pleasure', ko: '플레저', ja: 'プレジャー', zh: '愉悦' },
  drama: { en: 'Drama', ko: '드라마', ja: 'ドラマ', zh: '剧情' },
};

export const KIND_BADGE: Record<SkinKind, string> = {
  standing: 'ST',
  affection: 'AF',
  desire: 'DS',
  pleasure: 'PL',
  drama: 'DM',
};

export const KIND_COLOR: Record<SkinKind, string> = {
  standing: 'gray',
  affection: 'purple',
  desire: 'pink',
  pleasure: 'orange',
  drama: 'cyan',
};

export type GachaKind = 'pickup' | 'premium' | 'selector' | 'startdash';

export type GachaBanner = {
  id: number;
  kind: GachaKind;
  name?: GameLocalized;
  pickups?: string[];
  open?: RewardWindow;
  price: number;
  goods: number;
  base: string;
  every?: number;
  special?: string;
  pity?: number;
  pityGroup?: string;
  limit?: number;
  mileage?: number;
  info?: GameLocalized;
};

export type GachaBannerIndex = {
  banners: GachaBanner[];
  /** Group id -> its grade split; `pool` keys `pools`. */
  groups: Record<string, { grade: number; weight: number; pool: string }[]>;
  /** Pool id -> [character code, weight]. */
  pools: Record<string, [string, number][]>;
};

export function loadGachaBanners(): Promise<GachaBannerIndex> {
  return fetchJson<GachaBannerIndex>('gacha_banners.json');
}
