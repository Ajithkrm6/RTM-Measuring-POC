import { polygonArea } from '../../../components/cad/cad.geometry';
import type { CadObject } from '../../../components/cad/cad.types';
import type { RoofDocument } from '../types';

export function drawingObjects(document: RoofDocument): CadObject[] {
  return [
    ...Object.values(document.lines).map((line): CadObject => ({
      id: line.id, kind: 'line', points: [line.start, line.end], layerId: line.layerId,
    })),
    ...Object.values(document.planes).map((plane): CadObject => ({
      id: plane.id, kind: 'polygon', points: plane.vertices, layerId: plane.layerId,
    })),
    ...Object.values(document.entities ?? {}),
  ];
}

export function putObjects(document: RoofDocument, objects: CadObject[], sourceId?: string): RoofDocument {
  const next = {
    ...document, lines: { ...document.lines }, planes: { ...document.planes },
    entities: { ...document.entities }, updatedAt: Date.now(),
  };
  for (const object of objects) {
    if (object.kind === 'line') {
      next.lines[object.id] = {
        ...document.lines[sourceId ?? object.id], id: object.id, start: object.points[0], end: object.points[1],
        type: 'line', layerId: object.layerId, createdAt: document.lines[object.id]?.createdAt ?? Date.now(),
      };
    } else if (object.kind === 'polygon') {
      next.planes[object.id] = {
        ...document.planes[object.id], id: object.id, vertices: object.points, lineIds: [],
        area: polygonArea(object.points), layerId: object.layerId,
        createdAt: document.planes[object.id]?.createdAt ?? Date.now(),
      };
    } else {
      next.entities[object.id] = object;
    }
  }
  return next;
}
