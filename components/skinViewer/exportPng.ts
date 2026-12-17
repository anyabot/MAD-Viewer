import {
  attachmentScales as spineAttachmentScales, percentileScale, renderStageCanvas, tightCrop,
  type StageRenderOptions,
} from '@altterisk/game-hub/spine';
import { EXPORT_SCALE_PERCENTILE, MAX_EXPORT_DIM } from '@/components/skinViewer/constants';

export function attachmentScales(
  spine: any, RegionAttachment: any, MeshAttachment: any,
): number[] {
  return spineAttachmentScales(spine, { RegionAttachment, MeshAttachment });
}

// The background is a fallback only: it is usually stretched well past its own resolution.
export function sourcePixelScale(scales: number[], backgroundSprites: any[]): number {
  const scale = percentileScale(scales, EXPORT_SCALE_PERCENTILE);
  if (scale !== null) return scale;
  const bg = backgroundSprites.find((sprite) => sprite.visible);
  const source = bg?.texture?.source;
  if (bg?.visible && source?.width && source?.height) {
    return Math.max(Math.abs(bg.width) / source.width, Math.abs(bg.height) / source.height) || 1;
  }
  return 1;
}

// The `maxTextureDimension2D` every WebGPU device guarantees.
const WEBGPU_MIN_TEXTURE_DIM = 8192;

// One pixel under the device limit, because callers round the scaled size up.
export function maxExportDim(app: any): number {
  const gl = app.renderer.gl as WebGL2RenderingContext | undefined;
  const limit = gl ? gl.getParameter(gl.MAX_TEXTURE_SIZE) : WEBGPU_MIN_TEXTURE_DIM;
  return Math.min(MAX_EXPORT_DIM, limit) - 1;
}

// The whole figure at native resolution or the device's limit, cropped to its opaque pixels.
export function renderFigure(options: Omit<StageRenderOptions, 'maxDim' | 'oversize'>): HTMLCanvasElement | null {
  const { app, root } = options;
  const maxDim = maxExportDim(app);
  const bounds = root.getBounds();
  const pixelScale = Math.max(options.pixelScale, Math.max(bounds.width, bounds.height) / maxDim / root.scale.x);
  const canvas = renderStageCanvas({ ...options, pixelScale, maxDim: maxDim + 1, oversize: 'clamp' });
  return canvas && tightCrop(canvas);
}
