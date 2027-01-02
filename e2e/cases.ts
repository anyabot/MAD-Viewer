import { SAMPLE } from './fixtures';

export type PageCase = { path: string; title: string | RegExp; text: string };

const full = (title: string) => `${title} — Make Drama | MAD Viewer`;

export const CASES: PageCase[] = [
  { path: '/', title: /MAD Viewer/, text: 'Now running' },
  { path: '/viewer/', title: full('Viewer'), text: 'Store diff' },
  { path: '/characters/', title: full('Characters'), text: 'Stat comparison' },
  { path: `/character/${SAMPLE.character.code}/`, title: full(SAMPLE.character.name), text: SAMPLE.character.name },
  { path: '/effects/', title: full('Effects'), text: 'Set critical chance' },
  { path: '/stages/', title: full('Events & Stages'), text: SAMPLE.mode },
  { path: `/stage/?id=${SAMPLE.stage.id}`, title: full('Events & Stages'), text: SAMPLE.stage.title },
  { path: '/items/', title: full('Items'), text: 'Held or needed' },
  { path: '/farm/', title: full('Planner'), text: 'Inventory' },
  { path: '/party/', title: full('Party'), text: 'New team' },
  { path: '/story/', title: full('Story'), text: SAMPLE.chapter },
  { path: '/artists/', title: full('Artists'), text: SAMPLE.artist },
  { path: '/changelog/', title: full('What’s new'), text: 'What’s new' },
  { path: '/formula/', title: full('Battle formulas'), text: 'Raw value (I)' },
  { path: '/field/', title: full('Battle field'), text: 'Formation planner' },
  { path: '/dps/', title: full('DPS comparison'), text: 'Ranking' },
  { path: '/battle/', title: full('Battle simulator'), text: 'PvE only' },
  { path: '/timeline/', title: full('Skill timeline'), text: 'In order' },
  { path: '/positions/', title: full('Team positions'), text: 'Furthest unit' },
  { path: '/tiers/', title: full('Tier maker'), text: 'Unranked' },
  { path: '/jukebox/', title: full('Jukebox'), text: 'Menus' },
  { path: '/chibis/', title: full('Chibis'), text: 'Chibis' },
  { path: '/rewards/', title: full('Rewards'), text: SAMPLE.mission },
  { path: '/shop/', title: full('Shop'), text: 'Memory' },
  { path: '/gacha/', title: full('Summon Simulator'), text: 'Summon Simulator' },
  { path: '/archive/', title: full('Infinity Archive'), text: 'Infinity Archive' },
  { path: `/event/${SAMPLE.event.id}/`, title: full(SAMPLE.event.name), text: SAMPLE.event.name },
];
