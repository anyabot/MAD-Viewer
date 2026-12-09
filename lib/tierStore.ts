import { create } from 'zustand';
import { createPersisted } from '@altterisk/game-hub/persist';
import { packJson, unpackJson } from '@altterisk/game-hub/codec';
import type { SyncEntry } from '@altterisk/game-hub/sync';
import { defaultTierRows, newTierRowId, sanitizeTierRows, type TierRow } from '@altterisk/game-hub';

export const TIER_LIST_NAME_MAX = 60;

export type TierListDoc = { id: string; name: string; rows: TierRow[] };

type TierState = { lists: TierListDoc[]; active: string | null; names: boolean; npcs: boolean };

type TierStore = TierState & {
  ready: boolean;
  setLists: (lists: TierListDoc[], active?: string | null) => void;
  setActive: (id: string) => void;
  setNames: (names: boolean) => void;
  setNpcs: (npcs: boolean) => void;
  updateList: (id: string, patch: Partial<Omit<TierListDoc, 'id'>>) => void;
};

const EMPTY: TierState = { lists: [], active: null, names: true, npcs: false };

export function newTierList(name = ''): TierListDoc {
  return { id: newTierRowId(), name, rows: defaultTierRows() };
}

function tierList(raw: unknown): TierListDoc | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Partial<Record<keyof TierListDoc, unknown>>;
  return {
    id: typeof r.id === 'string' && r.id ? r.id : newTierRowId(),
    name: typeof r.name === 'string' ? r.name.slice(0, TIER_LIST_NAME_MAX) : '',
    rows: sanitizeTierRows(r.rows),
  };
}

function sanitize(raw: unknown): TierState {
  const doc = (raw && typeof raw === 'object' ? raw : {}) as Partial<Record<keyof TierState, unknown>>;
  const ids = new Set<string>();
  const lists = (Array.isArray(doc.lists) ? doc.lists : []).map(tierList).filter((l): l is TierListDoc => {
    if (!l || ids.has(l.id)) return false;
    ids.add(l.id);
    return true;
  });
  const active = typeof doc.active === 'string' && ids.has(doc.active) ? doc.active : lists[0]?.id ?? null;
  return { lists, active, names: doc.names !== false, npcs: doc.npcs === true };
}

const stored = createPersisted<TierState>({ key: 'mad.tiers', version: 1, empty: () => EMPTY, sanitize });

export const useTiers = create<TierStore>((set) => ({
  ...EMPTY,
  ready: false,
  setLists: (lists, active) => set((s) => {
    const next = sanitize({ lists, active: active === undefined ? s.active : active, names: s.names, npcs: s.npcs });
    stored.save(next);
    return next;
  }),
  setActive: (id) => set((s) => {
    stored.save({ lists: s.lists, active: id, names: s.names, npcs: s.npcs });
    return { active: id };
  }),
  setNames: (names) => set((s) => {
    stored.save({ lists: s.lists, active: s.active, names, npcs: s.npcs });
    return { names };
  }),
  setNpcs: (npcs) => set((s) => {
    stored.save({ lists: s.lists, active: s.active, names: s.names, npcs });
    return { npcs };
  }),
  updateList: (id, patch) => set((s) => {
    const lists = s.lists.map((l) => (l.id === id ? { ...l, ...patch } : l));
    stored.save({ lists, active: s.active, names: s.names, npcs: s.npcs });
    return { lists };
  }),
}));

export function restoreTiers(): void {
  useTiers.setState({ ...stored.load(), ready: true });
}

export function importTiers(doc: unknown): void {
  const next = sanitize(doc);
  stored.save(next);
  useTiers.setState({ ...next, ready: true });
}

export const tierSync: SyncEntry = {
  key: stored.key, read: stored.load, write: importTiers, subscribe: (l) => useTiers.subscribe(l),
  isEmpty: (d) => JSON.stringify(d) === JSON.stringify(EMPTY),
};

const CODE_PREFIX = 'MADT1.';

type CodeBody = { n: string; r: [string, string, string[]][] };

export async function tierShareCode(list: TierListDoc): Promise<string> {
  const body: CodeBody = { n: list.name, r: list.rows.map((r) => [r.label, r.color, r.items]) };
  return CODE_PREFIX + await packJson(body);
}

export async function readTierCode(text: string, known: (code: string) => boolean): Promise<TierListDoc | null> {
  const trimmed = text.trim();
  if (!trimmed.startsWith(CODE_PREFIX)) return null;
  try {
    const body = await unpackJson<CodeBody>(trimmed.slice(CODE_PREFIX.length));
    if (!Array.isArray(body?.r)) return null;
    const rows = sanitizeTierRows(body.r.map((r) => (Array.isArray(r) ? { label: r[0], color: r[1], items: r[2] } : null)), known);
    if (!rows.length) return null;
    return { id: newTierRowId(), name: typeof body.n === 'string' ? body.n.slice(0, TIER_LIST_NAME_MAX) : '', rows };
  } catch {
    return null;
  }
}
