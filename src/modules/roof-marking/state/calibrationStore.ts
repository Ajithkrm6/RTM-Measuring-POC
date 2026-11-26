import { create } from 'zustand';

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
  
  addCalibration: (calibration) =>
    set((state) => ({
      calibrations: {
        ...state.calibrations,
        [calibration.id]: calibration,
      },
      activeCalibrationId: calibration.id,
    })),
  
  updateCalibration: (id, updates) =>
    set((state) => {
      const existing = state.calibrations[id];
      if (!existing) return state;
      
      return {
        calibrations: {
          ...state.calibrations,
          [id]: { ...existing, ...updates },
        },
      };
    }),
  
  removeCalibration: (id) =>
    set((state) => {
      const { [id]: _, ...remaining } = state.calibrations;
      return {
        calibrations: remaining,
        activeCalibrationId: state.activeCalibrationId === id ? undefined : state.activeCalibrationId,
      };
    }),
  
  setActiveCalibration: (id) => set({ activeCalibrationId: id }),
  
  setShowCalibrationDialog: (show) => set({ showCalibrationDialog: show }),
  
  setSelectedLineForCalibration: (lineId) => set({ selectedLineForCalibration: lineId }),
  
  getScaleFactor: () => {
    const state = get();
    const calibrations = Object.values(state.calibrations);
    
    if (calibrations.length === 0) return 1; // No calibration, 1 pixel = 1 unit
    
    // Use first calibration or active one
    const calibration = state.activeCalibrationId
      ? state.calibrations[state.activeCalibrationId]
      : calibrations[0];
    
    if (!calibration || calibration.actualLength === 0) return 1;
    
    return calibration.pixelLength / calibration.actualLength; // pixels per unit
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
