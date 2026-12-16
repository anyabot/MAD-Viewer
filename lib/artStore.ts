import { createPersisted } from '@altterisk/game-hub/persist';
import { useEffect } from 'react';
import { create } from 'zustand';
import type { StoreKey } from '@/components/skinViewer/types';

const stored = createPersisted<StoreKey>({
  key: 'mad.art', version: 1, empty: () => 'onestore',
  sanitize: (raw) => (raw === 'google' ? 'google' : 'onestore'),
});

// `link` is the store a shared link asks for; it outranks the saved choice until the visitor picks one.
type ArtStore = { store: StoreKey; link: StoreKey | null; setStore: (store: StoreKey) => void };

export const useArtStore = create<ArtStore>((set) => ({
  store: 'onestore',
  link: null,
  setStore: (store) => {
    stored.save(store);
    set({ store, link: null });
  },
}));

export function restoreArtStore(): void {
  useArtStore.setState({ store: stored.load() });
}

export function resolveStore(stores: StoreKey[], saved: StoreKey, link: StoreKey | null): StoreKey {
  if (link && stores.includes(link)) return link;
  return stores.includes(saved) ? saved : stores[0] ?? 'onestore';
}

export function useSkinStore(stores: StoreKey[] | undefined, shared: StoreKey | null): StoreKey {
  const { store, link } = useArtStore();
  useEffect(() => {
    useArtStore.setState({ link: shared });
    return () => useArtStore.setState({ link: null });
  }, [shared]);
  return resolveStore(stores ?? [], store, link);
}
