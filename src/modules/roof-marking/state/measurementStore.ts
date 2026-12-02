import { create } from 'zustand';
import type { RoofDocument } from '../types';
import { drawingObjects } from '../geometry/document';
import { calibrationScale, measureObject } from '../../../components/cad/cad.geometry';
import type { CadObject, CadMeasurement } from '../../../components/cad/cad.types';

export interface MeasurementData {
  id: string;
  schemaVersion: 2;
  coordinateSpace: 'image-pixels';
  imageName?: string;
  imageWidth?: number;
  imageHeight?: number;
  timestamp: number;
  document: RoofDocument;
  lines: RoofDocument['lines'];
  planes: RoofDocument['planes'];
  entities: RoofDocument['entities'];
  scale: number;
  calibration: RoofDocument['calibration'];
  unit: string;
  objects: (CadObject & CadMeasurement)[];
}

export function prepareMeasurementData(document: RoofDocument): MeasurementData {
  const calibration = document.calibration ? {
    pixelLength: document.calibration.pixelDistance,
    actualLength: document.calibration.referenceDistance,
    actualUnit: document.calibration.actualUnit ?? 'pixels',
  } : undefined;
  const scale = calibrationScale(calibration) ?? 1;
  return {
    id: document.id, schemaVersion: 2, coordinateSpace: 'image-pixels',
    imageName: document.imageName, imageWidth: document.imageWidth, imageHeight: document.imageHeight,
    timestamp: Date.now(), document, lines: document.lines, planes: document.planes, entities: document.entities,
    scale, calibration: document.calibration, unit: calibration?.actualUnit ?? 'pixels',
    objects: drawingObjects(document).map((object) => {
      const measurement = measureObject(object);
      return { ...object, length: measurement.length * scale,
        area: measurement.area === undefined ? undefined : measurement.area * scale * scale };
    }),
  };
}

interface MeasurementState {
  isExporting: boolean;
  exportError: string | null;
  lastExportTime: number | null;
  exportMeasurements: (data: MeasurementData, apiEndpoint: string) => Promise<unknown>;
}

export const useMeasurementStore = create<MeasurementState>((set) => ({
  isExporting: false, exportError: null, lastExportTime: null,
  exportMeasurements: async (data, apiEndpoint) => {
    set({ isExporting: true, exportError: null });
    try {
      const response = await fetch(apiEndpoint, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data),
      });
      if (!response.ok) throw new Error(`Server error: ${response.status} ${response.statusText}`);
      const result: unknown = response.status === 204 ? undefined : await response.json();
      set({ isExporting: false, lastExportTime: Date.now() });
      return result;
    } catch (error) {
      set({ isExporting: false, exportError: error instanceof Error ? error.message : 'Export failed.' });
      throw error;
    }
  },
}));
