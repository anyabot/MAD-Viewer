import { it, expect } from 'vitest';
import { farmPlan } from '@/lib/farm';

const growth = {
  materials: { 'item:1': { kind: 'gear', name: 'Part' }, 'item:2': { kind: 'gear', name: 'Other part' } },
  unit: { pool: 'goods:8', expItems: {} }, equipment: { pool: 'goods:9', expItems: {} },
} as any;
const drop = (id: number) => ({ type: 'item', id, amount: [1], drop: 'each', ref: `item:${id}` });
const stage = (id: number, repeat: object[]) =>
  ({ id, mode: 'story', group: 'story:1', order: id, entry: { ref: 'goods:1', amount: 10 }, rewards: { repeat }, waves: [] }) as any;

it('between stages of equal cost the one with more useful drops wins', () => {
  const stages = [stage(1, [drop(1)]), stage(2, [drop(1), drop(2)])];
  const plan = farmPlan(growth, stages, { materials: { 'item:1': 2 }, unitExp: 0, equipExp: 0 }, {}, { 1: 3, 2: 3 }, false);
  expect(plan.needs[0].best!.stage.id).toBe(2);
  expect(plan.routes[0].stage.id).toBe(2);
});
