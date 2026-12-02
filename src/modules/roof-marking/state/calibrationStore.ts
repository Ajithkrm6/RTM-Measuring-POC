import { create } from 'zustand';
import { useDrawingStore } from './drawingStore';

function applyCalibration(calibration?: CalibrationData) {
  if (calibration && (!Number.isFinite(calibration.pixelLength) || calibration.pixelLength <= 0
    || !Number.isFinite(calibration.actualLength) || calibration.actualLength <= 0)) {
    throw new Error('Calibration requires positive, finite reference and actual lengths.');
  }
  useDrawingStore.getState().updateDocument({
    scale: calibration ? calibration.actualLength / calibration.pixelLength : 1,
    calibration: calibration ? {
      referenceDistance: calibration.actualLength,
      pixelDistance: calibration.pixelLength,
      actualUnit: calibration.actualUnit,
    } : undefined,
  });
}

function isApplied(calibration: CalibrationData) {
  const current = useDrawingStore.getState().document.calibration;
  return current?.referenceDistance === calibration.actualLength && current?.pixelDistance === calibration.pixelLength
    && current?.actualUnit === calibration.actualUnit;
}

export interface CalibrationData {
  lineId: string;
  pixelLength: number;
  actualLength: number;
  actualUnit: string;
  startPoint: { x: number; y: number };
  endPoint: { x: number; y: number };
  timestamp: number;
  id: string;
}

interface CalibrationState {
  // Calibration data
  calibrations: { [key: string]: CalibrationData };
  activeCalibrationId?: string;
  
  // UI state
  showCalibrationDialog: boolean;
  selectedLineForCalibration?: string;
  
  // Actions
  addCalibration: (calibration: CalibrationData) => void;
  updateCalibration: (id: string, updates: Partial<CalibrationData>) => void;
  removeCalibration: (id: string) => void;
  setActiveCalibration: (id?: string) => void;
  setShowCalibrationDialog: (show: boolean) => void;
  setSelectedLineForCalibration: (lineId?: string) => void;
  getScaleFactor: () => number; // pixels per unit
  getMeasurements: (lineLengthPixels: number) => number; // actual length in units
  
  // Clear
  clearCalibrations: () => void;
}

export const useCalibrationStore = create<CalibrationState>((set, get) => ({
  calibrations: {},
  activeCalibrationId: undefined,
  showCalibrationDialog: false,
  selectedLineForCalibration: undefined,
  
  addCalibration: (calibration) => {
    applyCalibration(calibration);
    set((state) => ({
      calibrations: {
        ...state.calibrations,
        [calibration.id]: calibration,
      },
      activeCalibrationId: calibration.id,
    }));
  },
  
  updateCalibration: (id, updates) => {
    const existing = get().calibrations[id];
    if (!existing) throw new Error('The selected calibration no longer exists.');
    const next = { ...existing, ...updates, id };
    if (!Number.isFinite(next.pixelLength) || next.pixelLength <= 0 || !Number.isFinite(next.actualLength) || next.actualLength <= 0) {
      throw new Error('Calibration requires positive, finite reference and actual lengths.');
    }
    if (isApplied(existing)) applyCalibration(next);
    set((state) => ({ calibrations: { ...state.calibrations, [id]: next } }));
  },
  
  removeCalibration: (id) => {
    const existing = get().calibrations[id];
    if (!existing) throw new Error('The selected calibration no longer exists.');
    if (isApplied(existing)) applyCalibration();
    set((state) => {
      const { [id]: _, ...remaining } = state.calibrations;
      return {
        calibrations: remaining,
        activeCalibrationId: state.activeCalibrationId === id ? undefined : state.activeCalibrationId,
      };
    });
  },
  
  setActiveCalibration: (id) => {
    const calibration = id ? get().calibrations[id] : undefined;
    if (id && !calibration) throw new Error('The selected calibration no longer exists.');
    applyCalibration(calibration);
    set({ activeCalibrationId: id });
  },
  
  setShowCalibrationDialog: (show) => set({ showCalibrationDialog: show }),
  
  setSelectedLineForCalibration: (lineId) => set({ selectedLineForCalibration: lineId }),
  
  getScaleFactor: () => {
    const calibration = useDrawingStore.getState().document.calibration;
    if (!calibration) throw new Error('Set a calibration before requesting real-world measurements.');
    return calibration.pixelDistance / calibration.referenceDistance;
  },
  
  getMeasurements: (lineLengthPixels) => {
    const scaleFactor = get().getScaleFactor();
    return lineLengthPixels / scaleFactor;
  },
  
  clearCalibrations: () =>
    set({
      calibrations: {},
      activeCalibrationId: undefined,
      showCalibrationDialog: false,
      selectedLineForCalibration: undefined,
    }),
}));
