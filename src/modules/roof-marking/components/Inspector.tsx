import React, { useState } from 'react';
import { useDrawingStore } from '../state/drawingStore';
import { useCalibrationStore } from '../state/calibrationStore';
import { DrawingProperties } from './DrawingProperties';
import './Inspector.css';

export const Inspector: React.FC = () => {
  const store = useDrawingStore();
  const calibrationStore = useCalibrationStore();
  const [editMode, setEditMode] = useState(false);
  const [editedMetadata, setEditedMetadata] = useState({
    name: store.document.name || '',
    id: store.document.id || '',
    companyName: store.document.companyName || '',
    vendorName: store.document.vendorName || '',
    projectName: store.document.projectName || '',
    address: store.document.address || '',
    notes: store.document.notes || '',
  });

  const selectedLineId = store.selectedLineId;
  const selectedLine = selectedLineId ? store.document.lines[selectedLineId] : null;

  const handleMetadataChange = (field: string, value: string) => {
    setEditedMetadata(prev => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleSaveMetadata = () => {
    store.updateMetadata({
      name: editedMetadata.name,
      id: editedMetadata.id,
      companyName: editedMetadata.companyName,
      vendorName: editedMetadata.vendorName,
      projectName: editedMetadata.projectName,
      address: editedMetadata.address,
      notes: editedMetadata.notes,
    });
    setEditMode(false);
  };

  const handleEditCancel = () => {
    setEditedMetadata({
      name: store.document.name || '',
      id: store.document.id || '',
      companyName: store.document.companyName || '',
      vendorName: store.document.vendorName || '',
      projectName: store.document.projectName || '',
      address: store.document.address || '',
      notes: store.document.notes || '',
    });
    setEditMode(false);
  };

  const handleOpenCalibration = () => {
    if (!selectedLineId) {
      alert('Please select a line first');
      return;
    }
    calibrationStore.setSelectedLineForCalibration(selectedLineId);
    calibrationStore.setShowCalibrationDialog(true);
  };

  return (
    <div className="inspector">
      <div className="inspector-section">
        <div className="section-header">
          <h3>Document</h3>
          {!editMode && (
            <button 
              className="edit-toggle-btn"
              onClick={() => { handleEditCancel(); setEditMode(true); }}
              title="Edit metadata"
            >
              ✎
            </button>
          )}
        </div>

        {editMode ? (
          <div className="metadata-editor">
            <div className="form-group">
              <label htmlFor="doc-name">Name</label>
              <input
                id="doc-name"
                type="text"
                value={editedMetadata.name}
                onChange={(e) => handleMetadataChange('name', e.target.value)}
                placeholder="Enter document name"
                className="text-input-small"
              />
            </div>
            <div className="form-group">
              <label htmlFor="doc-id">ID</label>
              <input
                id="doc-id"
                type="text"
                value={editedMetadata.id}
                onChange={(e) => handleMetadataChange('id', e.target.value)}
                placeholder="Enter document ID"
                className="text-input-small mono"
              />
            </div>
            <div className="form-group">
              <label>Version:</label>
              <span className="read-only">{store.document.version}</span>
            </div>
            <div className="form-group">
              <label>Scale:</label>
              <span className="read-only">{store.document.scale}</span>
            </div>
            {store.document.imageName && (
              <div className="form-group">
                <label>Image Size:</label>
                <span className="read-only">
                  {store.document.imageWidth} × {store.document.imageHeight} px
                </span>
              </div>
            )}

            <div className="divider"></div>

            <div className="form-group">
              <label htmlFor="company-name">Company Name</label>
              <input
                id="company-name"
                type="text"
                value={editedMetadata.companyName}
                onChange={(e) => handleMetadataChange('companyName', e.target.value)}
                placeholder="Enter company name"
                className="text-input-small"
              />
            </div>

            <div className="form-group">
              <label htmlFor="vendor-name">Vendor Name</label>
              <input
                id="vendor-name"
                type="text"
                value={editedMetadata.vendorName}
                onChange={(e) => handleMetadataChange('vendorName', e.target.value)}
                placeholder="Enter vendor name"
                className="text-input-small"
              />
            </div>

            <div className="form-group">
              <label htmlFor="project-name">Project Name</label>
              <input
                id="project-name"
                type="text"
                value={editedMetadata.projectName}
                onChange={(e) => handleMetadataChange('projectName', e.target.value)}
                placeholder="Enter project name"
                className="text-input-small"
              />
            </div>

            <div className="form-group">
              <label htmlFor="address">Address</label>
              <input
                id="address"
                type="text"
                value={editedMetadata.address}
                onChange={(e) => handleMetadataChange('address', e.target.value)}
                placeholder="Enter address"
                className="text-input-small"
              />
            </div>

            <div className="form-group">
              <label htmlFor="notes">Notes</label>
              <textarea
                id="notes"
                value={editedMetadata.notes}
                onChange={(e) => handleMetadataChange('notes', e.target.value)}
                placeholder="Enter notes"
                className="text-input-small textarea-small"
                rows={3}
              />
            </div>

            <div className="editor-buttons">
              <button className="btn-save" onClick={handleSaveMetadata}>Save</button>
              <button className="btn-cancel" onClick={handleEditCancel}>Cancel</button>
            </div>
          </div>
        ) : (
          <>
            <div className="info-row">
              <label>Name:</label>
              <span>{store.document.name}</span>
            </div>
            <div className="info-row">
              <label>ID:</label>
              <span className="mono">{store.document.id}</span>
            </div>
            <div className="info-row">
              <label>Version:</label>
              <span>{store.document.version}</span>
            </div>
            <div className="info-row">
              <label>Scale:</label>
              <span>{store.document.scale}</span>
            </div>
            {store.document.imageName && (
              <div className="info-row">
                <label>Image:</label>
                <span>{store.document.imageName}</span>
              </div>
            )}
            {store.document.imageWidth && store.document.imageHeight && (
              <div className="info-row">
                <label>Image Size:</label>
                <span>{store.document.imageWidth} × {store.document.imageHeight} px</span>
              </div>
            )}

            {(store.document.companyName || store.document.vendorName || store.document.projectName || store.document.address || store.document.notes) && (
              <>
                <div className="divider"></div>
                {store.document.companyName && (
                  <div className="info-row">
                    <label>Company:</label>
                    <span>{store.document.companyName}</span>
                  </div>
                )}
                {store.document.vendorName && (
                  <div className="info-row">
                    <label>Vendor:</label>
                    <span>{store.document.vendorName}</span>
                  </div>
                )}
                {store.document.projectName && (
                  <div className="info-row">
                    <label>Project:</label>
                    <span>{store.document.projectName}</span>
                  </div>
                )}
                {store.document.address && (
                  <div className="info-row">
                    <label>Address:</label>
                    <span>{store.document.address}</span>
                  </div>
                )}
                {store.document.notes && (
                  <div className="info-row">
                    <label>Notes:</label>
                    <span className="multiline">{store.document.notes}</span>
                  </div>
                )}
              </>
            )}
          </>
        )}
      </div>

      <div className="inspector-section">
        <h3>Elements</h3>
        <div className="info-row">
          <label>Lines:</label>
          <span>{Object.keys(store.document.lines).length}</span>
        </div>
        <div className="info-row">
          <label>Planes:</label>
          <span>{Object.keys(store.document.planes).length}</span>
        </div>
      </div>

      <DrawingProperties />

      {selectedLine && (
        <div className="inspector-section">
          <div className="section-header">
            <h3>📏 Selected Line</h3>
          </div>
          <div className="info-row">
            <label>ID:</label>
            <span className="mono">{selectedLineId?.substring(0, 12)}...</span>
          </div>
          <div className="info-row">
            <label>Start:</label>
            <span className="mono">{selectedLine.start.x.toFixed(0)}, {selectedLine.start.y.toFixed(0)}</span>
          </div>
          <div className="info-row">
            <label>End:</label>
            <span className="mono">{selectedLine.end.x.toFixed(0)}, {selectedLine.end.y.toFixed(0)}</span>
          </div>
          <div className="info-row">
            <label>Length (px):</label>
            <span className="highlight mono">
              {Math.sqrt(
                Math.pow(selectedLine.end.x - selectedLine.start.x, 2) +
                Math.pow(selectedLine.end.y - selectedLine.start.y, 2)
              ).toFixed(2)}
            </span>
          </div>
          <button 
            className="btn-scale"
            onClick={handleOpenCalibration}
            title="Calibrate this line to get measurements"
          >
            ⚙️ Set Scale
          </button>
        </div>
      )}

      {store.document.calibration && (
        <div className="inspector-section">
          <h3>Active calibration</h3>
          <div className="calibration-details">
            <div>Pixels: <strong>{store.document.calibration.pixelDistance.toFixed(2)}</strong></div>
            <div>Actual: <strong>{store.document.calibration.referenceDistance}</strong> {store.document.calibration.actualUnit ?? 'pixels'}</div>
          </div>
        </div>
      )}

      <div className="inspector-section">
        <h3>Current State</h3>
        <div className="info-row">
          <label>Tool:</label>
          <span className="highlight">{store.activeTool}</span>
        </div>
        <div className="info-row">
          <label>Zoom:</label>
          <span>{(store.zoomLevel * 100).toFixed(0)}%</span>
        </div>
      </div>

    </div>
  );
};
