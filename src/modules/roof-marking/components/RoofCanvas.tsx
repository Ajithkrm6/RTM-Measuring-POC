import React, { useRef, useEffect, useLayoutEffect, useState } from 'react';
import { useDrawingStore } from '../state/drawingStore';
import { useImageStore } from '../state/imageStore';
import { useCanvasRenderer } from '../hooks/useCanvasRenderer';
import { GeometryUtils, LineFactory } from '../geometry';
import './RoofCanvas.css';

export const RoofCanvas: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [canvasSize, setCanvasSize] = useState({ width: 800, height: 600 });
  const store = useDrawingStore();
  const imageStore = useImageStore();
  // Handle container resize with ResizeObserver
  useEffect(() => {
    if (!containerRef.current) return;

    const observer = new ResizeObserver(() => {
      if (containerRef.current) {
        setCanvasSize({
          width: containerRef.current.clientWidth,
          height: containerRef.current.clientHeight,
        });
      }
    });

    observer.observe(containerRef.current);
    
    // Set initial size
    if (containerRef.current) {
      setCanvasSize({
        width: containerRef.current.clientWidth,
        height: containerRef.current.clientHeight,
      });
    }

    return () => observer.disconnect();
  }, []);

  const { render } = useCanvasRenderer(canvasRef, {
    width: canvasSize.width,
    height: canvasSize.height,
    gridSize: store.gridSize,
    backgroundColor: '#ffffff',
    gridColor: '#e0e0e0',
    lineColor: '#0033cc',
    lineWidth: 4,
    zoomLevel: store.zoomLevel,
    panOffset: store.panOffset,
    backgroundImage: imageStore.imageData || undefined,
    imageOpacity: imageStore.imageOpacity,
  });

  // Attach mouse event listeners directly to canvas
  useLayoutEffect(() => {
    if (!containerRef.current || !canvasRef.current) return;

    const canvas = canvasRef.current;
    
    let panStartX = 0;
    let panStartY = 0;
    let isPanning = false;

    const handleCanvasMouseDown = (e: MouseEvent) => {
      const s = useDrawingStore.getState();
      
      // If Pan tool is active, start panning
      if (s.activeTool === 'pan') {
        isPanning = true;
        panStartX = e.clientX;
        panStartY = e.clientY;
        return;
      }

      const rect = canvas.getBoundingClientRect();
      const pointer = {
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
      };
      
      const point = {
        x: pointer.x / s.zoomLevel - s.panOffset.x,
        y: pointer.y / s.zoomLevel - s.panOffset.y,
      };

      // Handle pointer (selection) tool
      if (s.activeTool === 'pointer') {
        const clickedLineId = GeometryUtils.findLineAtPoint(point, s.document.lines as any, 12);
        
        if (clickedLineId) {
          const clickedLine = s.document.lines[clickedLineId];
          const vertex = GeometryUtils.findVertexAtPoint(point, clickedLine, 12) || undefined;
          
          s.setSelectedLineId(clickedLineId);
          s.setSelectedVertex(vertex);
          s.setIsDragging(true);
          s.setStartPoint(point);
        } else {
          s.setSelectedLineId(undefined);
          s.setSelectedVertex(undefined);
        }
        return;
      }
      
      s.setIsDrawing(true);
      s.setStartPoint(point);
      s.setCurrentPoint(point);
    };

    const handleCanvasMouseMove = (e: MouseEvent) => {
      const s = useDrawingStore.getState();
      
      if (isPanning && s.activeTool === 'pan') {
        const deltaX = e.clientX - panStartX;
        const deltaY = e.clientY - panStartY;
        
        s.setPanOffset({
          x: s.panOffset.x + deltaX / s.zoomLevel,
          y: s.panOffset.y + deltaY / s.zoomLevel,
        });
        
        panStartX = e.clientX;
        panStartY = e.clientY;
        return;
      }

      const rect = canvas.getBoundingClientRect();
      const pointer = {
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
      };

      const point = {
        x: pointer.x / s.zoomLevel - s.panOffset.x,
        y: pointer.y / s.zoomLevel - s.panOffset.y,
      };

      // Handle dragging selected line/vertex
      if (s.activeTool === 'pointer' && s.isDragging && s.selectedLineId && s.startPoint) {
        const selectedLine = s.document.lines[s.selectedLineId];
        if (selectedLine) {
          const deltaX = point.x - s.startPoint.x;
          const deltaY = point.y - s.startPoint.y;

          if (s.selectedVertex) {
            const updates = s.selectedVertex === 'start'
              ? { start: { x: selectedLine.start.x + deltaX, y: selectedLine.start.y + deltaY } }
              : { end: { x: selectedLine.end.x + deltaX, y: selectedLine.end.y + deltaY } };
            s.updateLine(s.selectedLineId, updates);
          } else {
            s.updateLine(s.selectedLineId, {
              start: { x: selectedLine.start.x + deltaX, y: selectedLine.start.y + deltaY },
              end: { x: selectedLine.end.x + deltaX, y: selectedLine.end.y + deltaY },
            });
          }

          s.setStartPoint(point);
        }
        return;
      }

      // Handle drawing
      if (!s.isDrawing) return;

      if (s.snapToGrid) {
        const snapped = GeometryUtils.snapPoint(
          point,
          s.document.lines as any,
          s.gridSize,
          s.snapTolerance,
          true
        );
        s.setCurrentPoint(snapped);
      } else {
        s.setCurrentPoint(point);
      }
    };

    const handleCanvasMouseUp = () => {
      const s = useDrawingStore.getState();
      isPanning = false;
      s.setIsDragging(false);
      
      if (!s.isDrawing || !s.startPoint || !s.currentPoint) {
        s.setIsDrawing(false);
        return;
      }

      if (s.activeTool === 'line') {
        const line = LineFactory.createLine(s.startPoint, s.currentPoint, 'line');
        s.addLine(line);
        s.addToHistory('Added line');
      }

      s.setIsDrawing(false);
      s.setStartPoint(undefined);
      s.setCurrentPoint(undefined);
    };

    const handleCanvasMouseLeave = () => {
      const s = useDrawingStore.getState();
      isPanning = false;
      if (s.isDrawing) {
        s.setIsDrawing(false);
        s.setStartPoint(undefined);
        s.setCurrentPoint(undefined);
      }
      s.setIsDragging(false);
    };

    // Attach listeners to canvas only
    canvas.addEventListener('mousedown', handleCanvasMouseDown);
    canvas.addEventListener('mousemove', handleCanvasMouseMove);
    canvas.addEventListener('mouseup', handleCanvasMouseUp);
    canvas.addEventListener('mouseleave', handleCanvasMouseLeave);

    return () => {
      canvas.removeEventListener('mousedown', handleCanvasMouseDown);
      canvas.removeEventListener('mousemove', handleCanvasMouseMove);
      canvas.removeEventListener('mouseup', handleCanvasMouseUp);
      canvas.removeEventListener('mouseleave', handleCanvasMouseLeave);
    };
  }, []);

  // Handle zoom with mouse wheel (Ctrl/Cmd required to prevent accidental zoom)
  useEffect(() => {
    if (!canvasRef.current) return;

    const handleWheel = (e: WheelEvent) => {
      if (!canvasRef.current?.contains(e.target as Node)) return;
      
      // Only zoom with Ctrl (Windows/Linux) or Cmd (Mac)
      if (!e.ctrlKey && !e.metaKey) return;
      
      e.preventDefault();
      
      // Get mouse position relative to canvas
      const rect = canvasRef.current.getBoundingClientRect();
      const mouseX = e.clientX - rect.left;
      const mouseY = e.clientY - rect.top;
      
      const s = useDrawingStore.getState();
      const oldZoom = s.zoomLevel;
      const delta = e.deltaY > 0 ? 0.9 : 1.1;
      const newZoom = Math.max(0.1, Math.min(5, oldZoom * delta)); // Clamp zoom between 0.1x and 5x
      
      // Calculate new pan offset to keep zoom centered on mouse cursor
      const zoomChange = newZoom / oldZoom;
      const panX = s.panOffset.x - (mouseX / oldZoom) * (1 - 1 / zoomChange);
      const panY = s.panOffset.y - (mouseY / oldZoom) * (1 - 1 / zoomChange);
      
      s.setZoomLevel(newZoom);
      s.setPanOffset({ x: panX, y: panY });
    };

    canvasRef.current.addEventListener('wheel', handleWheel, { passive: false });
    return () => canvasRef.current?.removeEventListener('wheel', handleWheel);
  }, []);

  // Render continuously on animation frame for smooth updates
  useEffect(() => {
    let animationFrameId: number;
    
    const renderFrame = () => {
      const drawing = useDrawingStore.getState();
      const image = useImageStore.getState();
      const lineIds = Object.keys(drawing.document.lines);
      const lines = lineIds.map((id) => ({
        start: drawing.document.lines[id].start,
        end: drawing.document.lines[id].end,
      }));

      // Prepare snap indicator if currently drawing
      const snapIndicator = drawing.isDrawing && drawing.currentPoint ? drawing.currentPoint : undefined;

      // Prepare preview line if drawing
      const previewLine = drawing.isDrawing && drawing.startPoint && drawing.currentPoint
        ? { start: drawing.startPoint, end: drawing.currentPoint }
        : undefined;

      render(
        lines,
        drawing.gridSize,
        snapIndicator,
        previewLine,
        drawing.zoomLevel,
        drawing.panOffset,
        drawing.selectedLineId,
        lineIds,
        image.imageData || undefined,
        image.imageOpacity
      );

      animationFrameId = requestAnimationFrame(renderFrame);
    };

    animationFrameId = requestAnimationFrame(renderFrame);
    return () => cancelAnimationFrame(animationFrameId);
  }, [render]);

  // Get cursor class based on active tool
  const getCursorClass = (): string => {
    switch (store.activeTool) {
      case 'line':
      case 'curve':
      case 'text':
        return 'cursor-crosshair';
      case 'pointer':
        return 'cursor-pointer';
      case 'pan':
        return 'cursor-grab';
      case 'zoom':
        return 'cursor-zoom-in';
      default:
        return 'cursor-crosshair';
    }
  };

  return (
    <div className="roof-canvas-container" ref={containerRef}>
      <canvas ref={canvasRef} className={`roof-canvas ${getCursorClass()}`} />
    </div>
  );
};
