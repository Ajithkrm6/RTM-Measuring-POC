import { create } from 'zustand';
import type { LineSegment } from '../types';

export interface MeasurementData {
  id: string;
  imageName: string;
  imageWidth?: number;
  imageHeight?: number;
  companyName?: string;
  vendorName?: string;
  projectName?: string;
  address?: string;
  timestamp: number;
  lines: Array<{
    id: string;
    start: { x: number; y: number };
    end: { x: number; y: number };
    type: string;
    classification?: string;
  }>;
  scale: number;
  calibration?: {
    referenceDistance: number;
    pixelDistance: number;
  };
}

interface MeasurementState {
  // Export and API
  isExporting: boolean;
  exportError: string | null;
  lastExportTime: number | null;
  
  // Export functions
  prepareMeasurementData: (imageName: string, lines: { [key: string]: LineSegment }, scale: number, calibration?: any, companyName?: string, vendorName?: string, projectName?: string, address?: string, imageWidth?: number, imageHeight?: number) => MeasurementData;
  exportMeasurements: (data: MeasurementData, apiEndpoint: string) => Promise<any>;
  setIsExporting: (exporting: boolean) => void;
  setExportError: (error: string | null) => void;
}

export const useMeasurementStore = create<MeasurementState>((set) => ({
  isExporting: false,
  exportError: null,
  lastExportTime: null,
  
  prepareMeasurementData: (imageName, lines, scale, calibration, companyName = '', vendorName = '', projectName = '', address = '', imageWidth, imageHeight) => {
    const lineArray = Object.entries(lines).map(([, line]) => ({
      id: line.id,
      start: line.start,
      end: line.end,
      type: line.type,
      classification: line.classification,
    }));

    return {
      id: `measurement_${Date.now()}`,
      imageName,
      imageWidth,
      imageHeight,
      companyName: companyName || undefined,
      vendorName: vendorName || undefined,
      projectName: projectName || undefined,
      address: address || undefined,
      timestamp: Date.now(),
      lines: lineArray,
      scale,
      calibration,
    };
  },

  exportMeasurements: async (data, apiEndpoint) => {
    set({ isExporting: true, exportError: null });
    
    try {
      const response = await fetch(apiEndpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(data),
      });

      if (!response.ok) {
        throw new Error(`Server error: ${response.statusText}`);
      }

      const result = await response.json();
      set({ isExporting: false, lastExportTime: Date.now() });
      return result;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      set({ isExporting: false, exportError: errorMessage });
      throw error;
    }
  },

  setIsExporting: (exporting) => set({ isExporting: exporting }),
  setExportError: (error) => set({ exportError: error }),
}));
