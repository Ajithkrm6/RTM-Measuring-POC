import { jsPDF } from 'jspdf';
import { renderDrawingImage } from '../../../components/cad/cad.export';
import type { RoofDocument } from '../types';
import { drawingObjects } from './document';

export async function exportDrawingPdf(document: RoofDocument, image?: { data: string; opacity: number }) {
  const calibration = document.calibration;
  const drawing = await renderDrawingImage({
    objects: drawingObjects(document), layers: document.layers ?? [], image,
    calibration: calibration ? {
      pixelLength: calibration.pixelDistance, actualLength: calibration.referenceDistance,
      actualUnit: calibration.actualUnit ?? 'pixels',
    } : undefined,
  });
  const pdf = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const margin = 12;
  pdf.setFontSize(16);
  pdf.text('Roof measurement drawing', margin, 16);
  pdf.setFontSize(10);
  const nameLines: string[] = pdf.splitTextToSize(document.name, pageWidth - margin * 2);
  pdf.text(nameLines, margin, 23);
  const top = 27 + nameLines.length * 4;
  const availableHeight = pageHeight - top - 25;
  if (availableHeight < 20) throw new Error('Shorten the document name before exporting to PDF.');
  const scale = Math.min((pageWidth - margin * 2) / drawing.width, availableHeight / drawing.height);
  const width = drawing.width * scale;
  const height = drawing.height * scale;
  pdf.addImage(drawing.data, 'PNG', (pageWidth - width) / 2, top + (availableHeight - height) / 2, width, height);
  pdf.setFontSize(9);
  pdf.text(calibration
    ? `Calibration: ${calibration.pixelDistance.toFixed(2)} image px = ${calibration.referenceDistance} ${calibration.actualUnit ?? 'pixels'}`
    : 'Not calibrated: measurements are in image pixels.', margin, pageHeight - 17);
  pdf.text(`${image ? 'Image + drawing' : 'Drawing only'} | Visible layers | Fit to page - not print to scale`, margin, pageHeight - 12);
  pdf.text('Areas are projected, not roof-pitch corrected. Spline lengths (~) are approximate.', margin, pageHeight - 7);
  const name = Array.from(document.name, (character) =>
    character.charCodeAt(0) < 32 || '<>:"/\\|?*'.includes(character) ? '-' : character).join('').trim() || 'roof-drawing';
  await pdf.save(`${name}.pdf`, { returnPromise: true });
}
