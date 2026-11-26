import React from 'react';
import { useDrawingStore } from '../state/drawingStore';
import type { DrawingTool } from '../types';
import './Toolbar.css';

export const Toolbar: React.FC = () => {
  const store = useDrawingStore();

  const tools: { id: DrawingTool; label: string; icon: string }[] = [
    { id: 'pointer', label: 'Select', icon: '🖱️' },
    { id: 'line', label: 'Draw Line', icon: '📏' },
    { id: 'curve', label: 'Draw Curve', icon: '〰️' },
    { id: 'text', label: 'Add Text', icon: '📝' },
    { id: 'zoom', label: 'Zoom', icon: '🔍' },
    { id: 'pan', label: 'Pan', icon: '✋' },
  ];

  return (
    <div className="toolbar">
      <div className="tool-group">
        <h3>Drawing Tools</h3>
        {tools.map((tool) => (
          <button
            key={tool.id}
            className={`tool-btn ${store.activeTool === tool.id ? 'active' : ''}`}
            onClick={() => store.setActiveTool(tool.id)}
            title={tool.label}
          >
            <span className="tool-icon">{tool.icon}</span>
            <span className="tool-label">{tool.label}</span>
          </button>
        ))}
      </div>

      <div className="tool-group">
        <h3>View</h3>
        <div className="control-row">
          <label>Zoom: {(store.zoomLevel * 100).toFixed(0)}%</label>
          <input
            type="range"
            min="10"
            max="500"
            step="10"
            value={store.zoomLevel * 100}
            onChange={(e) => store.setZoomLevel(parseInt(e.target.value) / 100)}
            className="slider"
          />
        </div>
      </div>

      <div className="tool-group">
        <h3>Options</h3>
        <label className="checkbox">
          <input
            type="checkbox"
            checked={store.snapToGrid}
            onChange={(e) => store.setSnapToGrid(e.target.checked)}
          />
          Snap to Grid
        </label>
        {store.snapToGrid && (
          <>
            <div className="control-row">
              <label>Grid Size:</label>
              <input
                type="number"
                min="1"
                max="50"
                value={store.gridSize}
                onChange={(e) => store.setGridSize(parseInt(e.target.value))}
                className="input-small"
              />
            </div>
            <div className="control-row">
              <label>Snap Tolerance: {store.snapTolerance}px</label>
              <input
                type="range"
                min="5"
                max="50"
                value={store.snapTolerance}
                onChange={(e) => store.setSnapTolerance(parseInt(e.target.value))}
                className="slider"
                title="Distance to snap to endpoints (pixels)"
              />
            </div>
          </>
        )}
      </div>

      <div className="tool-group">
        <h3>Edit</h3>
        <button
          className="tool-btn"
          onClick={() => store.undo()}
          disabled={store.historyIndex === 0}
          title="Undo"
        >
          ↶ Undo
        </button>
        <button
          className="tool-btn"
          onClick={() => store.redo()}
          disabled={store.historyIndex === store.history.length - 1}
          title="Redo"
        >
          ↷ Redo
        </button>
      </div>

      <div className="tool-group">
        <h3>File</h3>
        <button className="tool-btn" onClick={() => store.reset()}>
          🗑️ New
        </button>
      </div>

      <div className="stats">
        <p>Lines: {Object.keys(store.document.lines).length}</p>
        <p>Zoom: {(store.zoomLevel * 100).toFixed(0)}%</p>
        {store.isDirty && <p className="dirty">● Unsaved</p>}
      </div>
    </div>
  );
};
