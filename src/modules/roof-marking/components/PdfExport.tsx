import { useState } from 'react';
import { SidebarButton } from '../../../components/sidebar/Sidebar';
import { drawingObjects } from '../geometry/document';
import { useDrawingStore } from '../state/drawingStore';
import { useImageStore } from '../state/imageStore';

export function PdfExport() {
  const document = useDrawingStore((state) => state.document);
  const image = useImageStore();
  const [includeImage, setIncludeImage] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState('');
  const [status, setStatus] = useState('');
  const canExport = drawingObjects(document).some((object) =>
    document.layers?.find((layer) => layer.id === (object.layerId ?? 'default'))?.visible !== false);
  return <div className="col-span-full flex min-w-0 flex-col gap-2 rounded-sm bg-[#2a2926] p-2 text-xs">
    <label htmlFor="pdf-background">PDF background</label>
    <select id="pdf-background" className="min-w-0 border border-[#3a3936] bg-[#21201e] p-1 text-[#eceae6]"
      value={includeImage && image.imageData ? 'image' : 'drawing'} disabled={exporting}
      onChange={(event) => { setIncludeImage(event.target.value === 'image'); setStatus(''); }}>
      <option value="drawing">Drawing only (white background)</option>
      <option value="image" disabled={!image.imageData}>Image + drawing</option>
    </select>
    <SidebarButton label={exporting ? 'Preparing PDF...' : 'Export PDF'}
      icon="M5 3h10l4 4v14H5zM15 3v5h5M8 12h8M8 16h6"
      disabled={!canExport || exporting} onClick={async () => {
        setExporting(true); setError(''); setStatus('');
        try {
          const { exportDrawingPdf } = await import('../geometry/export-pdf');
          await exportDrawingPdf(document, includeImage && image.imageData
            ? { data: image.imageData, opacity: image.imageOpacity } : undefined);
          setStatus('PDF generated.');
        } catch (error) {
          setError(error instanceof Error ? error.message : 'The PDF could not be exported.');
        } finally {
          setExporting(false);
        }
      }} />
    <p className="text-[11px] text-[#a7a39c]">Full drawing, visible layers. A4 landscape; fit to page, not print to scale.</p>
    {error && <p role="alert" className="text-red-300">{error}</p>}
    {status && <p role="status" className="text-green-300">{status}</p>}
  </div>;
}
