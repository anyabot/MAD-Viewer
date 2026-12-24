import { describe, expect, it, vi } from 'vitest';
import type { StoryCommand, StoryScript, StoryScriptIndex } from '@/lib/data';
import { pathValue, StoryRuntime, type StoryUi } from '@/components/storyPlayer/runtime';
import type { StoryStage } from '@/components/storyPlayer/stage';

vi.mock('@/lib/sceneAudio', () => ({
  filterBgm: () => {}, pauseBgm: () => {}, playBgm: async () => {}, playSfx: async () => {}, stopBgm: () => {}, stopSfx: () => {},
}));

type Line = [indent: number, name: string, fields?: Record<string, string>, label?: string];

// Virtual time: the earliest running tween ends once every ready task has run.
function clock() {
  const waiting: { at: number; done: () => void }[] = [];
  let now = 0;
  return {
    stage: {
      get time() { return now; },
      tween: (seconds: number, _ease: string | undefined, apply: (t: number) => void) => new Promise<void>((resolve) => {
        waiting.push({ at: now + seconds, done: () => { apply(1); resolve(); } });
      }),
    } as unknown as StoryStage,
    now: () => now,
    async drain(task: Promise<void>) {
      let over = false;
      void task.then(() => { over = true; });
      while (!over) {
        await new Promise((resolve) => { setTimeout(resolve, 0); });
        if (over || !waiting.length) { if (!over) throw new Error('stuck'); break; }
        waiting.sort((a, b) => a.at - b.at);
        const next = waiting.shift()!;
        now = next.at;
        next.done();
      }
    },
  };
}

async function play(lines: Line[], pick = 0): Promise<{ log: string[]; unsupported: string[] }> {
  const time = clock();
  const log: string[] = [];
  const commands = lines.map(([indent, name, fields, label]) => ({
    class: name, indent, label, fields: { WaitForInput: 'false', ...fields }, text: fields?.Text,
  })) as unknown as StoryCommand[];
  const ui: StoryUi = {
    print: async ({ text }) => { log.push(`${text}@${Number(time.now().toFixed(3))}`); },
    hidePrinter: () => {}, waitInput: async () => {}, choose: async () => pick, place: () => {}, report: () => {},
    sound: () => false, shakePrinter: () => {},
  };
  const runtime = new StoryRuntime({ commands } as unknown as StoryScript, time.stage, { names: {} } as unknown as StoryScriptIndex, 'en', ui, null);
  await time.drain(runtime.run());
  return { log, unsupported: [...runtime.unsupported.keys()] };
}

const say = (indent: number, text: string): Line => [indent, 'PrintText', { Text: text }];
const wait = (indent: number, seconds: string): Line => [indent, 'Wait', { WaitMode: seconds }];

describe('story blocks', () => {
  it('Await starts its children together and goes on after the longest', async () => {
    const { log } = await play([
      [0, 'Await'],
      [1, 'Group'], wait(2, '1'), say(2, 'a'),
      [1, 'Group'], wait(2, '0.5'), say(2, 'b'),
      say(1, 'c'),
      say(0, 'd'),
    ]);
    expect(log).toEqual(['c@0', 'b@0.5', 'a@1', 'd@1']);
  });

  it('Delay plays its body later without holding the script', async () => {
    const { log } = await play([[0, 'Delay', { Seconds: '0.5' }], say(1, 'late'), say(0, 'now'), wait(0, '1'), say(0, 'end')]);
    expect(log).toEqual(['now@0', 'late@0.5', 'end@1']);
  });

  it('the end of the script drops a body still delayed', async () => {
    const { log } = await play([[0, 'Delay', { Seconds: '5' }], say(1, 'late'), say(0, 'now')]);
    expect(log).toEqual(['now@0']);
  });

  it('a label and a group play the lines indented under them', async () => {
    const { log } = await play([[0, 'Label', {}, 'x'], say(1, 'a'), [0, 'Group'], say(1, 'b'), say(0, 'c')]);
    expect(log).toEqual(['a@0', 'b@0', 'c@0']);
  });

  it('lines indented under a label play only when jumped to', async () => {
    const script: Line[] = [
      [0, 'AddChoice'], [1, 'Goto', { Path: '.x' }],
      [0, 'Label', {}, 'x'], say(1, 'x'), [1, 'End'],
      [0, 'AddChoice'], say(1, 'y'), [1, 'End'],
      [0, 'Stop'],
    ];
    expect((await play(script, 0)).log).toEqual(['x@0']);
    expect((await play(script, 1)).log).toEqual(['y@0']);
  });

  it('a condition that fails skips the whole block', async () => {
    const { log } = await play([[0, 'Await', { ConditionalExpression: 'x=1' }], say(1, 'a'), say(0, 'b')]);
    expect(log).toEqual(['b@0']);
  });

  it('Gosub comes back to the line after it', async () => {
    const { log, unsupported } = await play([
      say(0, 'a'), [0, 'Gosub', { Path: '.sub' }], say(0, 'c'), [0, 'End'],
      [0, 'Label', {}, 'sub'], say(0, 'b'), [0, 'Return'],
    ]);
    expect(log).toEqual(['a@0', 'b@0', 'c@0']);
    expect(unsupported).toEqual([]);
  });

  it('Gosub inside a block leaves it', async () => {
    const { log } = await play([
      [0, 'Await'], [1, 'Group'], [2, 'Gosub', { Path: '.sub' }], say(0, 'skipped'), [0, 'End'],
      [0, 'Label', {}, 'sub'], say(0, 'b'),
    ]);
    expect(log).toEqual(['b@0']);
  });
});

describe('pathValue', () => {
  it('passes through every point', () => {
    expect([0, 1, 2, 3].map((p) => pathValue([0, 5, 3, 10], p))).toEqual([0, 5, 3, 10]);
  });
  it('is straight on a single segment and never overshoots', () => {
    expect(pathValue([0, 10], 0.25)).toBeCloseTo(2.5);
    for (let p = 0; p <= 2; p += 0.05) {
      const v = pathValue([0, 10, 0], p);
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThanOrEqual(10);
    }
  });
});
