import type { CadLayer, CadObject, CadTool } from '../../../components/cad/cad.types';

// Geometry types - world coordinates (independent of rendering)
export interface Point {
  x: number;
  y: number;
}

export const LineClassification = {
  EAVE: 'eave',
  RAKE: 'rake',
  HIP: 'hip',
  RIDGE: 'ridge',
  VALLEY: 'valley',
  HALF_RIDGE: 'half-ridge',
  NULL: 'null',
  UNCLASSIFIED: 'unclassified',
} as const;

export type LineClassification = typeof LineClassification[keyof typeof LineClassification];

export interface LineSegment {
  id: string;
  start: Point;
  end: Point;
  type: 'line' | 'curve';
  classification?: LineClassification;
  layerId?: string;
  createdAt: number;
}

export interface RoofPlane {
  id: string;
  vertices: Point[];
  lineIds: string[];
  label?: string;
  area?: number;
  createdAt: number;
  layerId?: string;
}

export interface RoofDocument {
  id: string;
  name: string;
  scale: number;
  calibration?: {
    referenceDistance: number;
    pixelDistance: number;
    actualUnit?: string;
  };
  lines: { [key: string]: LineSegment };
  planes: { [key: string]: RoofPlane };
  entities?: Record<string, CadObject>;
  layers?: CadLayer[];
  coordinateSpace?: 'image-pixels';
  createdAt: number;
  updatedAt: number;
  version: number;
  // Image properties
  imageWidth?: number;
  imageHeight?: number;
  imageName?: string;
  // Metadata fields
  companyName?: string;
  vendorName?: string;
  projectName?: string;
  address?: string;
  notes?: string;
}

export type DrawingTool = CadTool;

export interface ToolState {
  activeTool: DrawingTool;
  isDrawing: boolean;
  startPoint?: Point;
  currentPoint?: Point;
}

export interface HistoryEntry {
  action: string;
  document: RoofDocument;
  timestamp: number;
}

