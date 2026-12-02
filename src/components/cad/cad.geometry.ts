import type { CadCalibration, CadMeasurement, CadObject, CadPoint, CadSnapSettings, CadViewport } from './cad.types';

export const distance = (a: CadPoint, b: CadPoint) => Math.hypot(b.x - a.x, b.y - a.y);
export const midpoint = (a: CadPoint, b: CadPoint): CadPoint => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
export const samePoint = (a: CadPoint, b: CadPoint) => distance(a, b) < 1e-7;
export const flattenPoints = (points: CadPoint[]) => points.flatMap(({ x, y }) => [x, y]);

export function screenToWorld(point: CadPoint, viewport: CadViewport): CadPoint {
  return { x: point.x / viewport.zoom - viewport.offset.x, y: point.y / viewport.zoom - viewport.offset.y };
}

export function zoomAt(point: CadPoint, viewport: CadViewport, zoom: number): CadViewport {
  const world = screenToWorld(point, viewport);
  return { zoom, offset: { x: point.x / zoom - world.x, y: point.y / zoom - world.y } };
}

export function projectToSegment(point: CadPoint, a: CadPoint, b: CadPoint): CadPoint {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const squareLength = dx * dx + dy * dy;
  const t = squareLength === 0 ? 0 : Math.max(0, Math.min(1, ((point.x - a.x) * dx + (point.y - a.y) * dy) / squareLength));
  return { x: a.x + dx * t, y: a.y + dy * t };
}

export function segmentIntersection(a: CadPoint, b: CadPoint, c: CadPoint, d: CadPoint): CadPoint | undefined {
  const denominator = (b.x - a.x) * (d.y - c.y) - (b.y - a.y) * (d.x - c.x);
  if (Math.abs(denominator) < 1e-10) return;
  const t = ((c.x - a.x) * (d.y - c.y) - (c.y - a.y) * (d.x - c.x)) / denominator;
  const u = ((c.x - a.x) * (b.y - a.y) - (c.y - a.y) * (b.x - a.x)) / denominator;
  if (t < -1e-9 || t > 1 + 1e-9 || u < -1e-9 || u > 1 + 1e-9) return;
  return { x: a.x + t * (b.x - a.x), y: a.y + t * (b.y - a.y) };
}

export function polygonArea(points: CadPoint[]): number {
  return Math.abs(points.reduce((sum, a, i) => {
    const b = points[(i + 1) % points.length];
    return sum + a.x * b.y - b.x * a.y;
  }, 0)) / 2;
}

function onSegment(p: CadPoint, a: CadPoint, b: CadPoint) {
  return distance(p, projectToSegment(p, a, b)) < 1e-7;
}

export function polygonError(points: CadPoint[]): string | undefined {
  if (points.length < 3) return 'Pick at least three corners.';
  for (let i = 0; i < points.length; i++) {
    const a = points[i];
    const b = points[(i + 1) % points.length];
    if (samePoint(a, b)) return 'Adjacent corners must be different.';
    for (let j = i + 1; j < points.length; j++) {
      if (j === i + 1 || (i === 0 && j === points.length - 1)) continue;
      const c = points[j];
      const d = points[(j + 1) % points.length];
      if (segmentIntersection(a, b, c, d) || onSegment(a, c, d) || onSegment(c, a, b)) {
        return 'The boundary crosses or touches itself.';
      }
    }
  }
  if (polygonArea(points) < 1e-7) return 'The boundary must enclose an area.';
}

export function arcGeometry(points: CadPoint[]) {
  if (points.length < 3) return;
  const [a, b, c] = points;
  const d = 2 * (a.x * (b.y - c.y) + b.x * (c.y - a.y) + c.x * (a.y - b.y));
  if (Math.abs(d) < 1e-8) return;
  const sq = (p: CadPoint) => p.x * p.x + p.y * p.y;
  const center = {
    x: (sq(a) * (b.y - c.y) + sq(b) * (c.y - a.y) + sq(c) * (a.y - b.y)) / d,
    y: (sq(a) * (c.x - b.x) + sq(b) * (a.x - c.x) + sq(c) * (b.x - a.x)) / d,
  };
  const start = Math.atan2(a.y - center.y, a.x - center.x);
  const middle = Math.atan2(b.y - center.y, b.x - center.x);
  const end = Math.atan2(c.y - center.y, c.x - center.x);
  const positive = (angle: number) => (angle + Math.PI * 2) % (Math.PI * 2);
  let sweep = positive(end - start);
  if (positive(middle - start) > sweep) sweep -= Math.PI * 2;
  return { center, radius: distance(a, center), start, sweep };
}

export function objectPath(object: CadObject): CadPoint[] {
  if (object.kind === 'spline' && object.points.length > 1) {
    const result: CadPoint[] = [];
    for (let i = 0; i < object.points.length - 1; i++) {
      const a = object.points[Math.max(0, i - 1)];
      const b = object.points[i];
      const c = object.points[i + 1];
      const d = object.points[Math.min(object.points.length - 1, i + 2)];
      for (let step = 0; step < 32; step++) {
        const t = step / 32;
        const coordinate = (key: 'x' | 'y') => 0.5 * ((2 * b[key]) + (-a[key] + c[key]) * t
          + (2 * a[key] - 5 * b[key] + 4 * c[key] - d[key]) * t * t
          + (-a[key] + 3 * b[key] - 3 * c[key] + d[key]) * t * t * t);
        result.push({ x: coordinate('x'), y: coordinate('y') });
      }
    }
    return [...result, object.points.at(-1)!];
  }
  if (object.kind === 'circle') {
    const [center, edge] = object.points;
    const radius = distance(center, edge);
    return Array.from({ length: 97 }, (_, i) => ({
      x: center.x + Math.cos(i * Math.PI / 48) * radius,
      y: center.y + Math.sin(i * Math.PI / 48) * radius,
    }));
  }
  if (object.kind === 'arc') {
    const arc = arcGeometry(object.points);
    if (!arc) return object.points;
    return Array.from({ length: 97 }, (_, i) => ({
      x: arc.center.x + Math.cos(arc.start + arc.sweep * i / 96) * arc.radius,
      y: arc.center.y + Math.sin(arc.start + arc.sweep * i / 96) * arc.radius,
    }));
  }
  if (object.kind === 'polygon') return [...object.points, object.points[0]];
  return object.points;
}

export function linearSegments(object: CadObject): [CadPoint, CadPoint][] {
  if (!['line', 'polyline', 'polygon'].includes(object.kind)) return [];
  const points = objectPath(object);
  return points.slice(1).map((b, i) => [points[i], b]);
}

export function measureObject(object: CadObject): CadMeasurement {
  if (object.kind === 'circle') {
    const radius = distance(object.points[0], object.points[1]);
    return { length: 2 * Math.PI * radius, area: Math.PI * radius * radius };
  }
  if (object.kind === 'arc') {
    const arc = arcGeometry(object.points);
    return { length: arc ? arc.radius * Math.abs(arc.sweep) : 0 };
  }
  if (object.kind === 'dimension') return { length: distance(object.points[0], object.points[1]) };
  const points = objectPath(object);
  return {
    length: points.slice(1).reduce((sum, p, i) => sum + distance(points[i], p), 0),
    area: object.kind === 'polygon' ? polygonArea(object.points) : undefined,
  };
}

export function calibrationScale(calibration?: CadCalibration): number | undefined {
  if (!calibration || !Number.isFinite(calibration.pixelLength) || !Number.isFinite(calibration.actualLength)
    || calibration.pixelLength <= 0 || calibration.actualLength <= 0) return;
  return calibration.actualLength / calibration.pixelLength;
}

const unitLabels: Record<string, string> = { feet: 'ft', meters: 'm', inches: 'in', cm: 'cm', pixels: 'px' };

export function formatMeasurement(value: number, calibration?: CadCalibration, area = false): string {
  const scale = calibrationScale(calibration);
  const unit = scale === undefined || !calibration ? 'px' : (unitLabels[calibration.actualUnit] ?? calibration.actualUnit);
  const converted = value * (scale === undefined ? 1 : area ? scale * scale : scale);
  return `${converted.toFixed(2)} ${unit}${area ? '\u00b2' : ''}`;
}

export interface SnapResult {
  point: CadPoint;
  kind?: 'endpoint' | 'midpoint' | 'intersection' | 'grid' | 'angle';
}

export function snapPoint(
  point: CadPoint, objects: CadObject[], settings: CadSnapSettings, zoom: number, origin?: CadPoint, constrain = false,
): SnapResult {
  const tolerance = settings.tolerance / zoom;
  let nearest: SnapResult = { point };
  let best = tolerance;
  const consider = (candidate: CadPoint, kind: SnapResult['kind']) => {
    const delta = distance(point, candidate);
    if (delta <= best) { best = delta; nearest = { point: candidate, kind }; }
  };
  const segments = objects.flatMap(linearSegments);
  if (settings.midpoints) for (const [a, b] of segments) consider(midpoint(a, b), 'midpoint');
  if (settings.intersections) {
    // Broad-phase bounds avoid testing pairs far away from the pointer.
    const nearby = segments.filter(([a, b]) =>
      point.x >= Math.min(a.x, b.x) - tolerance && point.x <= Math.max(a.x, b.x) + tolerance
      && point.y >= Math.min(a.y, b.y) - tolerance && point.y <= Math.max(a.y, b.y) + tolerance);
    for (let i = 0; i < nearby.length; i++) for (let j = i + 1; j < nearby.length; j++) {
      const intersection = segmentIntersection(...nearby[i], ...nearby[j]);
      if (intersection) consider(intersection, 'intersection');
    }
  }
  if (settings.endpoints) for (const object of objects) for (const p of object.points) consider(p, 'endpoint');
  if (nearest.kind) return nearest;
  if (constrain && origin) {
    const angle = Math.round(Math.atan2(point.y - origin.y, point.x - origin.x) / (Math.PI / 4)) * Math.PI / 4;
    const length = distance(origin, point);
    return { point: { x: origin.x + Math.cos(angle) * length, y: origin.y + Math.sin(angle) * length }, kind: 'angle' };
  }
  if (settings.grid) {
    return { point: { x: Math.round(point.x / settings.gridSize) * settings.gridSize, y: Math.round(point.y / settings.gridSize) * settings.gridSize }, kind: 'grid' };
  }
  return nearest;
}

export function transformObject(object: CadObject, transform: (point: CadPoint) => CadPoint): CadObject {
  return { ...object, points: object.points.map(transform) };
}

export function dimensionPoints(a: CadPoint, b: CadPoint, offset: CadPoint): [CadPoint, CadPoint] {
  const length = distance(a, b);
  if (length === 0) return [a, b];
  const normal = { x: -(b.y - a.y) / length, y: (b.x - a.x) / length };
  const amount = (offset.x - a.x) * normal.x + (offset.y - a.y) * normal.y;
  return [
    { x: a.x + normal.x * amount, y: a.y + normal.y * amount },
    { x: b.x + normal.x * amount, y: b.y + normal.y * amount },
  ];
}

export function trimLine(target: CadObject, boundaries: CadObject[], click: CadPoint): CadObject[] {
  if (target.kind !== 'line') throw new Error('Trim currently supports individual straight lines only.');
  const [a, b] = target.points;
  const length = distance(a, b);
  const parameter = (point: CadPoint) => ((point.x - a.x) * (b.x - a.x) + (point.y - a.y) * (b.y - a.y)) / (length * length);
  const cuts = boundaries.filter((object) => object.id !== target.id).flatMap(linearSegments)
    .map(([c, d]) => segmentIntersection(a, b, c, d))
    .filter((point): point is CadPoint => !!point).map(parameter)
    .filter((t) => t > 1e-7 && t < 1 - 1e-7).sort((x, y) => x - y);
  const unique = cuts.filter((t, i) => i === 0 || Math.abs(t - cuts[i - 1]) > 1e-7);
  if (!unique.length) throw new Error('No straight-edge intersections found inside this line.');
  const picked = parameter(projectToSegment(click, a, b));
  if (unique.some((t) => Math.abs(t - picked) * length < 1e-5)) throw new Error('Click between intersections, not on an intersection.');
  const interval = [0, ...unique, 1];
  const index = interval.findIndex((t, i) => i < interval.length - 1 && picked >= t && picked <= interval[i + 1]);
  const at = (t: number) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
  const pieces: CadObject[] = [];
  if (interval[index] > 1e-7) pieces.push({ ...target, points: [a, at(interval[index])] });
  if (interval[index + 1] < 1 - 1e-7) pieces.push({
    ...target, id: pieces.length ? crypto.randomUUID() : target.id, points: [at(interval[index + 1]), b],
  });
  return pieces;
}

export function extendLine(target: CadObject, boundaries: CadObject[], click: CadPoint): CadObject {
  if (target.kind !== 'line') throw new Error('Extend currently supports individual straight lines only.');
  const index = distance(click, target.points[0]) < distance(click, target.points[1]) ? 0 : 1;
  const a = target.points[1 - index];
  const b = target.points[index];
  const ray = { x: b.x - a.x, y: b.y - a.y };
  let best = Infinity;
  for (const [c, d] of boundaries.filter((object) => object.id !== target.id).flatMap(linearSegments)) {
    const edge = { x: d.x - c.x, y: d.y - c.y };
    const denominator = ray.x * edge.y - ray.y * edge.x;
    if (Math.abs(denominator) < 1e-10) continue;
    const t = ((c.x - a.x) * edge.y - (c.y - a.y) * edge.x) / denominator;
    const u = ((c.x - a.x) * ray.y - (c.y - a.y) * ray.x) / denominator;
    if (t > 1 + 1e-7 && u >= 0 && u <= 1) best = Math.min(best, t);
  }
  if (!Number.isFinite(best)) throw new Error('No straight-edge boundary found beyond that endpoint.');
  return { ...target, points: target.points.map((point, i) => i === index ? { x: a.x + ray.x * best, y: a.y + ray.y * best } : point) };
}
