import { describe, it, expect } from 'vitest';
import { resolveStore } from '@/lib/artStore';

describe('resolveStore', () => {
  it('uses the saved choice where the art differs', () => {
    expect(resolveStore(['google', 'onestore'], 'onestore', null)).toBe('onestore');
    expect(resolveStore(['google', 'onestore'], 'google', null)).toBe('google');
  });
  it('lets a shared link outrank the saved choice', () => {
    expect(resolveStore(['google', 'onestore'], 'onestore', 'google')).toBe('google');
  });
  it('falls back to the only store a skin has', () => {
    expect(resolveStore(['onestore'], 'google', 'google')).toBe('onestore');
    expect(resolveStore([], 'google', null)).toBe('onestore');
  });
});
