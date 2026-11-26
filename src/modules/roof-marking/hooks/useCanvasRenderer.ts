import { useEffect, useRef, useCallback } from 'react';
import type { Point } from '../types';

interface RendererConfig {
  width: number;
  height: number;
  gridSize?: number;
  backgroundColor?: string;
  gridColor?: string;
  lineColor?: string;
  lineWidth?: number;
  zoomLevel?: number;
  panOffset?: { x: number; y: number };
  backgroundImage?: string;
  imageOpacity?: number;
}

interface LineData {
  start: Point;
  end: Point;
}

export const useCanvasRenderer = (
  canvasRef: React.RefObject<HTMLCanvasElement | null>,
  config: RendererConfig
) => {
  const ctxRef = useRef<CanvasRenderingContext2D | null>(null);
  const imageRef = useRef<HTMLImageElement | null>(null);
  const imageBoundsRef = useRef<{ x: number; y: number; width: number; height: number } | null>(null);
  const lastImageSrcRef = useRef<string>('');
  const dpiRef = useRef<number>(1);

  // Initialize canvas context
  useEffect(() => {
    if (!canvasRef.current) return;

    const canvas = canvasRef.current;
    
    // Get DPI for crisp rendering
    const dpi = window.devicePixelRatio || 1;
    dpiRef.current = dpi;
    
    // Set canvas size with DPI consideration
    canvas.width = config.width * dpi;
    canvas.height = config.height * dpi;
    
    // Set CSS size to actual display size
    canvas.style.width = `${config.width}px`;
    canvas.style.height = `${config.height}px`;

    const ctx = canvas.getContext('2d', { willReadFrequently: false });
    if (!ctx) {
      console.error('Failed to get canvas context');
      return;
    }

    // Scale context for DPI
    ctx.scale(dpi, dpi);
    ctxRef.current = ctx;
  }, [config.width, config.height]);

  // Preload background image to avoid async loading during render
  useEffect(() => {
    if (!config.backgroundImage) {
      imageRef.current = null;
      imageBoundsRef.current = null;
      lastImageSrcRef.current = '';
      return;
    }

    if (config.backgroundImage === lastImageSrcRef.current && imageRef.current) {
      return;
    }

    const img = new Image();
    
    img.onload = () => {
      imageRef.current = img;
      imageBoundsRef.current = null;
      lastImageSrcRef.current = config.backgroundImage || '';
    };
    img.onerror = () => {
      console.error('Failed to load background image');
      imageRef.current = null;
    };
    
    // Set src to trigger loading
    img.src = config.backgroundImage;
    
    return () => {
      // Cleanup if effect is called again
      img.onload = null;
      img.onerror = null;
    };
  }, [config.backgroundImage]);

  const render = useCallback((
    lines: LineData[],
    gridSize: number = 20,
    snapIndicator?: { x: number; y: number },
    previewLine?: { start: { x: number; y: number }; end: { x: number; y: number } },
    zoomLevel: number = 1,
    panOffset: { x: number; y: number } = { x: 0, y: 0 },
    selectedLineId?: string,
    lineIds?: string[],
    _backgroundImage?: string,
    imageOpacity?: number
  ) => {
    const ctx = ctxRef.current;
    if (!ctx || !canvasRef.current) return;

    const width = canvasRef.current.width / dpiRef.current;
    const height = canvasRef.current.height / dpiRef.current;

    // Clear canvas
    ctx.fillStyle = config.backgroundColor || '#ffffff';
    ctx.fillRect(0, 0, width, height);

    // Save canvas state before applying transform
    ctx.save();
    
    ctx.scale(zoomLevel, zoomLevel);
    ctx.translate(panOffset.x, panOffset.y);

    // Draw background image with zoom transformation
    if (imageRef.current && imageOpacity !== undefined && imageOpacity > 0) {
      ctx.globalAlpha = imageOpacity;
      const img = imageRef.current;
      
      // Fit once in document space; resizing must not move the image under existing lines.
      if (!imageBoundsRef.current) {
        const scale = Math.min(width / img.width, height / img.height);
        const scaledWidth = img.width * scale;
        const scaledHeight = img.height * scale;
        imageBoundsRef.current = {
          x: (width - scaledWidth) / 2,
          y: (height - scaledHeight) / 2,
          width: scaledWidth,
          height: scaledHeight,
        };
      }
      const bounds = imageBoundsRef.current;
      ctx.drawImage(img, bounds.x, bounds.y, bounds.width, bounds.height);
      ctx.globalAlpha = 1.0;
    }

    // Draw grid with consistent appearance
    ctx.strokeStyle = config.gridColor || '#e0e0e0';
    ctx.lineWidth = 0.5 / zoomLevel;
    
    const startX = -panOffset.x + Math.floor(panOffset.x / gridSize) * gridSize;
    const startY = -panOffset.y + Math.floor(panOffset.y / gridSize) * gridSize;

    // Vertical lines
    for (let x = startX; x < width; x += gridSize) {
      ctx.beginPath();
      ctx.moveTo(x, -panOffset.y);
      ctx.lineTo(x, height - panOffset.y);
      ctx.stroke();
    }

    // Horizontal lines
    for (let y = startY; y < height; y += gridSize) {
      ctx.beginPath();
      ctx.moveTo(-panOffset.x, y);
      ctx.lineTo(width - panOffset.x, y);
      ctx.stroke();
    }

    // Draw lines
    ctx.strokeStyle = config.lineColor || '#0033cc';
    ctx.lineWidth = (config.lineWidth || 4) / zoomLevel;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    lines.forEach((line, index) => {
      const lineId = lineIds?.[index];
      
      // Highlight selected line
      if (lineId === selectedLineId) {
        ctx.strokeStyle = '#FF6B6B';
        ctx.lineWidth = (6) / zoomLevel;
      } else {
        ctx.strokeStyle = config.lineColor || '#0033cc';
        ctx.lineWidth = (config.lineWidth || 4) / zoomLevel;
      }

      ctx.beginPath();
      ctx.moveTo(line.start.x, line.start.y);
      ctx.lineTo(line.end.x, line.end.y);
      ctx.stroke();
    });

    // Draw preview line while dragging
    if (previewLine) {
      ctx.strokeStyle = '#999999';
      ctx.lineWidth = (2) / zoomLevel;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.moveTo(previewLine.start.x, previewLine.start.y);
      ctx.lineTo(previewLine.end.x, previewLine.end.y);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Draw snap indicator (small circle at snap point)
    if (snapIndicator) {
      ctx.fillStyle = '#FF6B6B';
      ctx.beginPath();
      ctx.arc(snapIndicator.x, snapIndicator.y, 6 / zoomLevel, 0, Math.PI * 2);
      ctx.fill();

      // Draw crosshair for endpoint snap
      ctx.strokeStyle = '#FF6B6B';
      ctx.lineWidth = 1 / zoomLevel;
      ctx.beginPath();
      ctx.moveTo(snapIndicator.x - 12 / zoomLevel, snapIndicator.y);
      ctx.lineTo(snapIndicator.x + 12 / zoomLevel, snapIndicator.y);
      ctx.moveTo(snapIndicator.x, snapIndicator.y - 12 / zoomLevel);
      ctx.lineTo(snapIndicator.x, snapIndicator.y + 12 / zoomLevel);
      ctx.stroke();
    }

    // Draw line endpoints as small circles for visual feedback
    lines.forEach((line, index) => {
      const lineId = lineIds?.[index];
      const isSelected = lineId === selectedLineId;
      
      // Draw larger circles if selected
      const radius = isSelected ? (6 / zoomLevel) : (3 / zoomLevel);
      const color = isSelected ? '#FF6B6B' : '#0033cc';
      
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(line.start.x, line.start.y, radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(line.end.x, line.end.y, radius, 0, Math.PI * 2);
      ctx.fill();
    });

    // Restore canvas state
    ctx.restore();
  }, [config.backgroundColor, config.gridColor, config.lineColor, config.lineWidth]);

  return { render };
};
