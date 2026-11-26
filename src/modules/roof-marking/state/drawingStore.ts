import { create } from 'zustand';
import type { RoofDocument, DrawingTool, Point, HistoryEntry, LineSegment } from '../types';
import { RoofDocumentFactory } from '../geometry';

interface DrawingState {
  // Document state
  document: RoofDocument;
  setDocument: (doc: RoofDocument) => void;
  updateDocument: (changes: Partial<RoofDocument>) => void;
  updateMetadata: (metadata: {
    companyName?: string;
    vendorName?: string;
    projectName?: string;
    address?: string;
    notes?: string;
  }) => void;
  updateImageMetadata: (imageName: string, imageWidth: number, imageHeight: number) => void;
  addLine: (line: LineSegment) => void;
  updateLine: (lineId: string, updates: Partial<LineSegment>) => void;
  deleteLine: (lineId: string) => void;

  // Tool state
  activeTool: DrawingTool;
  setActiveTool: (tool: DrawingTool) => void;
  isDrawing: boolean;
  setIsDrawing: (drawing: boolean) => void;

  // Drawing state
  startPoint?: Point;
  setStartPoint: (point?: Point) => void;
  currentPoint?: Point;
  setCurrentPoint: (point?: Point) => void;

  // Selection state
  selectedLineId?: string;
  setSelectedLineId: (id?: string) => void;
  selectedVertex?: 'start' | 'end';
  setSelectedVertex: (vertex?: 'start' | 'end') => void;
  isDragging: boolean;
  setIsDragging: (dragging: boolean) => void;

  // History for undo/redo
  history: HistoryEntry[];
  historyIndex: number;
  addToHistory: (action: string) => void;
  undo: () => void;
  redo: () => void;

  // UI state
  isDirty: boolean;
  setIsDirty: (dirty: boolean) => void;
  zoomLevel: number;
  setZoomLevel: (zoom: number) => void;
  panOffset: { x: number; y: number };
  setPanOffset: (offset: { x: number; y: number }) => void;

  // Snap settings
  snapToGrid: boolean;
  setSnapToGrid: (snap: boolean) => void;
  gridSize: number;
  setGridSize: (size: number) => void;
  snapTolerance: number;
  setSnapTolerance: (tolerance: number) => void;

  // Reset
  reset: () => void;
}

const initialDocument = RoofDocumentFactory.createNew('Untitled Sketch', 1);

export const useDrawingStore = create<DrawingState>((set) => ({
  // Document state
  document: initialDocument,
  setDocument: (doc) => set({ document: doc, isDirty: true }),
  updateDocument: (changes) =>
    set((state) => ({
      document: { ...state.document, ...changes, updatedAt: Date.now() },
      isDirty: true,
    })),
  updateMetadata: (metadata) =>
    set((state) => ({
      document: { ...state.document, ...metadata, updatedAt: Date.now() },
      isDirty: true,
    })),
  updateImageMetadata: (imageName: string, imageWidth: number, imageHeight: number) =>
    set((state) => ({
      document: {
        ...state.document,
        imageName,
        imageWidth,
        imageHeight,
        updatedAt: Date.now(),
      },
      isDirty: true,
    })),
  addLine: (line) =>
    set((state) => ({
      document: {
        ...state.document,
        lines: { ...state.document.lines, [line.id]: line },
        updatedAt: Date.now(),
      },
      isDirty: true,
    })),
  updateLine: (lineId, updates) =>
    set((state) => {
      const line = state.document.lines[lineId];
      if (!line) return state;
      return {
        document: {
          ...state.document,
          lines: {
            ...state.document.lines,
            [lineId]: { ...line, ...updates },
          },
          updatedAt: Date.now(),
        },
        isDirty: true,
      };
    }),
  deleteLine: (lineId) =>
    set((state) => {
      const { [lineId]: _, ...remainingLines } = state.document.lines;
      return {
        document: {
          ...state.document,
          lines: remainingLines,
          updatedAt: Date.now(),
        },
        isDirty: true,
        selectedLineId: state.selectedLineId === lineId ? undefined : state.selectedLineId,
      };
    }),

  // Tool state
  activeTool: 'pointer',
  setActiveTool: (tool) => set({ activeTool: tool, selectedLineId: undefined }),
  isDrawing: false,
  setIsDrawing: (drawing) => set({ isDrawing: drawing }),

  // Drawing state
  startPoint: undefined,
  setStartPoint: (point) => set({ startPoint: point }),
  currentPoint: undefined,
  setCurrentPoint: (point) => set({ currentPoint: point }),

  // Selection state
  selectedLineId: undefined,
  setSelectedLineId: (id) => set({ selectedLineId: id }),
  selectedVertex: undefined,
  setSelectedVertex: (vertex) => set({ selectedVertex: vertex }),
  isDragging: false,
  setIsDragging: (dragging) => set({ isDragging: dragging }),

  // History
  history: [{ action: 'init', document: initialDocument, timestamp: Date.now() }],
  historyIndex: 0,
  addToHistory: (action) =>
    set((state) => {
      const newHistory = state.history.slice(0, state.historyIndex + 1);
      newHistory.push({
        action,
        document: { ...state.document },
        timestamp: Date.now(),
      });
      return {
        history: newHistory,
        historyIndex: newHistory.length - 1,
      };
    }),

  undo: () =>
    set((state) => {
      if (state.historyIndex > 0) {
        const newIndex = state.historyIndex - 1;
        return {
          document: state.history[newIndex].document,
          historyIndex: newIndex,
        };
      }
      return state;
    }),

  redo: () =>
    set((state) => {
      if (state.historyIndex < state.history.length - 1) {
        const newIndex = state.historyIndex + 1;
        return {
          document: state.history[newIndex].document,
          historyIndex: newIndex,
        };
      }
      return state;
    }),

  // UI state
  isDirty: false,
  setIsDirty: (dirty) => set({ isDirty: dirty }),
  zoomLevel: 1,
  setZoomLevel: (zoom) => set({ zoomLevel: Math.max(0.1, Math.min(zoom, 5)) }),
  panOffset: { x: 0, y: 0 },
  setPanOffset: (offset) => set({ panOffset: offset }),

  // Snap settings
  snapToGrid: false,
  setSnapToGrid: (snap) => set({ snapToGrid: snap }),
  gridSize: 10,
  setGridSize: (size) => set({ gridSize: Math.max(1, size) }),
  snapTolerance: 15,
  setSnapTolerance: (tolerance) => set({ snapTolerance: Math.max(5, Math.min(tolerance, 50)) }),

  // Reset
  reset: () => set({ document: initialDocument, activeTool: 'pointer', isDirty: false }),
}));
