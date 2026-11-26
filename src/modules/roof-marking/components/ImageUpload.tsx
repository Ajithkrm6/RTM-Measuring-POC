import React, { useRef } from 'react';
import { useImageStore } from '../state/imageStore';
import { useDrawingStore } from '../state/drawingStore';
import './ImageUpload.css';

export const ImageUpload: React.FC = () => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { imageData, imageName, imageOpacity, setImage, setImageOpacity, clearImage } = useImageStore();
  const drawingStore = useDrawingStore();

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const result = event.target?.result as string;
      if (!result) return;

      // Create image to get dimensions
      const img = new Image();
      img.onload = () => {
        setImage(result, file.name, img.width, img.height);
        // Update drawing store with image metadata
        drawingStore.updateImageMetadata(file.name, img.width, img.height);
      };
      img.src = result;
    };
    reader.readAsDataURL(file);
  };

  const triggerFileInput = () => {
    fileInputRef.current?.click();
  };

  return (
    <div className="image-upload-panel">
      <div className="upload-section">
        <h3>📸 Roof Image</h3>
        
        {!imageData ? (
          <div className="upload-area">
            <button className="upload-btn" onClick={triggerFileInput}>
              <span className="upload-icon">📤</span>
              <span>Upload Image</span>
            </button>
            <p className="upload-hint">JPG, PNG, or WEBP</p>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleFileSelect}
              style={{ display: 'none' }}
            />
          </div>
        ) : (
          <div className="image-info">
            <div className="image-name">📄 {imageName}</div>
            <div className="image-controls">
              <div className="control-row">
                <label>Opacity: {(imageOpacity * 100).toFixed(0)}%</label>
                <input
                  type="range"
                  min="0"
                  max="100"
                  step="10"
                  value={imageOpacity * 100}
                  onChange={(e) => setImageOpacity(parseInt(e.target.value) / 100)}
                  className="slider"
                />
              </div>
              <div className="button-group">
                <button className="btn-secondary" onClick={triggerFileInput}>
                  🔄 Replace
                </button>
                <button className="btn-danger" onClick={clearImage}>
                  🗑️ Remove
                </button>
              </div>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleFileSelect}
              style={{ display: 'none' }}
            />
          </div>
        )}
      </div>
    </div>
  );
};
