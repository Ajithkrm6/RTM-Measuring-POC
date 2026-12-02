import React, { useState } from 'react';
import { useDrawingStore } from '../state/drawingStore';
import { useImageStore } from '../state/imageStore';
import { prepareMeasurementData, useMeasurementStore } from '../state/measurementStore';
import { drawingObjects } from '../geometry/document';
import { downloadFile } from '../geometry/project-file';
import './ExportPanel.css';

export const ExportPanel: React.FC = () => {
  const drawingStore = useDrawingStore();
  const imageStore = useImageStore();
  const measurementStore = useMeasurementStore();
  const [apiEndpoint, setApiEndpoint] = useState('http://localhost:3000/api/measurements');
  const [showSuccess, setShowSuccess] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');

  const objectCount = drawingObjects(drawingStore.document).length;
  const canExport = objectCount > 0;

  const handleExport = async () => {
    if (!canExport) return;

    try {
      const measurementData = prepareMeasurementData(drawingStore.document);

      const result = await measurementStore.exportMeasurements(
        measurementData,
        apiEndpoint
      );

      setSuccessMessage(`Exported ${measurementData.objects.length} object(s) successfully!`);
      setShowSuccess(true);
      setTimeout(() => setShowSuccess(false), 3000);
      
      console.log('Export result:', result);
    } catch (error) {
      console.error('Export failed:', error);
    }
  };

  const handleDownloadJSON = () => {
    if (!canExport) return;

    const measurementData = prepareMeasurementData(drawingStore.document);

    downloadFile(`measurements_${Date.now()}.json`, JSON.stringify(measurementData, null, 2), 'application/json');
  };

  return (
    <div className="export-panel">
      <div className="export-section">
        <h3>📤 Export Measurements</h3>

        <div className="stats-grid">
          <div className="stat">
            <span className="stat-label">Objects</span>
            <span className="stat-value">{objectCount}</span>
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
            <li>Draw roof edges and closed roof boundaries</li>
            <li>Select a reference line and calibrate it for real-world lengths and areas</li>
            <li>Click "Send to Backend" to export measurements</li>
            <li>Download JSON saves a measurement report; use Save project for an editable drawing with its image</li>
          </ul>
        </div>
      </div>
    </div>
  );
};

