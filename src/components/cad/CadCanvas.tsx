import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { Circle, Layer, Line, Stage, Image as KonvaImage } from 'react-konva';
import type Konva from 'konva';
import { CadObjectView } from './CadObjectView';
import {
  arcGeometry, dimensionPoints, distance, formatMeasurement, measureObject, objectPath,
  polygonError, projectToSegment, samePoint, screenToWorld, snapPoint, transformObject, zoomAt, trimLine, extendLine,
} from './cad.geometry';
import type { SnapResult } from './cad.geometry';
import type { CadCalibration, CadLayer, CadObject, CadPoint, CadSnapSettings, CadTool, CadViewport } from './cad.types';

const TOOL_HINTS: Record<CadTool, string> = {
  pointer: 'Select an object. Drag it or its control points. Delete removes selection.',
  pan: 'Drag to pan. Wheel zooms around the cursor.',
  zoom: 'Click to zoom in; Alt + click to zoom out. Home fits the drawing.',
  line: 'Click start and end points. Hold Shift for 45-degree angle constraints.',
  polyline: 'Click connected vertices. Enter finishes; click the first point to close.',
  polygon: 'Pick boundary corners. Enter or click the first point to close.',
  rectangle: 'Click two opposite corners.',
  circle: 'Click the center, then a point on the circumference.',
  arc: 'Click the start, a point on the arc, then the end.',
  spline: 'Click interpolation points; Enter finishes the Catmull-Rom spline.',
  text: 'Click an anchor and enter the text.',
  dimension: 'Click start, end, then the dimension offset.',
  distance: 'Click two points to inspect distance without creating an object.',
  area: 'Pick corners; Enter or click the first point to inspect area and perimeter.',
  trim: 'Click the portion of a straight line to remove between straight-edge intersections.',
  extend: 'Click near a straight-line endpoint to extend it to the next straight-edge boundary.',
};

interface Props {
  width: number;
  height: number;
  objects: CadObject[];
  layers: CadLayer[];
  activeLayerId: string;
  tool: CadTool;
  viewport: CadViewport;
  snap: CadSnapSettings;
  showGrid: boolean;
  image?: HTMLImageElement;
  imageOpacity: number;
  calibration?: CadCalibration;
  selectedId?: string;
  revision: object;
  onSelect: (id?: string) => void;
  onCommit: (objects: CadObject[], action: string) => void;
  onReplace: (removed: string[], objects: CadObject[], action: string) => void;
  onDelete: (id: string) => void;
  onViewport: (viewport: CadViewport) => void;
  onTool: (tool: CadTool) => void;
  onUndo: () => void;
  onRedo: () => void;
  onFit: () => void;
}

interface Gesture {
  screen: CadPoint;
  offset: CadPoint;
  object?: CadObject;
  pointIndex?: number;
}

const multiPointTools = new Set<CadTool>(['polyline', 'polygon', 'spline', 'area']);

export function CadCanvas(props: Props) {
  const {
    width, height, objects, layers, activeLayerId, tool, viewport, snap, showGrid,
    image, imageOpacity, calibration, selectedId, onSelect, onCommit, onDelete,
    onViewport, onTool, onUndo, onRedo, onFit, onReplace,
  } = props;
  const stageRef = useRef<Konva.Stage>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const gestureRef = useRef<Gesture | undefined>(undefined);
  const [draft, setDraft] = useState<CadPoint[]>([]);
  const [cursor, setCursor] = useState<SnapResult>();
  const [editPreview, setEditPreview] = useState<CadObject>();
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [text, setText] = useState('');
  const [spacePan, setSpacePan] = useState(false);
  const visible = objects.filter((object) => layers.find((layer) => layer.id === (object.layerId ?? 'default'))?.visible !== false);
  const editable = visible.filter((object) => !layers.find((layer) => layer.id === (object.layerId ?? 'default'))?.locked);
  const selected = editable.find((object) => object.id === selectedId);

  useEffect(() => {
    setDraft([]);
    setCursor(undefined);
    setEditPreview(undefined);
    setNotice('');
    setError('');
    gestureRef.current = undefined;
  }, [tool, props.revision]);

  const makeObject = (kind: CadObject['kind'], points: CadPoint[]): CadObject => ({
    id: crypto.randomUUID(), kind, points, layerId: activeLayerId,
  });

  const ensureLayer = () => {
    const layer = layers.find((item) => item.id === activeLayerId);
    if (!layer || !layer.visible || layer.locked) {
      setError('Choose a visible, unlocked drawing layer first.');
      return false;
    }
    return true;
  };

  const finish = (points = draft, closed = tool === 'polygon' || tool === 'area') => {
    if (closed) {
      const validation = polygonError(points);
      if (validation) { setError(validation); return; }
    } else if (points.length < 2) {
      setError('Pick at least two different points.');
      return;
    }
    const object = makeObject(closed ? 'polygon' : tool === 'spline' ? 'spline' : 'polyline', points);
    if (tool === 'area') {
      const result = measureObject(object);
      setNotice(`Area ${formatMeasurement(result.area ?? 0, calibration, true)} | Perimeter ${formatMeasurement(result.length, calibration)}`);
    } else {
      if (!ensureLayer()) return;
      onCommit([object], `Added ${object.kind}`);
    }
    setDraft([]);
    setError('');
  };

  const pick = (point: CadPoint) => {
    setError('');
    if (tool === 'text') { if (ensureLayer()) { setDraft([point]); setText(''); } return; }
    if (multiPointTools.has(tool)) {
      if (draft.length > 2 && distance(point, draft[0]) <= snap.tolerance / viewport.zoom) {
        finish(draft, tool !== 'spline');
      } else if (!draft.length || !samePoint(point, draft[draft.length - 1])) {
        setDraft([...draft, point]);
      }
      return;
    }
    if (!draft.length) { setDraft([point]); return; }
    if (samePoint(point, draft[draft.length - 1])) { setError('Choose a different point.'); return; }
    const points = [...draft, point];
    if ((tool === 'arc' || tool === 'dimension') && points.length < 3) { setDraft(points); return; }
    if (tool === 'arc' && !arcGeometry(points)) { setError('The three arc points must not lie on one straight line.'); return; }
    if (tool === 'distance') {
      setNotice(`Distance ${formatMeasurement(distance(points[0], points[1]), calibration)}`);
      setDraft([]);
      return;
    }
    if (!ensureLayer()) return;
    if (tool === 'rectangle') {
      const [a, b] = points;
      const rectangle = [a, { x: b.x, y: a.y }, b, { x: a.x, y: b.y }];
      const validation = polygonError(rectangle);
      if (validation) { setError(validation); return; }
      onCommit([makeObject('polygon', rectangle)], 'Added rectangle');
    } else if (tool === 'line' || tool === 'circle' || tool === 'arc' || tool === 'dimension') {
      onCommit([makeObject(tool, points)], `Added ${tool}`);
    }
    setDraft([]);
  };

  const pointerLocation = () => stageRef.current?.getPointerPosition();
  const resolvedPoint = (screen: CadPoint, shift = false) => snapPoint(
    screenToWorld(screen, viewport), [...editable.filter((o) => o.id !== editPreview?.id),
      ...(draft.length ? [{ id: 'draft', kind: 'polyline' as const, points: draft }] : [])],
    snap, viewport.zoom, draft.at(-1), shift,
  );

  const hitObject = (point: CadPoint): CadObject | undefined => {
    const tolerance = snap.tolerance / viewport.zoom;
    if (selected && selected.points.some((p) => distance(p, point) <= tolerance)) return selected;
    return [...editable].reverse().find((object) => {
      if (object.kind === 'text') return distance(point, object.points[0]) <= Math.max(tolerance, 20);
      if (object.kind === 'dimension') {
        const [start, end] = dimensionPoints(object.points[0], object.points[1], object.points[2]);
        return [[object.points[0], start], [start, end], [end, object.points[1]]]
          .some(([a, b]) => distance(point, projectToSegment(point, a, b)) <= tolerance);
      }
      const path = objectPath(object);
      return path.slice(1).some((b, i) => distance(point, projectToSegment(point, path[i], b)) <= tolerance);
    });
  };

  const commitEdit = (preview?: CadObject) => {
    if (!preview) return;
    const validation = preview.kind === 'polygon' ? polygonError(preview.points)
      : preview.kind === 'arc' && !arcGeometry(preview.points) ? 'Arc control points must not be collinear.'
      : (preview.kind === 'line' || preview.kind === 'circle' || preview.kind === 'dimension') && samePoint(preview.points[0], preview.points[1])
        ? 'The edited object must have a nonzero length.' : undefined;
    if (validation) { setError(validation); return; }
    onCommit([preview], 'Edited object');
  };

  const keyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.target instanceof HTMLElement && (event.target.matches('input,textarea,select') || event.target.isContentEditable)) return;
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'z') {
      event.preventDefault(); if (event.shiftKey) onRedo(); else onUndo(); return;
    }
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'y') { event.preventDefault(); onRedo(); return; }
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.key === ' ') { event.preventDefault(); setSpacePan(true); return; }
    if (event.key === 'Escape') {
      setDraft([]); setEditPreview(undefined); setCursor(undefined); setError(''); setNotice('');
      gestureRef.current = undefined; onSelect(undefined); return;
    }
    if (event.key === 'Enter' && multiPointTools.has(tool)) { event.preventDefault(); finish(); return; }
    if (event.key === 'Backspace' && draft.length) { event.preventDefault(); setDraft(draft.slice(0, -1)); return; }
    if ((event.key === 'Delete' || event.key === 'Backspace') && selected) { event.preventDefault(); onDelete(selected.id); return; }
    if (event.key === 'Home') { event.preventDefault(); onFit(); return; }
    const shortcuts: Record<string, CadTool> = { v: 'pointer', l: 'line', p: 'polyline', r: 'rectangle', c: 'circle', a: 'arc', s: 'spline', t: 'text', d: 'dimension' };
    const nextTool = shortcuts[event.key.toLowerCase()];
    if (nextTool) onTool(nextTool);
  };

  let preview: CadObject | undefined;
  if (draft.length && cursor && tool !== 'text') {
    let points = [...draft, cursor.point];
    let kind: CadObject['kind'] = 'polyline';
    if (tool === 'rectangle') {
      const [a, b] = points;
      points = [a, { x: b.x, y: a.y }, b, { x: a.x, y: b.y }];
      kind = 'polygon';
    } else if (tool === 'circle') kind = 'circle';
    else if (tool === 'arc' && points.length === 3) kind = 'arc';
    else if (tool === 'dimension' && points.length === 3) kind = 'dimension';
    else if ((tool === 'area' || tool === 'polygon') && points.length > 2) kind = 'polygon';
    else if (tool === 'spline') kind = 'spline';
    preview = { id: 'preview', kind, points };
  }
  const left = -viewport.offset.x;
  const top = -viewport.offset.y;
  let gridStep = snap.gridSize;
  while (gridStep * viewport.zoom < 16) gridStep *= 2;
  const gridLines = showGrid ? [
    ...Array.from({ length: Math.ceil(width / viewport.zoom / gridStep) + 1 }, (_, i) => {
      const x = Math.ceil(left / gridStep) * gridStep + i * gridStep;
      return [x, top, x, top + height / viewport.zoom];
    }),
    ...Array.from({ length: Math.ceil(height / viewport.zoom / gridStep) + 1 }, (_, i) => {
      const y = Math.ceil(top / gridStep) * gridStep + i * gridStep;
      return [left, y, left + width / viewport.zoom, y];
    }),
  ] : [];
  const overlay = 'absolute z-10 rounded-sm border border-[#3a3936] bg-[#21201eee] px-3 py-2 text-left text-xs text-[#eceae6]';

  return (
    <div ref={rootRef} className="relative h-full w-full overflow-hidden bg-[#181715] outline-none"
      tabIndex={0} role="region" aria-label="CAD drawing canvas"
      onKeyDown={keyDown} onKeyUp={(event) => { if (event.key === ' ') setSpacePan(false); }}
      onBlur={() => { setSpacePan(false); gestureRef.current = undefined; setEditPreview(undefined); }}
      style={{ touchAction: 'none', cursor: tool === 'pan' || spacePan ? 'grab' : tool === 'pointer' ? 'default' : 'crosshair' }}>
      <Stage ref={stageRef} width={width} height={height}
        x={viewport.offset.x * viewport.zoom} y={viewport.offset.y * viewport.zoom}
        scaleX={viewport.zoom} scaleY={viewport.zoom}
        onContextMenu={(event) => event.evt.preventDefault()}
        onWheel={(event) => {
          event.evt.preventDefault();
          const point = pointerLocation();
          if (point) onViewport(zoomAt(point, viewport, Math.max(0.05, Math.min(20, viewport.zoom * (event.evt.deltaY > 0 ? 0.9 : 1.1)))));
        }}
        onPointerDown={(event) => {
          if (event.evt.button !== 0 && event.evt.button !== 1) return;
          rootRef.current?.focus({ preventScroll: true });
          const screen = pointerLocation();
          if (!screen) return;
          const nativeTarget = event.evt.target;
          if (nativeTarget instanceof Element) nativeTarget.setPointerCapture(event.evt.pointerId);
          if (tool === 'pan' || spacePan || event.evt.button === 1) {
            gestureRef.current = { screen, offset: viewport.offset }; return;
          }
          if (tool === 'zoom') {
            onViewport(zoomAt(screen, viewport, Math.max(0.05, Math.min(20, viewport.zoom * (event.evt.altKey ? 0.8 : 1.25)))));
            return;
          }
          if (tool === 'pointer') {
            const point = screenToWorld(screen, viewport);
            const object = hitObject(point);
            onSelect(object?.id);
            if (object) {
              const index = object.points.findIndex((p) => distance(p, point) < snap.tolerance / viewport.zoom);
              gestureRef.current = { screen, offset: viewport.offset, object, pointIndex: index >= 0 ? index : undefined };
            }
            return;
          }
          if (tool === 'trim' || tool === 'extend') {
            const point = screenToWorld(screen, viewport);
            const object = hitObject(point);
            if (!object) { setError('Click an unlocked straight line to edit.'); return; }
            try {
              const replacements = tool === 'trim' ? trimLine(object, visible, point) : [extendLine(object, visible, point)];
              onReplace([object.id], replacements, `${tool} line`);
              setError('');
            } catch (error) {
              setError(error instanceof Error ? error.message : 'The line could not be edited.');
            }
            return;
          }
          const result = resolvedPoint(screen, event.evt.shiftKey);
          setCursor(result); pick(result.point);
        }}
        onPointerMove={(event) => {
          const screen = pointerLocation();
          if (!screen) return;
          const gesture = gestureRef.current;
          if (gesture && !gesture.object) {
            onViewport({ zoom: viewport.zoom, offset: {
              x: gesture.offset.x + (screen.x - gesture.screen.x) / viewport.zoom,
              y: gesture.offset.y + (screen.y - gesture.screen.y) / viewport.zoom,
            } }); return;
          }
          if (gesture?.object) {
            const object = gesture.object;
            if (gesture.pointIndex !== undefined) {
              const result = snapPoint(screenToWorld(screen, viewport), editable.filter((o) => o.id !== object.id), snap, viewport.zoom);
              setCursor(result);
              setEditPreview({ ...object, points: object.points.map((p, i) => i === gesture.pointIndex ? result.point : p) });
            } else {
              const dx = (screen.x - gesture.screen.x) / viewport.zoom;
              const dy = (screen.y - gesture.screen.y) / viewport.zoom;
              setEditPreview(transformObject(object, (p) => ({ x: p.x + dx, y: p.y + dy })));
            }
            return;
          }
          setCursor(resolvedPoint(screen, event.evt.shiftKey));
        }}
        onPointerUp={() => {
          const gesture = gestureRef.current;
          gestureRef.current = undefined;
          if (gesture?.object && editPreview) commitEdit(editPreview);
          setEditPreview(undefined);
        }}
        onPointerCancel={() => { gestureRef.current = undefined; setEditPreview(undefined); }}
      >
        <Layer listening={false}>
          {image && <KonvaImage image={image} x={0} y={0} opacity={imageOpacity} />}
          {gridLines.map((points, index) => <Line key={index} points={points} stroke="#ffffff0c" strokeWidth={1 / viewport.zoom} />)}
        </Layer>
        <Layer listening={false}>
          {visible.map((object) => (
            <CadObjectView key={object.id} object={editPreview?.id === object.id ? editPreview : object}
              zoom={viewport.zoom} selected={selected?.id === object.id}
              color={layers.find((layer) => layer.id === (object.layerId ?? 'default'))?.color ?? '#e99479'}
              calibration={calibration} />
          ))}
          {preview && <CadObjectView object={preview} zoom={viewport.zoom} color="#c7c4bd" preview calibration={calibration} />}
          {cursor?.kind && <Circle x={cursor.point.x} y={cursor.point.y} radius={6 / viewport.zoom}
            fill="#21201e" stroke="#85d4a3" strokeWidth={2 / viewport.zoom} />}
        </Layer>
      </Stage>
      <div className={`${overlay} pointer-events-none top-3 left-3 max-w-[calc(100%-24px)]`}>
        <strong className="capitalize">{tool}</strong> · {TOOL_HINTS[tool]}
      </div>
      {(error || notice) && <div role={error ? 'alert' : 'status'}
        className={`${overlay} pointer-events-none bottom-14 left-3 max-w-[calc(100%-24px)] ${error ? 'text-red-300' : ''}`}>
        {error || notice}
      </div>}
      {tool === 'text' && draft.length === 1 && <form className={`${overlay} top-24 left-3 flex max-w-[calc(100%-24px)] gap-2`}
        onSubmit={(event) => {
          event.preventDefault();
          if (!text.trim()) { setError('Enter text before placing the annotation.'); return; }
          if (ensureLayer()) { onCommit([{ ...makeObject('text', draft), text }], 'Added text'); setDraft([]); rootRef.current?.focus(); }
        }}>
        <input aria-label="Annotation text" autoFocus value={text} onChange={(event) => setText(event.target.value)}
          className="min-w-0 flex-1 border border-stone-500 bg-stone-800 p-1 text-white" />
        <button type="submit" className="cursor-pointer rounded-sm border border-stone-500 bg-stone-700 px-2 text-white">Place</button>
      </form>}
      <div className={`${overlay} pointer-events-none right-3 bottom-3 left-3 flex flex-wrap gap-x-4 gap-y-1`}>
        <span>Zoom {Math.round(viewport.zoom * 100)}%</span>
        <span>{calibration ? `Calibrated · ${calibration.actualUnit}` : 'Not calibrated · image pixels'}</span>
        <span>{cursor?.kind ? `Snap: ${cursor.kind}` : 'Shift: angle constraint'}</span>
        <span>Enter: finish · Esc: cancel · Space: pan · Home: fit</span>
      </div>
    </div>
  );
}
