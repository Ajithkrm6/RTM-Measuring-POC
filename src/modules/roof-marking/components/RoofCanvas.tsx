import { useEffect, useRef, useState } from 'react';
import { CadCanvas } from '../../../components/cad/CadCanvas';
import { objectPath } from '../../../components/cad/cad.geometry';
import { drawingObjects } from '../geometry/document';
import { useDrawingStore } from '../state/drawingStore';
import { useImageStore } from '../state/imageStore';

function fitViewport(width: number, height: number, points: { x: number; y: number }[]) {
  if (!points.length) {
    useDrawingStore.getState().setViewport(1, { x: 0, y: 0 });
    return;
  }
  const minX = Math.min(...points.map((p) => p.x));
  const maxX = Math.max(...points.map((p) => p.x));
  const minY = Math.min(...points.map((p) => p.y));
  const maxY = Math.max(...points.map((p) => p.y));
  const zoom = Math.max(0.05, Math.min(20, (width - 80) / Math.max(1, maxX - minX), (height - 120) / Math.max(1, maxY - minY)));
  useDrawingStore.getState().setViewport(zoom, { x: width / zoom / 2 - (maxX + minX) / 2, y: height / zoom / 2 - (maxY + minY) / 2 });
}

export function RoofCanvas() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [image, setImage] = useState<HTMLImageElement>();
  const [imageError, setImageError] = useState('');
  const store = useDrawingStore();
  const imageStore = useImageStore();
  const objects = drawingObjects(store.document);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const resize = () => setSize({ width: container.clientWidth, height: container.clientHeight });
    const observer = new ResizeObserver(resize);
    observer.observe(container);
    resize();
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    setImage(undefined);
    setImageError('');
    if (!imageStore.imageData) {
      const container = containerRef.current;
      if (container) fitViewport(container.clientWidth, container.clientHeight, drawingObjects(useDrawingStore.getState().document).flatMap(objectPath));
      return;
    }
    const nextImage = new Image();
    nextImage.onload = () => {
      setImage(nextImage);
      const container = containerRef.current;
      if (!container) return;
      fitViewport(container.clientWidth, container.clientHeight, [
        ...drawingObjects(useDrawingStore.getState().document).flatMap(objectPath),
        { x: 0, y: 0 }, { x: nextImage.width, y: nextImage.height },
      ]);
    };
    nextImage.onerror = () => setImageError('The background image could not be loaded. Please upload it again.');
    nextImage.src = imageStore.imageData;
    return () => { nextImage.onload = null; nextImage.onerror = null; };
  }, [imageStore.imageData, store.documentSession]);

  const fitDrawing = () => {
    const points = objects.flatMap(objectPath);
    if (image && imageStore.imageVisible) points.push({ x: 0, y: 0 }, { x: image.width, y: image.height });
    fitViewport(size.width, size.height, points);
  };
  const calibration = store.document.calibration;

  return (
    <div ref={containerRef} className="roof-canvas-container relative min-h-0 overflow-hidden">
      {size.width > 0 && size.height > 0 && <CadCanvas
        width={size.width} height={size.height} objects={objects}
        layers={store.document.layers ?? []} activeLayerId={store.activeLayerId} tool={store.activeTool}
        viewport={{ zoom: store.zoomLevel, offset: store.panOffset }}
        snap={{ endpoints: store.snapEndpoints, midpoints: store.snapMidpoints, intersections: store.snapIntersections,
          grid: store.snapToGrid, gridSize: store.gridSize, tolerance: store.snapTolerance }}
        showGrid={store.showGrid} image={imageStore.imageVisible ? image : undefined} imageOpacity={imageStore.imageOpacity}
        calibration={calibration ? { pixelLength: calibration.pixelDistance, actualLength: calibration.referenceDistance, actualUnit: calibration.actualUnit ?? 'pixels' } : undefined}
        selectedId={store.selectedObjectId} revision={store.document}
        onSelect={store.setSelectedObjectId} onCommit={store.commitObjects} onDelete={store.deleteObject}
        onReplace={store.replaceObjects}
        onViewport={(viewport) => store.setViewport(viewport.zoom, viewport.offset)}
        onTool={store.setActiveTool} onUndo={store.undo} onRedo={store.redo} onFit={fitDrawing}
      />}
      {imageError && <p role="alert" className="absolute top-20 left-3 bg-stone-900 p-3 text-red-300">{imageError}</p>}
      <button type="button" onClick={fitDrawing} title="Fit drawing (Home)"
        className="absolute top-20 right-3 cursor-pointer rounded-sm border border-stone-600 bg-stone-900 px-2 py-1 text-xs text-stone-200">
        Fit drawing
      </button>
    </div>
  );
}
