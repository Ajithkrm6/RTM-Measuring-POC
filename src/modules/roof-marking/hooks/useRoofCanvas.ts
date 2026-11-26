import { useEffect, useRef } from 'react';
import { Canvas, Line } from 'fabric';
import type { Point } from '../types';

interface CanvasConfig {
  width: number;
  height: number;
  gridSize?: number;
  snapToGrid?: boolean;
}

export const useRoofCanvas = (canvasRef: React.RefObject<HTMLCanvasElement | null>, config: CanvasConfig) => {
  const fabricCanvasRef = useRef<Canvas | null>(null);

  // Initialize Fabric canvas
  useEffect(() => {
    if (!canvasRef || !canvasRef.current) {
      return;
    }

    // Dispose old canvas if size changed
    if (fabricCanvasRef.current) {
      try {
        fabricCanvasRef.current.dispose();
      } catch (e) {
        //ignore
      }
      fabricCanvasRef.current = null;
    }

    try {
      const fabricCanvas = new Canvas(canvasRef.current, {
        width: config.width,
        height: config.height,
        backgroundColor: '#ffffff',
        selection: false,
        preserveObjectStacking: true,
        enableRetinaScaling: false,
      });

      fabricCanvasRef.current = fabricCanvas;
      drawGrid(fabricCanvas, config.gridSize || 20);
      fabricCanvas.renderAll();
    } catch (error) {
      console.error('Failed to initialize Fabric canvas:', error);
    }
  }, [config.width, config.height]);

  return fabricCanvasRef;
};

// Helper functions - exported for use in components
export function renderCanvas(canvas: Canvas | null, lines: Record<string, any>) {
  if (!canvas) return;
  
  // Remove all user-drawn lines (keep grid)
  const objectsToRemove: any[] = [];
  canvas.forEachObject((obj) => {
    if ((obj as any).isUserLine) {
      objectsToRemove.push(obj);
    }
  });
  
  objectsToRemove.forEach(obj => canvas.remove(obj));
  
  // Add all current lines
  Object.entries(lines).forEach(([, line]) => {
    addLineToCanvas(canvas, line);
  });
  
  canvas.renderAll();
}

function drawGrid(canvas: Canvas, gridSize: number) {
  const { width, height } = canvas;
  const color = '#e0e0e0';

  for (let i = 0; i < width; i += gridSize) {
    canvas.add(
      new Line([i, 0, i, height], {
        stroke: color,
        strokeWidth: 0.5,
        selectable: false,
        evented: false,
      })
    );
  }

  for (let i = 0; i < height; i += gridSize) {
    canvas.add(
      new Line([0, i, width, i], {
        stroke: color,
        strokeWidth: 0.5,
        selectable: false,
        evented: false,
      })
    );
  }
}

function addLineToCanvas(canvas: Canvas, line: { start: Point; end: Point }) {
  const fabricLine = new Line([line.start.x, line.start.y, line.end.x, line.end.y], {
    stroke: '#FF0000',  // RED for testing
    strokeWidth: 5,  // Thicker for visibility
    selectable: true,
    evented: true,
  });
  (fabricLine as any).isUserLine = true;

  canvas.add(fabricLine);
}

export function drawPreviewLine(canvas: Canvas, start: Point, end: Point) {
  // Remove previous preview
  canvas.forEachObject((obj) => {
    if ((obj as any).isPreview) {
      canvas.remove(obj);
    }
  });

  const previewLine = new Line([start.x, start.y, end.x, end.y], {
    stroke: '#90caf9',
    strokeWidth: 1,
    strokeDasharray: [5, 5],
    selectable: false,
    evented: false,
  });
  (previewLine as any).isPreview = true;

  canvas.add(previewLine);
  canvas.renderAll();
}

