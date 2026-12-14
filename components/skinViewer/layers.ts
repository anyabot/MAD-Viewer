import type { LayerItem } from '@altterisk/game-hub/viewer';
import { layerGroup } from './types';

type SpineModule = { RegionAttachment: any; MeshAttachment: any };
export type LayerHit = { slot: string; attachment: string };

export function spineLayers(spine: any, { RegionAttachment, MeshAttachment }: SpineModule): LayerItem[] {
  const skin = spine.skeleton.skin ?? spine.skeleton.data.defaultSkin;
  const attachmentsBySlot = new Map<number, string[]>();
  for (const entry of skin?.getAttachments() ?? []) {
    if (!(entry.attachment instanceof RegionAttachment)
      && !(entry.attachment instanceof MeshAttachment)) continue;
    const list = attachmentsBySlot.get(entry.slotIndex);
    if (list) list.push(entry.name);
    else attachmentsBySlot.set(entry.slotIndex, [entry.name]);
  }
  const items: LayerItem[] = [];
  for (const slot of spine.skeleton.slots) {
    const names = attachmentsBySlot.get(slot.data.index);
    if (!names?.length) continue;
    items.push({
      slot: slot.data.name,
      attachment: names.length > 1 ? `${names.length} attachments` : names[0],
      group: layerGroup(slot.data.name),
    });
  }
  return items.sort((a, b) => a.group.localeCompare(b.group) || a.slot.localeCompare(b.slot));
}

function triangleContains(
  x: number, y: number,
  ax: number, ay: number, bx: number, by: number, cx: number, cy: number,
): boolean {
  const ab = (x - bx) * (ay - by) - (ax - bx) * (y - by);
  const bc = (x - cx) * (by - cy) - (bx - cx) * (y - cy);
  const ca = (x - ax) * (cy - ay) - (cx - ax) * (y - ay);
  return !((ab < 0 || bc < 0 || ca < 0) && (ab > 0 || bc > 0 || ca > 0));
}

// The topmost drawn slot under a point in the rig's own space.
export function layerAt(
  spine: any, { RegionAttachment, MeshAttachment }: SpineModule, hidden: ReadonlySet<string>, x: number, y: number,
): LayerHit | null {
  const drawOrder = spine.skeleton.drawOrder ?? spine.skeleton.slots;
  for (let slotIndex = drawOrder.length - 1; slotIndex >= 0; slotIndex--) {
    const slot = drawOrder[slotIndex];
    if (!slot.bone.active || hidden.has(slot.data.name)
      || slot.color.a * spine.skeleton.color.a <= 1e-3) continue;
    const attachment = slot.getAttachment();
    let vertices: Float32Array;
    let triangles: ArrayLike<number>;
    if (attachment instanceof RegionAttachment) {
      if ((attachment.color?.a ?? 1) <= 1e-3) continue;
      vertices = new Float32Array(8);
      attachment.computeWorldVertices(slot, vertices, 0, 2);
      triangles = [0, 1, 2, 0, 2, 3];
    } else if (attachment instanceof MeshAttachment) {
      if ((attachment.color?.a ?? 1) <= 1e-3) continue;
      vertices = new Float32Array(attachment.worldVerticesLength);
      attachment.computeWorldVertices(slot, 0, attachment.worldVerticesLength, vertices, 0, 2);
      triangles = attachment.triangles;
    } else {
      continue;
    }
    for (let i = 0; i < triangles.length; i += 3) {
      const a = triangles[i] * 2;
      const b = triangles[i + 1] * 2;
      const c = triangles[i + 2] * 2;
      if (triangleContains(
        x, y,
        vertices[a], vertices[a + 1],
        vertices[b], vertices[b + 1],
        vertices[c], vertices[c + 1],
      )) return { slot: slot.data.name, attachment: attachment.name };
    }
  }
  return null;
}

export function hideSlots(spine: any, slots: Iterable<string>): void {
  for (const name of slots) {
    const slot = spine.skeleton.findSlot(name);
    if (slot) slot.color.a = 0;
  }
}

// An animation that does not key the slot's colour never restores it.
export function restoreSlots(spine: any, slots: Iterable<string>): void {
  for (const name of slots) {
    const slot = spine.skeleton.findSlot(name);
    if (slot) slot.color.a = slot.data.color.a;
  }
}

// Names the slot under the pointer in a tooltip positioned inside its parent. Returns a cleanup.
export function attachLayerHover({ app, target, tooltip, enabled, pick }: {
  app: any;
  target: HTMLElement;
  tooltip: () => HTMLElement | null;
  enabled: () => boolean;
  pick: (point: { x: number; y: number }) => LayerHit | null;
}): () => void {
  const hide = () => {
    const node = tooltip();
    if (node) node.style.display = 'none';
  };
  const move = (event: PointerEvent) => {
    const node = tooltip();
    const panel = node?.parentElement;
    if (!node || !panel || !enabled()) { hide(); return; }
    const canvasRect = app.canvas.getBoundingClientRect();
    if (!canvasRect.width || !canvasRect.height) return;
    const layer = pick({
      x: (event.clientX - canvasRect.left) * app.screen.width / canvasRect.width,
      y: (event.clientY - canvasRect.top) * app.screen.height / canvasRect.height,
    });
    if (!layer) { hide(); return; }
    const panelRect = panel.getBoundingClientRect();
    const x = event.clientX - panelRect.left;
    const y = Math.min(event.clientY - panelRect.top + 12, panelRect.height - 52);
    node.textContent = layer.attachment === layer.slot ? layer.slot : `${layer.slot}\n${layer.attachment}`;
    node.style.display = 'block';
    node.style.left = `${x}px`;
    node.style.top = `${Math.max(8, y)}px`;
    node.style.transform = x > panelRect.width / 2 ? 'translateX(calc(-100% - 12px))' : 'translateX(12px)';
  };
  target.addEventListener('pointermove', move);
  target.addEventListener('pointerleave', hide);
  return () => {
    target.removeEventListener('pointermove', move);
    target.removeEventListener('pointerleave', hide);
    hide();
  };
}
