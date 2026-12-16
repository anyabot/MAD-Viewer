import { describe, it, expect } from 'vitest';
import { hasStoreArt } from '@/components/storyPlayer/storeArt';
import { carryTracks } from '@/components/storyPlayer/carryTracks';
import type { StoreKey } from '@/components/skinViewer/types';

const index = { actors: { Ann: 'st_a', Bea: 'st_b' } };
const stores = new Map<string, StoreKey[]>([['st_a', ['google', 'onestore']], ['st_b', ['onestore']], ['pl_a', ['google', 'onestore']]]);
const script = (value: string) => ({ path: 'x', commands: [{ class: 'C', fields: { Id: value } }] }) as any;

describe('hasStoreArt', () => {
  it('finds an actor whose art differs, with or without an appearance', () => {
    expect(hasStoreArt(script('ann'), index, undefined, stores)).toBe(true);
    expect(hasStoreArt(script('Ann.smile'), index, undefined, stores)).toBe(true);
  });
  it('finds a cutscene whose art differs', () => {
    expect(hasStoreArt(script('pl01.idle'), index, { 'Pleasures/pl01': 'pl_a' }, stores)).toBe(true);
  });
  it('ignores shared art and partial names', () => {
    expect(hasStoreArt(script('Bea.smile'), index, undefined, stores)).toBe(false);
    expect(hasStoreArt(script('Annie'), index, undefined, stores)).toBe(false);
  });
});

describe('carryTracks', () => {
  const rig = (names: string[], tracks: any[] = []) => ({
    skeleton: { data: { findAnimation: (n: string) => (names.includes(n) ? { name: n } : null) }, setToSetupPose() {} },
    state: {
      tracks, timeScale: 1, clearTracks() { this.tracks = []; },
      setAnimation(i: number, name: string, loop: boolean) { return (this.tracks[i] = { animation: { name }, loop }); },
    },
  });
  it('keeps the clip, its time and its listener', () => {
    const listener = { complete() {} };
    const from = rig(['idle'], [null, { animation: { name: 'idle' }, loop: true, trackTime: 2, timeScale: 1, listener }]);
    from.state.timeScale = 0;
    const to = rig(['idle']);
    carryTracks(from, to);
    expect(to.state.tracks[1]).toMatchObject({ animation: { name: 'idle' }, loop: true, trackTime: 2, listener });
    expect(to.state.timeScale).toBe(0);
  });
  it('releases whoever waits on a clip the new rig lacks', () => {
    let done = 0;
    const from = rig(['act'], [{ animation: { name: 'act' }, loop: false, listener: { complete: () => { done += 1; } } }]);
    carryTracks(from, rig([]));
    expect(done).toBe(1);
  });
});
