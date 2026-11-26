import type { Point } from '../types';

// Utility functions for geometry calculations
export class GeometryUtils {
  // Calculate distance between two points
  static distance(p1: Point, p2: Point): number {
    return Math.sqrt(Math.pow(p2.x - p1.x, 2) + Math.pow(p2.y - p1.y, 2));
  }

  // Check if point is within a certain distance (for snapping)
  static isNearPoint(p1: Point, p2: Point, tolerance: number): boolean {
    return this.distance(p1, p2) <= tolerance;
  }

  // Calculate midpoint between two points
  static midpoint(p1: Point, p2: Point): Point {
    return {
      x: (p1.x + p2.x) / 2,
      y: (p1.y + p2.y) / 2,
    };
  }

  // Calculate angle between two points (in degrees)
  static angle(p1: Point, p2: Point): number {
    return (Math.atan2(p2.y - p1.y, p2.x - p1.x) * 180) / Math.PI;
  }

  // Snap point to grid
  static snapToGrid(point: Point, gridSize: number): Point {
    return {
      x: Math.round(point.x / gridSize) * gridSize,
      y: Math.round(point.y / gridSize) * gridSize,
    };
  }

  // Find nearest endpoint within tolerance for snapping
  static findNearestEndpoint(point: Point, lines: any[], tolerance: number = 10): Point | null {
    let nearestPoint: Point | null = null;
    let minDistance = tolerance;

    // Check all line endpoints
    for (const line of Object.values(lines) as any[]) {
      const distToStart = this.distance(point, line.start);
      const distToEnd = this.distance(point, line.end);

      if (distToStart < minDistance) {
        minDistance = distToStart;
        nearestPoint = line.start;
      }

      if (distToEnd < minDistance) {
        minDistance = distToEnd;
        nearestPoint = line.end;
      }
    }

    return nearestPoint;
  }

  // Snap with grid + endpoint snapping
  static snapPoint(point: Point, lines: any[], gridSize: number, snapTolerance: number = 10, enableEndpointSnap: boolean = true): Point {
    let snappedPoint = this.snapToGrid(point, gridSize);

    // Try to snap to nearby endpoints
    if (enableEndpointSnap) {
      const nearestEndpoint = this.findNearestEndpoint(point, lines, snapTolerance);
      if (nearestEndpoint) {
        const distToEndpoint = this.distance(point, nearestEndpoint);
        const distToGrid = this.distance(point, snappedPoint);
        
        // Prefer endpoint snap if it's closer
        if (distToEndpoint < distToGrid) {
          snappedPoint = nearestEndpoint;
        }
      }
    }

    return snappedPoint;
  }

  // Check if point is inside polygon
  static isPointInPolygon(point: Point, polygon: Point[]): boolean {
    let isInside = false;
    for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
      const xi = polygon[i].x;
      const yi = polygon[i].y;
      const xj = polygon[j].x;
      const yj = polygon[j].y;

      const intersect = yi > point.y !== yj > point.y && 
        point.x < ((xj - xi) * (point.y - yi)) / (yj - yi) + xi;
      if (intersect) isInside = !isInside;
    }
    return isInside;
  }

  // Find closest point on a line segment to a given point
  static closestPointOnLine(point: Point, lineStart: Point, lineEnd: Point): Point {
    const dx = lineEnd.x - lineStart.x;
    const dy = lineEnd.y - lineStart.y;
    let t = ((point.x - lineStart.x) * dx + (point.y - lineStart.y) * dy) / (dx * dx + dy * dy);
    t = Math.max(0, Math.min(1, t));
    return {
      x: lineStart.x + t * dx,
      y: lineStart.y + t * dy,
    };
  }

  // Distance from point to line segment
  static distanceToLine(point: Point, lineStart: Point, lineEnd: Point): number {
    const closest = this.closestPointOnLine(point, lineStart, lineEnd);
    return this.distance(point, closest);
  }

  // Find which line was clicked (returns lineId or null)
  static findLineAtPoint(point: Point, lines: any[], tolerance: number = 10): string | null {
    let closestLineId: string | null = null;
    let minDistance = tolerance;

    for (const [lineId, line] of Object.entries(lines) as [string, any][]) {
      const dist = this.distanceToLine(point, line.start, line.end);
      if (dist < minDistance) {
        minDistance = dist;
        closestLineId = lineId;
      }
    }

    return closestLineId;
  }

  // Find which vertex was clicked (returns 'start' or 'end' or null)
  static findVertexAtPoint(point: Point, line: any, tolerance: number = 10): 'start' | 'end' | null {
    const distToStart = this.distance(point, line.start);
    const distToEnd = this.distance(point, line.end);

    if (distToStart < tolerance && distToStart < distToEnd) {
      return 'start';
    }
    if (distToEnd < tolerance) {
      return 'end';
    }
    return null;
  }

  // Calculate polygon area (Shoelace formula)
  static polygonArea(vertices: Point[]): number {
    let area = 0;
    for (let i = 0; i < vertices.length; i++) {
      const j = (i + 1) % vertices.length;
      area += vertices[i].x * vertices[j].y;
      area -= vertices[j].x * vertices[i].y;
    }
    return Math.abs(area) / 2;
  }
}

// Factory for creating roof documents
export class RoofDocumentFactory {
  static createNew(name: string, scale: number = 1) {
    return {
      id: `doc-${Date.now()}`,
      name,
      scale,
      lines: {},
      planes: {},
      createdAt: Date.now(),
      updatedAt: Date.now(),
      version: 1,
    };
  }

  static clone(doc: any) {
    return {
      ...doc,
      lines: { ...doc.lines },
      planes: { ...doc.planes },
      updatedAt: Date.now(),
    };
  }
}

// Line segment factory
export class LineFactory {
  static createLine(start: Point, end: Point, type: 'line' | 'curve' = 'line') {
    return {
      id: `line-${Date.now()}-${Math.random()}`,
      start,
      end,
      type,
      classification: undefined,
      createdAt: Date.now(),
    };
  }
}

// Roof plane factory
export class PlaneFactory {
  static createPlane(vertices: Point[], lineIds: string[] = [], label?: string) {
    return {
      id: `plane-${Date.now()}-${Math.random()}`,
      vertices,
      lineIds,
      label,
      area: GeometryUtils.polygonArea(vertices),
      createdAt: Date.now(),
    };
  }
}
