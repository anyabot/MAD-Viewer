import type { SectionTileArt } from '@altterisk/game-hub';
import { storyBackgroundUrl } from '@/lib/data';
import { iconUrl } from '@/lib/icons';

const PUBLIC_BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? '';

// Owner-checked, safe for work. Nothing outside these lists may reach the home page.
export const HOME_SCENES = ['AF_CH0019'] as const;
export const HOME_SCENE_THUMBS = ['AF_CH0019', 'AF_CH0015', 'AF_CH0028', 'AF_CH0009', 'DS_CH0011', 'DS_CH0032', 'DM_MA0002'] as const;
export const HOME_CUTINS = [
  'CUT_NP0104', 'CUT_NP0502', 'ST_NP0402', 'Cut_CH0007', 'Cut_CH0016', 'Cut_CH0021', 'Cut_CH0022', 'Cut_CH0023',
  'Cut_CH0024', 'Cut_CH0039', 'Cut_CH0042', 'Cut_CH0043', 'Cut_CH0046', 'Cut_CH0050', 'Cut_CH0052', 'Cut_CH0053',
] as const;

type Scene = (typeof HOME_SCENES)[number];
type SceneThumb = (typeof HOME_SCENE_THUMBS)[number];
type Cutin = (typeof HOME_CUTINS)[number];

export const homeSceneUrl = (name: Scene) => `${PUBLIC_BASE}/art/home/${name}.webp`;
const thumb = (name: SceneThumb) => iconUrl('skin', `Thumbnail_${name}`);
const cutin = (name: Cutin) => iconUrl('cutin', name);

export const HOME_HERO = homeSceneUrl('AF_CH0019');

export const HOME_TILE_ART: Record<string, SectionTileArt> = {
  '/viewer': { src: [thumb('DM_MA0002'), cutin('Cut_CH0022')] },
  '/characters': { src: [iconUrl('char', 'Icon_CH0069'), cutin('Cut_CH0024')], pos: 'center 20%' },
  '/story': { src: [storyBackgroundUrl('BG_Spiritual_House'), storyBackgroundUrl('BG_Celestial')] },
  '/jukebox': { src: [storyBackgroundUrl('BG_Outdoor_Stage_Sunset_Gorgeous'), storyBackgroundUrl('BG_Outdoor_Stage_Gorgeous')] },
  '/stages': { src: [iconUrl('banner', 'Thumbnail_PastStory_Event_Ev1011'), iconUrl('zone', 'BgImg_EV1011_Zone_001')] },
  '/items': { src: [thumb('DS_CH0032'), cutin('Cut_CH0046')], pos: 'center 25%' },
  '/farm': { src: [thumb('AF_CH0028'), cutin('Cut_CH0023')] },
  '/effects': { src: [thumb('AF_CH0015'), cutin('Cut_CH0042')], pos: 'center 25%' },
  '/changelog': { src: [thumb('DS_CH0011'), storyBackgroundUrl('Bg_River_Ferry_Night')] },
};
