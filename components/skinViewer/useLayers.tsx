import { Button } from '@altterisk/game-hub/ui';
import type { LayerItem } from '@altterisk/game-hub/viewer';
import { useMemo, useRef, useState } from 'react';

import { useT } from '@/lib/i18n';
import { LayerPanel } from './chrome';
import { attachLayerHover, hideSlots, layerAt, restoreSlots, spineLayers } from './layers';

// `label` tells rigs sharing a stage apart; `holder` carries their visibility and stacking.
export type LayerRig = { spine: any; module: any; label?: string; holder?: any };

const NONE: ReadonlySet<string> = new Set();

function createLayerStore(redraw: () => void) {
  // Keyed by rig, so each keeps its own choices while another is on stage.
  const hidden = new WeakMap<any, Set<string>>();
  let rigs: LayerRig[] = [];
  const hiddenOf = (spine: any) => hidden.get(spine) ?? NONE;
  return {
    hiddenOf,
    rigs: () => rigs,
    bind(spine: any) {
      spine.beforeUpdateWorldTransforms = () => hideSlots(spine, hiddenOf(spine));
    },
    show(next: LayerRig[]) { rigs = next; redraw(); },
    add(rig: LayerRig, replaced?: any) {
      const at = replaced ? rigs.findIndex((r) => r.spine === replaced) : -1;
      if (at < 0) rigs = [...rigs, rig];
      else {
        hidden.set(rig.spine, new Set(hiddenOf(replaced)));
        rigs = rigs.map((r, i) => (i === at ? rig : r));
      }
      redraw();
    },
    set(spine: any, slots: string[], hide: boolean) {
      const next = new Set(hiddenOf(spine));
      for (const slot of slots) {
        if (hide) next.add(slot);
        else next.delete(slot);
      }
      hidden.set(spine, next);
      if (!hide) restoreSlots(spine, slots);
      // A manually driven rig is not updated while paused.
      if (!spine.autoUpdate) spine.update(0);
      redraw();
    },
    pick(point: { x: number; y: number }) {
      const drawn = rigs.filter((rig) => !rig.holder || rig.holder.visible)
        .sort((a, b) => (b.holder?.zIndex ?? 0) - (a.holder?.zIndex ?? 0));
      for (const { spine, module } of drawn) {
        const local = spine.toLocal(point);
        const hit = layerAt(spine, module, hiddenOf(spine), local.x, local.y);
        if (hit) return hit;
      }
      return null;
    },
  };
}

export function useLayers() {
  const [, setVersion] = useState(0);
  const [store] = useState(() => createLayerStore(() => setVersion((n) => n + 1)));
  const [open, setOpen] = useState(false);
  const openRef = useRef(open);
  openRef.current = open;
  const tooltipRef = useRef<HTMLDivElement>(null);
  const rigs = store.rigs();

  const { items, owners } = useMemo(() => {
    const list: LayerItem[] = [];
    const byName = new Map<string, { spine: any; slot: string }>();
    for (const { spine, module, label } of rigs) {
      for (const item of spineLayers(spine, module)) {
        const name = label ? `${label}/${item.slot}` : item.slot;
        byName.set(name, { spine, slot: item.slot });
        list.push(label ? { ...item, slot: name, group: label } : item);
      }
    }
    return { items: list, owners: byName };
  }, [rigs]);

  const hidden = new Set<string>();
  for (const [name, { spine, slot }] of owners) if (store.hiddenOf(spine).has(slot)) hidden.add(name);

  const set = (names: string[], hide: boolean) => {
    const bySpine = new Map<any, string[]>();
    for (const name of names) {
      const owner = owners.get(name);
      if (!owner) continue;
      const slots = bySpine.get(owner.spine);
      if (slots) slots.push(owner.slot);
      else bySpine.set(owner.spine, [owner.slot]);
    }
    for (const [spine, slots] of bySpine) store.set(spine, slots, hide);
  };

  return {
    store, items, hidden, set, tooltipRef,
    open: open && items.length > 0,
    toggle: () => setOpen((v) => !v),
    close: () => setOpen(false),
    attachHover: (app: any, target: HTMLElement) => attachLayerHover({
      app, target, tooltip: () => tooltipRef.current, enabled: () => openRef.current, pick: store.pick,
    }),
  };
}

type Layers = ReturnType<typeof useLayers>;

export function LayersButton({ layers, size = 'sm' }: { layers: Layers; size?: string }) {
  const t = useT();
  return (
    <Button size={size} variant={layers.open ? 'solid' : 'outline'} aria-pressed={layers.open}
      isDisabled={!layers.items.length} onClick={layers.toggle}>
      {t('rowLayers')}
    </Button>
  );
}

export function LayersPanel({ layers }: { layers: Layers }) {
  return (
    <LayerPanel items={layers.items} hidden={layers.hidden} onSet={layers.set}
      onReset={() => layers.set([...layers.hidden], false)} onClose={layers.close} />
  );
}
