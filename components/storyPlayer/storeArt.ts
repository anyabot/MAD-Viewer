import type { StoryScript, StoryScriptIndex } from '@/lib/data';
import type { StoreKey } from '@/components/skinViewer/types';

// Whether a script names an actor or cutscene whose art differs by store.
export function hasStoreArt(
  script: StoryScript, index: Pick<StoryScriptIndex, 'actors'>, cutscenes: Record<string, string> | undefined,
  skinStores: Map<string, StoreKey[]>,
): boolean {
  const diverged = new Set<string>();
  const add = (id: string, rig: string) => { if ((skinStores.get(rig)?.length ?? 0) > 1) diverged.add(id.toLowerCase()); };
  for (const [id, rig] of Object.entries(index.actors)) add(id, rig);
  for (const [key, rig] of Object.entries(cutscenes ?? {})) add(key.split('/').pop()!, rig);
  return script.commands.some((c) => Object.values(c.fields ?? {}).some((value) => typeof value === 'string'
    && value.split(/[.,\s]+/).some((token) => diverged.has(token.toLowerCase()))));
}
