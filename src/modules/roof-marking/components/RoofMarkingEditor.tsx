import React from 'react';
import { RoofCanvas } from './RoofCanvas';
import { Toolbar } from './Toolbar';
import { Inspector } from './Inspector';
import { ExportPanel } from './ExportPanel';
import { CalibrationDialog } from './CalibrationDialog';
import { useCalibrationStore } from '../state/calibrationStore';
import './RoofMarkingEditor.css';

export const RoofMarkingEditor: React.FC = () => {
  const calibrationStore = useCalibrationStore();
  
  return (
    <div className="roof-marking-editor">
      <div className="editor-header">
        <h1>🏠 Roof Marking Editor</h1>
        <p>Upload image → Draw lines → Export measurements</p>
      </div>
      <div className="editor-layout">
        <Toolbar />
        <RoofCanvas />
        <div className="sidebar-right">
          <Inspector />
          <ExportPanel />
        </div>
      </div>
      {calibrationStore.showCalibrationDialog && <CalibrationDialog />}
    </div>
  );
};
