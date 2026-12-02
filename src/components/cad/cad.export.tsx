import { createRef } from 'react';
import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import Konva from 'konva';
import { Image as KonvaImage, Layer, Rect, Stage } from 'react-konva';
import { CadObjectView } from './CadObjectView';
import type { CadCalibration, CadLayer, CadObject } from './cad.types';

interface DrawingImageOptions {
  objects: CadObject[];
  layers: CadLayer[];
  calibration?: CadCalibration;
  image?: { data: string; opacity: number };
}

export async function renderDrawingImage({ objects, layers, calibration, image }: DrawingImageOptions) {
  const visible = objects.filter((object) => layers.find((layer) => layer.id === (object.layerId ?? 'default'))?.visible !== false);
  if (!visible.length) throw new Error('Show at least one drawing object before exporting.');
  let background: HTMLImageElement | undefined;
  if (image) {
    background = new Image();
    background.src = image.data;
    await background.decode();
  }
  const width = 1400;
  const height = 900;
  const padding = 32;
  const container = document.createElement('div');
  container.style.cssText = 'position:fixed;left:-10000px;top:0;pointer-events:none;';
  container.setAttribute('aria-hidden', 'true');
  document.body.append(container);
  const root = createRoot(container);
  const stageRef = createRef<Konva.Stage>();
  const layerRef = createRef<Konva.Layer>();
  const render = async (zoom: number) => {
    flushSync(() => root.render(
      <Stage ref={stageRef} width={width} height={height}>
        <Layer listening={false}><Rect width={width} height={height} fill="white" /></Layer>
        <Layer ref={layerRef} listening={false}>
          {background && <KonvaImage image={background} opacity={image?.opacity ?? 1} />}
          {visible.map((object) => <CadObjectView key={object.id} object={object} zoom={zoom}
            color={background ? layers.find((layer) => layer.id === (object.layerId ?? 'default'))?.color ?? '#1f2937' : '#1f2937'}
            calibration={calibration} showMeasurements />)}
        </Layer>
      </Stage>,
    ));
    await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
    const layer = layerRef.current;
    if (!layer) throw new Error('The drawing could not be prepared for export.');
    return layer;
  };
  try {
    let layer = await render(1);
    let zoom = 1;
    for (let pass = 0; pass < 3; pass++) {
      const bounds = layer.getClientRect();
      zoom = Math.min(20, (width - padding * 2) / Math.max(1, bounds.width), (height - padding * 2) / Math.max(1, bounds.height));
      layer = await render(zoom);
    }
    const bounds = layer.getClientRect();
    const fit = Math.min(zoom, (width - padding * 2) / Math.max(1, bounds.width), (height - padding * 2) / Math.max(1, bounds.height));
    if (![bounds.x, bounds.y, bounds.width, bounds.height, fit].every(Number.isFinite) || fit <= 0) {
      throw new Error('The drawing exceeds the supported export dimensions.');
    }
    layer.scale({ x: fit, y: fit });
    layer.position({
      x: (width - bounds.width * fit) / 2 - bounds.x * fit,
      y: (height - bounds.height * fit) / 2 - bounds.y * fit,
    });
    const stage = stageRef.current;
    if (!stage) throw new Error('The drawing could not be rendered for export.');
    return { data: stage.toDataURL({ pixelRatio: 2 }), width, height };
  } finally {
    root.unmount();
    container.remove();
  }
}
