import { useState } from 'react';
import { formatMeasurement, measureObject, transformObject } from '../../../components/cad/cad.geometry';
import type { CadObject } from '../../../components/cad/cad.types';
import { drawingObjects } from '../geometry/document';
import { useDrawingStore } from '../state/drawingStore';
import { LineClassification } from '../types';

const fieldClass = 'w-full min-w-0 rounded-sm border border-stone-300 bg-white p-1 text-xs text-stone-800';

function TransformForm({ object }: { object: CadObject }) {
  const [operation, setOperation] = useState('move');
  const [dx, setDx] = useState('0');
  const [dy, setDy] = useState('0');
  const [amount, setAmount] = useState('90');
  const [error, setError] = useState('');
  const store = useDrawingStore();
  return (
    <form className="mt-3 flex flex-col gap-2 text-left text-xs" onSubmit={(event) => {
      event.preventDefault();
      const x = Number(dx);
      const y = Number(dy);
      const value = Number(amount);
      if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(value)
        || (operation === 'scale' && value <= 0)) {
        setError('Use finite numbers and a scale greater than zero.'); return;
      }
      const center = {
        x: object.points.reduce((sum, p) => sum + p.x, 0) / object.points.length,
        y: object.points.reduce((sum, p) => sum + p.y, 0) / object.points.length,
      };
      const radians = value * Math.PI / 180;
      const changed = transformObject(object, (p) => {
        if (operation === 'rotate') return {
          x: center.x + (p.x - center.x) * Math.cos(radians) - (p.y - center.y) * Math.sin(radians),
          y: center.y + (p.x - center.x) * Math.sin(radians) + (p.y - center.y) * Math.cos(radians),
        };
        if (operation === 'scale') return { x: center.x + (p.x - center.x) * value, y: center.y + (p.y - center.y) * value };
        if (operation === 'mirror-x') return { x: p.x, y: center.y * 2 - p.y };
        if (operation === 'mirror-y') return { x: center.x * 2 - p.x, y: p.y };
        return { x: p.x + x, y: p.y + y };
      });
      if (operation === 'copy') changed.id = crypto.randomUUID();
      if (changed.points.some((p) => !Number.isFinite(p.x) || !Number.isFinite(p.y))) {
        setError('The transformation exceeds the supported numeric range.'); return;
      }
      store.commitObjects([changed], `${operation} object`, operation === 'copy' ? object.id : undefined);
      store.setSelectedObjectId(changed.id);
      setError('');
    }}>
      <label htmlFor="object-transform">Transform selected object</label>
      <select id="object-transform" className={fieldClass} value={operation} onChange={(event) => {
        setOperation(event.target.value); setAmount(event.target.value === 'scale' ? '1' : '90');
      }}>
        <option value="move">Move</option><option value="copy">Copy</option>
        <option value="rotate">Rotate around control-point center</option><option value="scale">Uniform scale around center</option>
        <option value="mirror-x">Mirror across horizontal center</option><option value="mirror-y">Mirror across vertical center</option>
      </select>
      {(operation === 'move' || operation === 'copy') && <div className="grid grid-cols-2 gap-2">
        <label>Delta X (image px)<input className={fieldClass} type="number" step="any" value={dx} onChange={(event) => setDx(event.target.value)} required /></label>
        <label>Delta Y (image px)<input className={fieldClass} type="number" step="any" value={dy} onChange={(event) => setDy(event.target.value)} required /></label>
      </div>}
      {(operation === 'rotate' || operation === 'scale') && <label>
        {operation === 'rotate' ? 'Angle (degrees, clockwise)' : 'Scale factor'}
        <input className={fieldClass} type="number" step="any" min={operation === 'scale' ? '0.000001' : undefined}
          value={amount} onChange={(event) => setAmount(event.target.value)} required />
      </label>}
      <button type="submit" className="cursor-pointer rounded-sm border border-stone-300 bg-stone-100 p-2 text-stone-800">Apply transform</button>
      {error && <p role="alert" className="text-red-700">{error}</p>}
    </form>
  );
}

export function DrawingProperties() {
  const store = useDrawingStore();
  const objects = drawingObjects(store.document);
  const object = objects.find((item) => item.id === store.selectedObjectId);
  const layer = store.document.layers?.find((item) => item.id === (object?.layerId ?? 'default'));
  const editable = layer?.visible !== false && !layer?.locked;
  const calibration = store.document.calibration;
  const conversion = calibration ? {
    pixelLength: calibration.pixelDistance, actualLength: calibration.referenceDistance, actualUnit: calibration.actualUnit ?? 'pixels',
  } : undefined;
  const measurement = object ? measureObject(object) : undefined;
  return (
    <div className="inspector-section">
      <h3>Drawing properties</h3>
      <p className="mt-1 text-left text-xs text-stone-600">{calibration ? `Calibrated in ${calibration.actualUnit}` : 'Not calibrated: dimensions are in image pixels.'}</p>
      {object && <>
        <div className="info-row"><label>Selected:</label><span>{object.kind}</span></div>
        {measurement && object.kind !== 'text' && <>
          <div className="info-row"><label>{object.kind === 'spline' ? 'Length (approx.):' : measurement.area === undefined ? 'Length:' : 'Perimeter:'}</label>
            <span>{formatMeasurement(measurement.length, conversion)}</span></div>
          {measurement.area !== undefined && <div className="info-row"><label>Projected area:</label><span>{formatMeasurement(measurement.area, conversion, true)}</span></div>}
        </>}
        {editable && <>
          {object.kind === 'line' && <label className="mt-2 block text-left text-xs">Roof classification
            <select className={fieldClass} value={store.document.lines[object.id]?.classification ?? 'unclassified'}
              onChange={(event) => {
                const classification = Object.values(LineClassification).find((value) => value === event.target.value);
                if (classification) store.updateLine(object.id, { classification });
              }}>
              {Object.values(LineClassification).map((classification) => <option key={classification} value={classification}>{classification}</option>)}
            </select>
          </label>}
          <label className="mt-2 block text-left text-xs">Layer
            <select className={fieldClass} value={object.layerId ?? 'default'}
              onChange={(event) => store.commitObjects([{ ...object, layerId: event.target.value }], 'Changed object layer')}>
              {store.document.layers?.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
            </select>
          </label>
          <TransformForm key={object.id} object={object} />
          <button type="button" className="mt-3 cursor-pointer rounded-sm border border-red-300 bg-red-50 p-2 text-xs text-red-700"
            onClick={() => store.deleteObject(object.id)}>Delete selected object</button>
        </>}
      </>}
      <details className="mt-3 text-left text-xs">
        <summary className="cursor-pointer">Objects ({objects.length})</summary>
        <div className="mt-2 flex max-h-48 flex-col gap-1 overflow-y-auto">
          {objects.map((item, index) => <button key={item.id} type="button"
            className="cursor-pointer rounded-sm border border-stone-300 bg-white p-2 text-left text-stone-800"
            aria-pressed={item.id === object?.id} onClick={() => store.setSelectedObjectId(item.id)}>
            {index + 1}. {item.kind}
          </button>)}
        </div>
      </details>
    </div>
  );
}
