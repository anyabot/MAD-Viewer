import { describe, it, expect } from 'vitest';
import { DesireCamera, flightOffset } from '@/components/skinViewer/desireCamera';
import { createSceneClock } from '@/components/skinViewer/sceneClock';
import { applyExpression, createScenePlayer, SceneController, type Command } from '@/components/skinViewer/sceneRuntime';

const cmd = (cls: string, indent: number, fields: Record<string, string> = {}, extra: Partial<Command> = {}): Command =>
  ({ class: cls, line: null, inline: null, indent, fields, ...extra });
const set = (indent: number, Expression: string) => cmd('SetCustomVariable', indent, { Expression });
const wait = (indent: number, seconds: number) => cmd('DesireWaitCommand', indent, { WaitMode: String(seconds) });

function open(program: Command[]) {
  const clock = createSceneClock(() => 1);
  const scales: number[] = [];
  const actions: string[] = [];
  const state = { tracks: [], getCurrent: () => null, setAnimation: () => null };
  const host = {
    clock, rig: { state, skeleton: {}, has: () => false, mix: () => 0, refresh() {}, sfx() {}, show() {}, timeScale: (s: number) => scales.push(s) },
    say() {}, voice() {}, voiceBusy: () => false, subtitle() {}, background() {}, fade() {}, camera() {}, bgm() {}, stopBgm() {}, ending() {}, onState() {},
    uiAction: (ui: string, action: string, params: Record<string, string>) => { actions.push(`${ui}.${action} ${JSON.stringify(params)}`); },
  };
  const player = createScenePlayer(program, host as any);
  const run = async (seconds: number) => {
    for (let i = 0; i < seconds * 60; i++) {
      clock.tick(1000 / 60);
      for (let k = 0; k < 4; k++) await new Promise((r) => setImmediate(r));
    }
  };
  return { player, run, scales, actions, get vars() { return player.scene.vars; } };
}

describe('script assignments', () => {
  it.each<[string, Record<string, number>, Record<string, number>]>([
    ['x=2', {}, { x: 2 }],
    ['x+=15', { x: 30 }, { x: 45 }],
    ['x-=1', { x: 3 }, { x: 2 }],
    ['x*=3', { x: 2 }, { x: 6 }],
    ['x/=2', { x: 6 }, { x: 3 }],
    ['x++', { x: 1 }, { x: 2 }],
    ['x--', { x: 1 }, { x: 0 }],
    ['x=1;y=x+1', {}, { x: 1, y: 2 }],
  ])('%s', (expr, before, after) => {
    expect(applyExpression(expr, before)).toEqual(after);
  });
});

describe('script flow', () => {
  it('takes the first Else that holds', async () => {
    const program = [
      cmd('BeginIf', 0, { Expression: 'x<1' }), set(1, 'got=1'),
      cmd('Else', 0, { ConditionalExpression: 'x<3' }), set(1, 'got=2'),
      cmd('Else', 0), set(1, 'got=3'),
      set(0, 'end=1'), cmd('Stop', 0),
    ];
    for (const [x, got] of [[0, 1], [2, 2], [5, 3]]) {
      const s = open([set(0, `x=${x}`), ...program]);
      s.player.start(false);
      await s.run(0.2);
      expect(s.vars).toMatchObject({ got, end: 1 });
    }
  });

  it('While repeats its body until the condition fails', async () => {
    const s = open([set(0, 'n=0'), cmd('While', 0, { Expression: 'n<3' }), set(1, 'n+=1'), set(0, 'end=1'), cmd('Stop', 0)]);
    s.player.start(false);
    await s.run(0.5);
    expect(s.vars).toMatchObject({ n: 3, end: 1 });
  });

  it('eases the clip speed over its duration', async () => {
    const s = open([cmd('DesireCommand', 0, { TimeScale: '0', Duration: '1', EasingTypeName: 'EaseOutQuad' }), cmd('Stop', 0)]);
    s.player.start(false);
    await s.run(0.5);
    expect(s.scales.at(-1)).toBeGreaterThan(0.2);
    expect(s.scales.at(-1)).toBeLessThan(0.3);
    await s.run(1);
    expect(s.scales.at(-1)).toBe(0);
  });

  it('hands a UI action its arguments', async () => {
    const s = open([cmd('UIActionCommand', 0, { Target: 'Panel.Set' }, { params: { level: '2' } }), cmd('Stop', 0)]);
    s.player.start(false);
    await s.run(0.1);
    expect(s.actions).toEqual(['Panel.Set {"level":"2"}']);
  });
});

describe('UI events', () => {
  const program = (once = 'true') => [
    cmd('Group', 0),
    cmd('UIEventCommand', 1, { Target: 'Panel.Press', Once: once }), set(2, 'hits+=1'),
    wait(1, 1),
    cmd('UIClearEventCommand', 1, { Target: 'Panel.Press' }),
    set(0, 'end=1'), cmd('Stop', 0),
  ];

  it('runs the body, then goes on after the wait it interrupted', async () => {
    const s = open([set(0, 'hits=0'), ...program()]);
    s.player.start(false);
    await s.run(0.2);
    s.player.raiseUI('Panel.Press');
    await s.run(0.2);
    expect(s.vars).toMatchObject({ hits: 1, end: 1 });
  });

  it('is skipped when nobody presses, and is gone once cleared', async () => {
    const s = open([set(0, 'hits=0'), ...program()]);
    s.player.start(false);
    await s.run(1.5);
    s.player.raiseUI('Panel.Press');
    await s.run(0.2);
    expect(s.vars).toMatchObject({ hits: 0, end: 1 });
  });

  it('a press after playback stopped runs the body and stops again', async () => {
    const s = open([set(0, 'hits=0'), cmd('UIEventCommand', 0, { Target: 'Panel.Press' }), set(1, 'hits+=1'), cmd('Stop', 0), set(0, 'past=1')]);
    s.player.start(false);
    await s.run(0.2);
    for (let i = 1; i <= 2; i++) {
      s.player.raiseUI('Panel.Press');
      await s.run(0.2);
      expect(s.vars.hits).toBe(i);
    }
    expect(s.vars.past).toBeUndefined();
    expect(s.player.park().kind).toBe('end');
  });
});

describe('photo camera', () => {
  const rig = () => {
    const clock = createSceneClock(() => 1);
    let shots = 0;
    const camera = new DesireCamera(clock, () => { shots += 1; });
    camera.setVisible(true, 0);
    const run = async (seconds: number) => {
      for (let i = 0; i < seconds * 60; i++) { clock.tick(1000 / 60); await Promise.resolve(); await Promise.resolve(); }
    };
    return { camera, run, shots: () => shots };
  };

  it('shoots only once the camera is fully up and no shot is running', async () => {
    const { camera, run, shots } = rig();
    expect(camera.pressShot()).toBe(false);
    void camera.enter();
    await run(0.3);
    expect(camera.pressShot()).toBe(false);
    await run(0.3);
    expect(camera.pressShot()).toBe(true);
    void camera.shoot('a');
    expect(camera.pressShot()).toBe(false);
    await run(1.5);
    expect(camera.photos).toEqual(['a']);
    expect(camera.pressShot()).toBe(true);
    expect(shots()).toBe(2);
  });

  it('clamps the battery and clears the album mid-shot', async () => {
    const { camera, run } = rig();
    await camera.invoke('SetBattery', { level: '9' });
    expect(camera.battery).toBe(3);
    void camera.shoot('a');
    await run(0.2);
    camera.clearAlbum();
    await run(2);
    expect(camera.photos).toEqual([]);
  });

  it('flies from the middle to the target', () => {
    expect(flightOffset(0, [10, 20], 100)).toEqual([0, 0]);
    expect(flightOffset(1, [10, 20], 100)).toEqual([10, 20]);
  });
});

describe('scene rig', () => {
  it('redraws the rig after a pose reset', () => {
    const calls: string[] = [];
    const rig = { state: { tracks: [] }, skeleton: { setToSetupPose: () => calls.push('reset') }, refresh: () => calls.push('refresh') };
    new SceneController(rig as any, createSceneClock(() => 1)).clearTrack(null, 0);
    expect(calls).toEqual(['reset', 'refresh']);
  });
});
