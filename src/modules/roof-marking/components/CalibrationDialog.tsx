import React, { useState } from 'react';
import { useDrawingStore } from '../state/drawingStore';
import { useCalibrationStore, type CalibrationData } from '../state/calibrationStore';
import { mockApiService } from '../services/mockApiService';
import './CalibrationDialog.css';

export const CalibrationDialog: React.FC = () => {
  const store = useDrawingStore();
  const calibrationStore = useCalibrationStore();
  const selectedLineId = calibrationStore.selectedLineForCalibration;
  const selectedLine = selectedLineId ? store.document.lines[selectedLineId] : null;
  
  const [actualLength, setActualLength] = useState('');
  const [unit, setUnit] = useState('feet');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  if (!selectedLineId || !selectedLine) {
    return null;
  }

  // Calculate pixel length
  const pixelLength = Math.sqrt(
    Math.pow(selectedLine.end.x - selectedLine.start.x, 2) +
    Math.pow(selectedLine.end.y - selectedLine.start.y, 2)
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!actualLength || isNaN(parseFloat(actualLength))) {
      setError('Please enter a valid length');
      return;
    }

    const lengthValue = parseFloat(actualLength);
    if (lengthValue <= 0) {
      setError('Length must be greater than 0');
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      const calibrationId = `cal-${Date.now()}`;
      
      // Create calibration data
      const calibration: CalibrationData = {
        lineId: selectedLineId,
        pixelLength,
        actualLength: lengthValue,
        actualUnit: unit,
        startPoint: selectedLine.start,
        endPoint: selectedLine.end,
        timestamp: Date.now(),
        id: calibrationId,
      };

      // Send to mock API
      const response = await mockApiService.sendCalibration({
        lineId: selectedLineId,
        pixelLength,
        actualLength: lengthValue,
        actualUnit: unit,
        startPoint: selectedLine.start,
        endPoint: selectedLine.end,
        id: calibrationId,
      });

      if (response.status === 'success') {
        // Store calibration
        calibrationStore.addCalibration(calibration);
        
        setSuccess(true);
        setTimeout(() => {
          calibrationStore.setShowCalibrationDialog(false);
          calibrationStore.setSelectedLineForCalibration(undefined);
          setActualLength('');
          setUnit('feet');
          setSuccess(false);
        }, 1500);
      } else {
        setError('API Error: ' + response.message);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to calibrate');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCancel = () => {
    calibrationStore.setShowCalibrationDialog(false);
    calibrationStore.setSelectedLineForCalibration(undefined);
    setActualLength('');
    setUnit('feet');
    setError(null);
  };

  return (
    <div className="calibration-overlay">
      <div className="calibration-dialog">
        <div className="calibration-header">
          <h3>📏 Calibrate Measurement</h3>
          <button className="close-btn" onClick={handleCancel}>✕</button>
        </div>

        <div className="calibration-content">
          <div className="line-info">
            <h4>Selected Line Information</h4>
            <div className="info-row">
              <label>Line ID:</label>
              <span className="mono">{selectedLineId}</span>
            </div>
            <div className="info-row">
              <label>Start Point:</label>
              <span className="mono">
                ({selectedLine.start.x.toFixed(0)}, {selectedLine.start.y.toFixed(0)})
              </span>
            </div>
            <div className="info-row">
              <label>End Point:</label>
              <span className="mono">
                ({selectedLine.end.x.toFixed(0)}, {selectedLine.end.y.toFixed(0)})
              </span>
            </div>
            <div className="info-row">
              <label>Plotted Length (pixels):</label>
              <span className="highlight">{pixelLength.toFixed(2)} px</span>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="calibration-form">
            <div className="form-group">
              <label htmlFor="actual-length">Actual Length:</label>
              <div className="input-group">
                <input
                  id="actual-length"
                  type="number"
                  step="0.01"
                  min="0"
                  value={actualLength}
                  onChange={(e) => setActualLength(e.target.value)}
                  placeholder="Enter actual length"
                  className="length-input"
                  disabled={isSubmitting}
                />
                <select
                  value={unit}
                  onChange={(e) => setUnit(e.target.value)}
                  className="unit-select"
                  disabled={isSubmitting}
                >
                  <option value="feet">Feet</option>
                  <option value="meters">Meters</option>
                  <option value="inches">Inches</option>
                  <option value="cm">Centimeters</option>
                  <option value="pixels">Pixels</option>
                </select>
              </div>
            </div>

            {error && <div className="error-message">⚠️ {error}</div>}
            
            {success && (
              <div className="success-message">
                ✅ Calibration saved! Scale factor: {(pixelLength / parseFloat(actualLength)).toFixed(2)} px/{unit}
              </div>
            )}

            <div className="calibration-preview">
              <div className="preview-row">
                <label>Scale Factor:</label>
                <span className="highlight mono">
                  {actualLength ? (pixelLength / parseFloat(actualLength)).toFixed(4) : '—'} px/{unit}
                </span>
              </div>
              <div className="preview-row">
                <label>Conversion:</label>
                <span className="mono">
                  {actualLength ? `1 ${unit} = ${(pixelLength / parseFloat(actualLength)).toFixed(2)} px` : '—'}
                </span>
              </div>
            </div>

            <div className="form-buttons">
              <button
                type="submit"
                className="btn-calibrate"
                disabled={isSubmitting || !actualLength}
              >
                {isSubmitting ? '⏳ Processing...' : '✅ Set Calibration'}
              </button>
              <button
                type="button"
                className="btn-cancel"
                onClick={handleCancel}
                disabled={isSubmitting}
              >
                Cancel
              </button>
            </div>
          </form>
        </div>

        <div className="calibration-footer">
          <p className="info-text">
            Once calibrated, all line measurements will be automatically converted from pixels to {unit}.
          </p>
        </div>
      </div>
    </div>
  );
};
