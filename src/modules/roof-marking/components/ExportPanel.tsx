import React, { useState } from 'react';
import { useDrawingStore } from '../state/drawingStore';
import { useImageStore } from '../state/imageStore';
import { useMeasurementStore } from '../state/measurementStore';
import './ExportPanel.css';

export const ExportPanel: React.FC = () => {
  const drawingStore = useDrawingStore();
  const imageStore = useImageStore();
  const measurementStore = useMeasurementStore();
  const [apiEndpoint, setApiEndpoint] = useState('http://localhost:3000/api/measurements');
  const [showSuccess, setShowSuccess] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');

  const lineCount = Object.keys(drawingStore.document.lines).length;
  const canExport = lineCount > 0 && imageStore.imageName;

  const handleExport = async () => {
    if (!canExport) return;

    try {
      const measurementData = measurementStore.prepareMeasurementData(
        imageStore.imageName || 'unknown',
        drawingStore.document.lines,
        drawingStore.document.scale,
        drawingStore.document.calibration,
        drawingStore.document.companyName || '',
        drawingStore.document.vendorName || '',
        drawingStore.document.projectName || '',
        drawingStore.document.address || '',
        drawingStore.document.imageWidth,
        drawingStore.document.imageHeight
      );

      const result = await measurementStore.exportMeasurements(
        measurementData,
        apiEndpoint
      );

      setSuccessMessage(`✓ Exported ${lineCount} line(s) successfully!`);
      setShowSuccess(true);
      setTimeout(() => setShowSuccess(false), 3000);
      
      console.log('Export result:', result);
    } catch (error) {
      console.error('Export failed:', error);
    }
  };

  const handleDownloadJSON = () => {
    if (!canExport) return;

    const measurementData = measurementStore.prepareMeasurementData(
      imageStore.imageName || 'unknown',
      drawingStore.document.lines,
      drawingStore.document.scale,
      drawingStore.document.calibration,
      drawingStore.document.companyName || '',
      drawingStore.document.vendorName || '',
      drawingStore.document.projectName || '',
      drawingStore.document.address || '',
      drawingStore.document.imageWidth,
      drawingStore.document.imageHeight
    );

    const dataStr = JSON.stringify(measurementData, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `measurements_${Date.now()}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="export-panel">
      <div className="export-section">
        <h3>📤 Export Measurements</h3>

        <div className="stats-grid">
          <div className="stat">
            <span className="stat-label">Lines</span>
            <span className="stat-value">{lineCount}</span>
          </div>
          <div className="stat">
            <span className="stat-label">Image</span>
            <span className="stat-value">{imageStore.imageName ? '✓' : '✗'}</span>
          </div>
          <div className="stat">
            <span className="stat-label">Status</span>
            <span className={`stat-value ${canExport ? 'ready' : 'waiting'}`}>
              {canExport ? 'Ready' : 'Waiting'}
            </span>
          </div>
        </div>

        {measurementStore.exportError && (
          <div className="error-message">
            ⚠️ {measurementStore.exportError}
          </div>
        )}

        {showSuccess && (
          <div className="success-message">
            {successMessage}
          </div>
        )}

        <div className="endpoint-config">
          <label>API Endpoint</label>
          <input
            type="text"
            value={apiEndpoint}
            onChange={(e) => setApiEndpoint(e.target.value)}
            placeholder="http://localhost:3000/api/measurements"
            className="endpoint-input"
          />
        </div>

        <div className="export-buttons">
          <button
            className="btn-primary"
            onClick={handleExport}
            disabled={!canExport || measurementStore.isExporting}
          >
            {measurementStore.isExporting ? '⏳ Sending...' : '🚀 Send to Backend'}
          </button>
          <button
            className="btn-secondary"
            onClick={handleDownloadJSON}
            disabled={!canExport}
          >
            💾 Download JSON
          </button>
        </div>

        <div className="export-info">
          <p><strong>How to use:</strong></p>
          <ul>
            <li>Upload a roof image</li>
            <li>Edit document metadata (click ✎ icon in sidebar)</li>
            <li>Draw lines to mark roof edges</li>
            <li>Click "Send to Backend" to export measurements</li>
            <li>Or "Download JSON" to save locally</li>
          </ul>
        </div>
      </div>
    </div>
  );
};

