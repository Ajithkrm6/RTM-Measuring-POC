export interface CadPoint {
  x: number;
  y: number;
}

export type CadTool =
  | 'pointer' | 'pan' | 'zoom' | 'line' | 'polyline' | 'polygon'
  | 'rectangle' | 'circle' | 'arc' | 'spline' | 'text'
  | 'dimension' | 'distance' | 'area' | 'trim' | 'extend';

export interface CadObject {
  id: string;
  kind: 'line' | 'polyline' | 'polygon' | 'circle' | 'arc' | 'spline' | 'text' | 'dimension';
  points: CadPoint[];
  text?: string;
  layerId?: string;
}

export interface CadLayer {
  id: string;
  name: string;
  color: string;
  visible: boolean;
  locked: boolean;
}

export interface CadCalibration {
  pixelLength: number;
  actualLength: number;
  actualUnit: string;
}

export interface CadSnapSettings {
  endpoints: boolean;
  midpoints: boolean;
  intersections: boolean;
  grid: boolean;
  gridSize: number;
  tolerance: number;
}

export interface CadViewport {
  zoom: number;
  offset: CadPoint;
}

export interface CadMeasurement {
  length: number;
  area?: number;
}
