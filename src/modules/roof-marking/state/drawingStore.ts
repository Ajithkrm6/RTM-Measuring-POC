import { create } from 'zustand';
import type { RoofDocument, DrawingTool, Point, HistoryEntry, LineSegment } from '../types';
import type { CadObject, CadLayer } from '../../../components/cad/cad.types';
import { drawingObjects, putObjects } from '../geometry/document';

export function newDocument(): RoofDocument {
  return {
    id: crypto.randomUUID(), name: 'Untitled Sketch', version: 2, coordinateSpace: 'image-pixels',
    scale: 1, lines: {}, planes: {}, entities: {},
    layers: [{ id: 'default', name: 'Drawing', color: '#e99479', visible: true, locked: false }],
    createdAt: Date.now(), updatedAt: Date.now(),
  };
}

interface DrawingState {
  documentSession: number;
  document: RoofDocument;
  setDocument: (document: RoofDocument) => void;
  updateDocument: (changes: Partial<RoofDocument>) => void;
  updateMetadata: (changes: Partial<RoofDocument>) => void;
  updateImageMetadata: (name: string, width: number, height: number) => void;
  addLine: (line: LineSegment) => void;
  updateLine: (id: string, changes: Partial<LineSegment>) => void;
  deleteLine: (id: string) => void;
  commitObjects: (objects: CadObject[], action: string, sourceId?: string) => void;
  replaceObjects: (removed: string[], objects: CadObject[], action: string) => void;
  deleteObject: (id: string) => void;
  activeTool: DrawingTool;
  setActiveTool: (tool: DrawingTool) => void;
  selectedLineId?: string;
  selectedObjectId?: string;
  setSelectedLineId: (id?: string) => void;
  setSelectedObjectId: (id?: string) => void;
  activeLayerId: string;
  setActiveLayerId: (id: string) => void;
  addLayer: () => void;
  updateLayer: (id: string, updates: Partial<CadLayer>) => void;
  history: HistoryEntry[];
  historyIndex: number;
  undo: () => void;
  redo: () => void;
  isDirty: boolean;
  setIsDirty: (dirty: boolean) => void;
  zoomLevel: number;
  setZoomLevel: (zoom: number) => void;
  panOffset: Point;
  setPanOffset: (offset: Point) => void;
  setViewport: (zoom: number, offset: Point) => void;
  snapToGrid: boolean;
  setSnapToGrid: (enabled: boolean) => void;
  snapEndpoints: boolean;
  snapMidpoints: boolean;
  snapIntersections: boolean;
  setObjectSnaps: (key: 'snapEndpoints' | 'snapMidpoints' | 'snapIntersections', enabled: boolean) => void;
  gridSize: number;
  setGridSize: (size: number) => void;
  snapTolerance: number;
  setSnapTolerance: (value: number) => void;
  showGrid: boolean;
  toggleGrid: () => void;
  reset: () => void;
}

function commit(state: DrawingState, document: RoofDocument, action: string) {
  const history = [...state.history.slice(0, state.historyIndex + 1), { action, document, timestamp: Date.now() }].slice(-100);
  return { document, history, historyIndex: history.length - 1, isDirty: true };
}

const initialDocument = newDocument();

export const useDrawingStore = create<DrawingState>((set) => ({
  documentSession: 0,
  document: initialDocument,
  setDocument: (document) => set((state) => ({
    documentSession: state.documentSession + 1,
    document, history: [{ action: 'Opened document', document, timestamp: Date.now() }],
    historyIndex: 0, selectedLineId: undefined, selectedObjectId: undefined,
    activeLayerId: document.layers?.[0]?.id ?? 'default', activeTool: 'pointer', isDirty: false,
  })),
  updateDocument: (changes) => set((state) => commit(state, { ...state.document, ...changes, updatedAt: Date.now() }, 'Updated document')),
  updateMetadata: (changes) => set((state) => commit(state, { ...state.document, ...changes, updatedAt: Date.now() }, 'Updated metadata')),
  updateImageMetadata: (imageName, imageWidth, imageHeight) => set((state) => commit(state, {
    ...state.document, imageName, imageWidth, imageHeight, updatedAt: Date.now(),
  }, 'Updated image')),
  addLine: (line) => set((state) => commit(state, {
    ...state.document, lines: { ...state.document.lines, [line.id]: line }, updatedAt: Date.now(),
  }, 'Added line')),
  updateLine: (id, changes) => set((state) => {
    const line = state.document.lines[id];
    if (!line) throw new Error(`Line ${id} no longer exists.`);
    return commit(state, { ...state.document, lines: { ...state.document.lines, [id]: { ...line, ...changes } } }, 'Edited line');
  }),
  deleteLine: (id) => useDrawingStore.getState().deleteObject(id),
  commitObjects: (objects, action, sourceId) => set((state) => commit(state, putObjects(state.document, objects, sourceId), action)),
  replaceObjects: (removed, objects, action) => set((state) => {
    const document = { ...state.document, lines: { ...state.document.lines }, planes: { ...state.document.planes }, entities: { ...state.document.entities } };
    for (const id of removed) {
      delete document.lines[id]; delete document.planes[id]; delete document.entities[id];
    }
    const next = putObjects(document, objects);
    const source = removed.length === 1 ? state.document.lines[removed[0]] : undefined;
    if (source?.classification) {
      for (const object of objects) {
        if (next.lines[object.id]) next.lines[object.id] = { ...next.lines[object.id], classification: source.classification };
      }
    }
    return { ...commit(state, next, action), selectedObjectId: undefined, selectedLineId: undefined };
  }),
  deleteObject: (id) => set((state) => {
    const document = { ...state.document, lines: { ...state.document.lines }, planes: { ...state.document.planes }, entities: { ...state.document.entities } };
    delete document.lines[id];
    delete document.planes[id];
    delete document.entities[id];
    return { ...commit(state, document, 'Deleted object'), selectedLineId: undefined, selectedObjectId: undefined };
  }),
  activeTool: 'pointer',
  setActiveTool: (activeTool) => set({ activeTool }),
  selectedLineId: undefined,
  selectedObjectId: undefined,
  setSelectedLineId: (id) => set({ selectedLineId: id, selectedObjectId: id }),
  setSelectedObjectId: (id) => set((state) => ({ selectedObjectId: id, selectedLineId: id && state.document.lines[id] ? id : undefined })),
  activeLayerId: 'default',
  setActiveLayerId: (activeLayerId) => set({ activeLayerId }),
  addLayer: () => set((state) => {
    const layer: CadLayer = { id: crypto.randomUUID(), name: `Layer ${(state.document.layers?.length ?? 0) + 1}`, color: '#81b8df', visible: true, locked: false };
    return { ...commit(state, { ...state.document, layers: [...state.document.layers ?? [], layer] }, 'Added layer'), activeLayerId: layer.id };
  }),
  updateLayer: (id, changes) => set((state) => ({
    ...commit(state, { ...state.document, layers: state.document.layers?.map((layer) => layer.id === id ? { ...layer, ...changes } : layer) }, 'Updated layer'),
    selectedObjectId: undefined, selectedLineId: undefined,
  })),
  history: [{ action: 'New document', document: initialDocument, timestamp: Date.now() }],
  historyIndex: 0,
  undo: () => set((state) => state.historyIndex > 0 ? {
    document: state.history[state.historyIndex - 1].document, historyIndex: state.historyIndex - 1,
    selectedLineId: undefined, selectedObjectId: undefined, isDirty: true,
    activeLayerId: state.history[state.historyIndex - 1].document.layers?.some((l) => l.id === state.activeLayerId)
      ? state.activeLayerId : state.history[state.historyIndex - 1].document.layers?.[0]?.id ?? 'default',
  } : state),
  redo: () => set((state) => state.historyIndex < state.history.length - 1 ? {
    document: state.history[state.historyIndex + 1].document, historyIndex: state.historyIndex + 1,
    selectedLineId: undefined, selectedObjectId: undefined, isDirty: true,
    activeLayerId: state.history[state.historyIndex + 1].document.layers?.some((l) => l.id === state.activeLayerId)
      ? state.activeLayerId : state.history[state.historyIndex + 1].document.layers?.[0]?.id ?? 'default',
  } : state),
  isDirty: false,
  setIsDirty: (isDirty) => set({ isDirty }),
  zoomLevel: 1,
  setZoomLevel: (zoom) => set({ zoomLevel: Math.max(0.05, Math.min(20, zoom)) }),
  panOffset: { x: 0, y: 0 },
  setPanOffset: (panOffset) => set({ panOffset }),
  setViewport: (zoomLevel, panOffset) => set({ zoomLevel, panOffset }),
  snapToGrid: false,
  setSnapToGrid: (snapToGrid) => set({ snapToGrid }),
  snapEndpoints: true,
  snapMidpoints: true,
  snapIntersections: true,
  setObjectSnaps: (key, enabled) => set({ [key]: enabled }),
  gridSize: 20,
  setGridSize: (gridSize) => set({ gridSize: Math.max(1, gridSize) }),
  snapTolerance: 10,
  setSnapTolerance: (snapTolerance) => set({ snapTolerance: Math.max(5, Math.min(snapTolerance, 50)) }),
  showGrid: true,
  toggleGrid: () => set((state) => ({ showGrid: !state.showGrid })),
  reset: () => {
    const document = newDocument();
    set((state) => ({
      documentSession: state.documentSession + 1,
      document, history: [{ action: 'New document', document, timestamp: Date.now() }], historyIndex: 0,
      selectedLineId: undefined, selectedObjectId: undefined, activeLayerId: 'default',
      activeTool: 'pointer', isDirty: false, zoomLevel: 1, panOffset: { x: 0, y: 0 },
    }));
  },
}));

export const getDrawingObjects = () => drawingObjects(useDrawingStore.getState().document);
