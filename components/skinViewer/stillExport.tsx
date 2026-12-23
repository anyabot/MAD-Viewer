import { ExportControls, stillBlob, type CanvasCapture, type StillCrop } from '@altterisk/game-hub/capture';
import { saveBlob } from '@altterisk/game-hub/persist';
import { Button, Flex, Text } from '@altterisk/game-hub/ui';
import { exportLabels } from '@/components/skinViewer/exportLabels';
import { useT, type UiKey } from '@/lib/i18n';

export type Still = { canvas: HTMLCanvasElement; name: string };
export type RenderStill = (crop: StillCrop) => Still | null | undefined;

export function saveStill(capture: CanvasCapture, render: RenderStill): Promise<void> {
  return capture.run(async () => {
    const still = render(capture.stillCrop);
    if (still) saveBlob(await stillBlob(still.canvas, capture.stillFormat), `${still.name}.${capture.stillFormat}`);
  });
}

export async function copyStill(capture: CanvasCapture, render: RenderStill, t: (key: UiKey) => string): Promise<void> {
  let copied = false;
  await capture.run(async () => {
    const png = Promise.resolve().then(() => {
      const still = render(capture.stillCrop);
      if (!still) throw new Error();
      return stillBlob(still.canvas, 'png');
    });
    try {
      // write() comes before the render: a slow one outlasts the click's clipboard permission. Clipboards take PNG only.
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': png })]);
      copied = true;
    } catch {
      throw new Error(t('imageCopyFailed'));
    }
  });
  if (copied) capture.setStatus(t('imageCopied'));
}

export function StillExportControls({ capture, ready, render }: { capture: CanvasCapture; ready: boolean; render: RenderStill }) {
  const t = useT();
  return (
    <Flex align="center" gap={2} wrap="wrap">
      <ExportControls capture={{ ...capture, status: '' }} ready={ready} labels={exportLabels(t)}
        onSave={() => { void saveStill(capture, render); }} />
      <Button size="sm" variant="outline" isDisabled={!ready || capture.recording || capture.exporting}
        onClick={() => { void copyStill(capture, render, t); }}>
        {t('btnCopyImage')}
      </Button>
      {capture.status && <Text fontSize="xs" color="gray.500">{capture.status}</Text>}
    </Flex>
  );
}
