import { Arrow, Circle, Group, Line, Text } from 'react-konva';
import { dimensionPoints, flattenPoints, formatMeasurement, measureObject, midpoint, objectPath } from './cad.geometry';
import type { CadCalibration, CadObject } from './cad.types';

interface Props {
  object: CadObject;
  zoom: number;
  color: string;
  selected?: boolean;
  preview?: boolean;
  calibration?: CadCalibration;
  showMeasurements?: boolean;
}

export function CadObjectView({ object, zoom, color, selected, preview, calibration, showMeasurements = false }: Props) {
  const stroke = selected ? '#f5cb73' : color;
  const style = {
    stroke, strokeWidth: (selected ? 2.5 : 1.5) / zoom,
    dash: preview ? [6 / zoom, 4 / zoom] : undefined,
    listening: false,
  };
  const label = (text: string, x: number, y: number) => (
    <Text x={x} y={y} text={text} fontSize={12 / zoom} fill={stroke}
      padding={4 / zoom} listening={false} />
  );
  if (object.kind === 'text') {
    return <Text x={object.points[0].x} y={object.points[0].y} text={object.text}
      fontSize={16} fill={stroke} listening={false} />;
  }
  if (object.kind === 'dimension') {
    const [a, b, offset] = object.points;
    const [start, end] = dimensionPoints(a, b, offset);
    const middle = midpoint(start, end);
    return (
      <Group listening={false}>
        <Line points={flattenPoints([a, start])} {...style} />
        <Line points={flattenPoints([b, end])} {...style} />
        <Arrow points={flattenPoints([start, end])} {...style} fill={stroke}
          pointerAtBeginning pointerLength={7 / zoom} pointerWidth={5 / zoom} />
        {label(formatMeasurement(measureObject(object).length, calibration), middle.x, middle.y - 20 / zoom)}
      </Group>
    );
  }
  const path = objectPath(object);
  const measurement = measureObject(object);
  const anchor = object.kind === 'polygon'
    ? { x: object.points.reduce((sum, p) => sum + p.x, 0) / object.points.length,
      y: object.points.reduce((sum, p) => sum + p.y, 0) / object.points.length }
    : midpoint(object.points[0], object.points[object.points.length - 1]);
  return (
    <Group listening={false}>
      <Line points={flattenPoints(path)} closed={object.kind === 'polygon'}
        fill={object.kind === 'polygon' ? '#81b8df18' : undefined} {...style} />
      {(showMeasurements || object.kind !== 'spline') && (showMeasurements || selected || preview || object.kind === 'line' || object.kind === 'polygon') && label(
        measurement.area === undefined
          ? `${object.kind === 'spline' ? '~ ' : ''}${formatMeasurement(measurement.length, calibration)}`
          : `A ${formatMeasurement(measurement.area, calibration, true)}\nP ${formatMeasurement(measurement.length, calibration)}`,
        anchor.x, anchor.y - 20 / zoom,
      )}
      {selected && object.points.map((point, index) => (
        <Circle key={index} x={point.x} y={point.y} radius={4 / zoom}
          fill="#21201e" stroke="#f5cb73" strokeWidth={1.5 / zoom} />
      ))}
    </Group>
  );
}
