import { arcGeometry, calibrationScale, distance, polygonError } from '../../../components/cad/cad.geometry';
import type { CadLayer, CadObject, CadPoint } from '../../../components/cad/cad.types';
import type { RoofDocument } from '../types';
import { newDocument } from '../state/drawingStore';
import { drawingObjects, putObjects } from './document';

interface ProjectImage {
  data: string;
  name: string;
  width: number;
  height: number;
}

export function serializeProject(document: RoofDocument, image?: ProjectImage): string {
  return JSON.stringify({
    format: 'rooftop-cad', version: 1, metadata: {
      id: document.id, name: document.name, companyName: document.companyName, vendorName: document.vendorName,
      projectName: document.projectName, address: document.address, notes: document.notes,
    },
    objects: drawingObjects(document), layers: document.layers, calibration: document.calibration,
    classifications: Object.fromEntries(Object.values(document.lines).map((line) => [line.id, line.classification])),
    image,
  }, null, 2);
}

function record(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}
function point(value: unknown): value is CadPoint {
  return record(value) && typeof value.x === 'number' && Number.isFinite(value.x)
    && typeof value.y === 'number' && Number.isFinite(value.y);
}
function kind(value: unknown): value is CadObject['kind'] {
  return value === 'line' || value === 'polyline' || value === 'polygon' || value === 'circle'
    || value === 'arc' || value === 'spline' || value === 'text' || value === 'dimension';
}
function safeId(id: string) {
  return id !== '__proto__' && id !== 'constructor' && id !== 'prototype' && id.length > 0;
}

export function parseProject(text: string): { document: RoofDocument; image?: ProjectImage } {
  const data: unknown = JSON.parse(text);
  if (!record(data) || data.format !== 'rooftop-cad' || data.version !== 1
    || !record(data.metadata) || typeof data.metadata.name !== 'string'
    || !Array.isArray(data.objects) || !Array.isArray(data.layers) || !data.layers.length) {
    throw new Error('Unsupported project file. Choose a RoofTop CAD project saved with Save project.');
  }
  const layers: CadLayer[] = data.layers.map((item: unknown) => {
    if (!record(item) || typeof item.id !== 'string' || !safeId(item.id) || typeof item.name !== 'string'
      || typeof item.color !== 'string' || !/^#[0-9a-f]{6}$/i.test(item.color)
      || typeof item.visible !== 'boolean' || typeof item.locked !== 'boolean') throw new Error('Invalid project layer.');
    return { id: item.id, name: item.name, color: item.color, visible: item.visible, locked: item.locked };
  });
  if (new Set(layers.map((layer) => layer.id)).size !== layers.length) throw new Error('Duplicate layer IDs.');
  const objects: CadObject[] = data.objects.map((item: unknown) => {
    if (!record(item) || typeof item.id !== 'string' || !safeId(item.id) || !kind(item.kind) || !Array.isArray(item.points)
      || !item.points.every(point) || (item.layerId !== undefined && typeof item.layerId !== 'string')) {
      throw new Error('Invalid object geometry in project.');
    }
    const points = item.points;
    const expected = item.kind === 'text' ? 1 : item.kind === 'dimension' || item.kind === 'arc' ? 3 : 2;
    if (points.length < expected || (['line', 'circle', 'arc', 'text', 'dimension'].includes(item.kind) && points.length !== expected)) {
      throw new Error(`Invalid control point count for ${item.kind}.`);
    }
    if (item.kind === 'polygon') {
      const error = polygonError(points);
      if (error) throw new Error(error);
    } else if (item.kind !== 'text' && distance(points[0], points[1]) < 1e-7) {
      throw new Error('Project contains a zero-length object.');
    }
    if (item.kind === 'arc' && !arcGeometry(points)) throw new Error('Invalid arc in project.');
    if (item.kind === 'text' && typeof item.text !== 'string') throw new Error('Invalid text annotation.');
    const layerId = typeof item.layerId === 'string' ? item.layerId : 'default';
    if (!layers.some((layer) => layer.id === layerId)) throw new Error('Object references an unknown layer.');
    return { id: item.id, kind: item.kind, points, text: typeof item.text === 'string' ? item.text : undefined, layerId };
  });
  if (new Set(objects.map((object) => object.id)).size !== objects.length) throw new Error('Duplicate object IDs.');
  let document = putObjects({ ...newDocument(), name: data.metadata.name, layers }, objects);
  const metadataKeys = ['id', 'companyName', 'vendorName', 'projectName', 'address', 'notes'] as const;
  for (const key of metadataKeys) {
    const value = data.metadata[key];
    if (value !== undefined && typeof value !== 'string') throw new Error(`Invalid metadata: ${key}.`);
    if (typeof value === 'string') document = { ...document, [key]: value };
  }
  if (data.calibration !== undefined) {
    const value = data.calibration;
    if (!record(value) || typeof value.pixelDistance !== 'number' || typeof value.referenceDistance !== 'number'
      || typeof value.actualUnit !== 'string'
      || calibrationScale({ pixelLength: value.pixelDistance, actualLength: value.referenceDistance, actualUnit: value.actualUnit }) === undefined) {
      throw new Error('Invalid project calibration.');
    }
    document.calibration = { pixelDistance: value.pixelDistance, referenceDistance: value.referenceDistance, actualUnit: value.actualUnit };
    document.scale = value.referenceDistance / value.pixelDistance;
  }
  if (record(data.classifications)) {
    for (const line of Object.values(document.lines)) {
      const value = data.classifications[line.id];
      if (value === 'eave' || value === 'rake' || value === 'hip' || value === 'ridge' || value === 'valley'
        || value === 'half-ridge' || value === 'null' || value === 'unclassified') line.classification = value;
    }
  }
  let image: ProjectImage | undefined;
  if (data.image !== undefined) {
    const value = data.image;
    if (!record(value) || typeof value.data !== 'string' || !/^data:image\/(?:png|jpeg|webp);base64,/.test(value.data)
      || typeof value.name !== 'string' || typeof value.width !== 'number' || !Number.isFinite(value.width) || value.width <= 0
      || typeof value.height !== 'number' || !Number.isFinite(value.height) || value.height <= 0) throw new Error('Invalid project image.');
    image = { data: value.data, name: value.name, width: value.width, height: value.height };
    document.imageName = image.name; document.imageWidth = image.width; document.imageHeight = image.height;
  }
  return { document, image };
}

export function downloadFile(name: string, content: string, type: string) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const link = document.createElement('a');
  link.href = url; link.download = name;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 0);
}
