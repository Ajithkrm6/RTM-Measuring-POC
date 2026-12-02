import { Sidebar, SidebarButton, SidebarIcon, SidebarSection, sidebarIconButtonClassName } from '../../../components/sidebar/Sidebar';
import { useDrawingStore } from '../state/drawingStore';
import { useCalibrationStore } from '../state/calibrationStore';
import { useImageStore } from '../state/imageStore';
import type { DrawingTool } from '../types';
import { ImageUpload } from './ImageUpload';
import { DrawingFiles } from './DrawingFiles';
import { PdfExport } from './PdfExport';

const viewTools: { id: DrawingTool; label: string; icon: string }[] = [
  { id: 'pointer', label: 'Select', icon: 'M5 4l5 15 2.5-6.5L19 10z' },
  { id: 'pan', label: 'Pan', icon: 'M12 3v18M3 12h18M9 6l3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3' },
  { id: 'zoom', label: 'Zoom', icon: 'M10 4a6 6 0 1 0 0 12a6 6 0 0 0 0-12zM14.5 14.5L20 20M7 10h6M10 7v6' },
];

const drawTools: { id: DrawingTool; label: string; icon: string }[] = [
  { id: 'line', label: 'Line', icon: 'M5 19L19 5M3 17h4v4H3zM17 3h4v4h-4z' },
  { id: 'polyline', label: 'Polyline', icon: 'M3 18l5-9 6 6 7-10' },
  { id: 'polygon', label: 'Polygon', icon: 'M4 17L8 4l12 5-2 12z' },
  { id: 'rectangle', label: 'Rectangle', icon: 'M4 6h16v12H4z' },
  { id: 'circle', label: 'Circle', icon: 'M12 4a8 8 0 1 0 0 16a8 8 0 0 0 0-16' },
  { id: 'arc', label: 'Arc', icon: 'M4 20A16 16 0 0 1 20 4' },
  { id: 'spline', label: 'Spline', icon: 'M3 17c3-8 6-8 9 0s6 8 9 0' },
  { id: 'text', label: 'Text', icon: 'M4 5h16M12 5v14M8 19h8' },
];

const measureTools: typeof drawTools = [
  { id: 'dimension', label: 'Dimension', icon: 'M4 5v14M20 5v14M4 12h16M8 9l-4 3 4 3M16 9l4 3-4 3' },
  { id: 'distance', label: 'Distance', icon: 'M4 18L18 4l3 3L7 21zM8 14l2 2M12 10l2 2' },
  { id: 'area', label: 'Area', icon: 'M4 4h16v16H4zM7 17l10-10M7 11l4-4M13 17l4-4' },
];

export function Toolbar() {
  const store = useDrawingStore();

  const renderTools = (tools: typeof viewTools, collapsed: boolean) =>
    tools.map((tool) => (
      <SidebarButton
        key={tool.id}
        label={tool.label}
        icon={tool.icon}
        collapsed={collapsed}
        active={store.activeTool === tool.id}
        onClick={() => store.setActiveTool(tool.id)}
      />
    ));

  return (
    <Sidebar
      label="Tools"
      actions={
        <>
          <button type="button" className={sidebarIconButtonClassName} onClick={store.undo}
            disabled={store.historyIndex === 0} title="Undo" aria-label="Undo">
            <SidebarIcon path="M9 7L5 11l4 4M5 11h9a5 5 0 0 1 0 10" />
          </button>
          <button type="button" className={sidebarIconButtonClassName} onClick={store.redo}
            disabled={store.historyIndex === store.history.length - 1} title="Redo" aria-label="Redo">
            <SidebarIcon path="M15 7l4 4-4 4M19 11h-9a5 5 0 0 0 0 10" />
          </button>
        </>
      }
    >
      {(collapsed) => (
        <>
          <SidebarSection label="Image" color="#c7c4bd" collapsed={collapsed}>
            <ImageUpload collapsed={collapsed} />
          </SidebarSection>
          <SidebarSection label="View" color="#eceae6" collapsed={collapsed}>
            {renderTools(viewTools, collapsed)}
          </SidebarSection>
          <SidebarSection label="Draw" color="#e99479" collapsed={collapsed}>
            {renderTools(drawTools, collapsed)}
          </SidebarSection>
          <SidebarSection label="Measure" color="#85d4a3" collapsed={collapsed}>
            {renderTools(measureTools, collapsed)}
            <SidebarButton label="Calibrate" icon="M4 18L18 4M8 14l2 2M12 10l2 2"
              collapsed={collapsed} disabled={!store.selectedLineId}
              title="Select a line, then set its known real-world length"
              onClick={() => {
                const calibration = useCalibrationStore.getState();
                calibration.setSelectedLineForCalibration(store.selectedLineId);
                calibration.setShowCalibrationDialog(true);
              }} />
          </SidebarSection>
          <SidebarSection label="Modify" color="#f5cb73" collapsed={collapsed}>
            {renderTools([
              { id: 'trim', label: 'Trim line', icon: 'M4 4l16 16M4 20l5-5M15 9l5-5M9 5v4H5' },
              { id: 'extend', label: 'Extend line', icon: 'M3 18L18 3M14 3h4v4M21 3v18' },
            ], collapsed)}
          </SidebarSection>
          {!collapsed && (
            <>
              <SidebarSection label="View settings" color="#c7c4bd" collapsed={false}>
                <div className="col-span-full flex flex-col gap-[7px] bg-[#2a2926] p-2 text-xs text-[#a7a39c]">
                  <label htmlFor="sidebar-zoom">Zoom: {(store.zoomLevel * 100).toFixed(0)}%</label>
                  <input id="sidebar-zoom" className="w-full accent-[#e99479] focus-visible:outline-2 focus-visible:outline-[#e8a466]" type="range" min="5" max="2000" step="5"
                    value={store.zoomLevel * 100}
                    onChange={(event) => store.setZoomLevel(Number(event.target.value) / 100)} />
                  <label className="flex items-center gap-2">
                    <input type="checkbox" checked={store.showGrid} onChange={store.toggleGrid} /> Show grid
                  </label>
                </div>
              </SidebarSection>
              <SidebarSection label="Snap" color="#c7c4bd" collapsed={false}>
                <div className="col-span-full flex flex-col gap-[7px] bg-[#2a2926] p-2 text-xs text-[#a7a39c]">
                  {([
                    ['snapEndpoints', 'Endpoints / control points'],
                    ['snapMidpoints', 'Segment midpoints'],
                    ['snapIntersections', 'Straight-edge intersections'],
                  ] as const).map(([key, label]) => (
                    <label key={key} className="flex items-center gap-2">
                      <input type="checkbox" checked={store[key]} onChange={(event) => store.setObjectSnaps(key, event.target.checked)} />
                      {label}
                    </label>
                  ))}
                  <label className="flex items-center gap-2 text-[#eceae6]">
                    <input type="checkbox" className="accent-[#e99479] focus-visible:outline-2 focus-visible:outline-[#e8a466]" checked={store.snapToGrid}
                      onChange={(event) => store.setSnapToGrid(event.target.checked)} />
                    Snap to grid
                  </label>
                  {store.snapToGrid && (
                    <>
                      <label htmlFor="sidebar-grid-size">Grid size</label>
                      <input id="sidebar-grid-size" className="w-full border border-[#3a3936] bg-[#21201e] p-1 text-[#eceae6] focus-visible:outline-2 focus-visible:outline-[#e8a466]" type="number" min="1" max="50"
                        value={store.gridSize}
                        onChange={(event) => {
                          const value = event.target.valueAsNumber;
                          if (Number.isFinite(value)) store.setGridSize(value);
                        }} />
                      <label htmlFor="sidebar-snap-tolerance">Snap tolerance: {store.snapTolerance}px</label>
                      <input id="sidebar-snap-tolerance" className="w-full accent-[#e99479] focus-visible:outline-2 focus-visible:outline-[#e8a466]" type="range" min="5" max="50"
                        value={store.snapTolerance}
                        onChange={(event) => store.setSnapTolerance(Number(event.target.value))} />
                    </>
                  )}
                </div>
              </SidebarSection>
              <SidebarSection label="Layers" color="#81b8df" collapsed={false}>
                <div className="col-span-full flex flex-col gap-2 text-xs">
                  {store.document.layers?.map((layer) => (
                    <div key={layer.id} className="flex flex-wrap items-center gap-2 rounded-sm bg-[#2a2926] p-2">
                      <label className="flex min-w-0 flex-1 items-center gap-1">
                        <input type="radio" name="active-layer" aria-label={`Draw on ${layer.name}`}
                          checked={store.activeLayerId === layer.id} onChange={() => store.setActiveLayerId(layer.id)} />
                        <span className="truncate">{layer.name}</span>
                      </label>
                      <input type="color" aria-label={`${layer.name} color`} value={layer.color}
                        className="h-6 w-6 border-0 bg-transparent" onChange={(event) => store.updateLayer(layer.id, { color: event.target.value })} />
                      <label><input type="checkbox" checked={layer.visible} onChange={(event) => store.updateLayer(layer.id, { visible: event.target.checked })} /> Show</label>
                      <label><input type="checkbox" checked={layer.locked} onChange={(event) => store.updateLayer(layer.id, { locked: event.target.checked })} /> Lock</label>
                    </div>
                  ))}
                  <SidebarButton label="Add layer" icon="M12 4v16M4 12h16" onClick={store.addLayer} />
                </div>
              </SidebarSection>
              <SidebarSection label="File" color="#c7c4bd" collapsed={false}>
                <DrawingFiles />
                <PdfExport />
                <SidebarButton label="New" icon="M5 4h10l4 4v12H5zM15 4v5h5M8 14h8M12 10v8"
                  onClick={() => {
                    if (store.isDirty && !window.confirm('Start a new drawing? Unsaved changes will be lost.')) return;
                    store.reset();
                    useImageStore.getState().clearImage();
                    useCalibrationStore.getState().clearCalibrations();
                  }} />
              </SidebarSection>
              <div className="mx-3 mt-2 flex flex-wrap gap-x-3 gap-y-1 border-t border-[#3a3936] pt-3 text-xs text-[#a7a39c]">
                <span>Lines: {Object.keys(store.document.lines).length}</span>
                <span>Zoom: {(store.zoomLevel * 100).toFixed(0)}%</span>
                {store.isDirty && <span className="text-[#e99479]">Unsaved</span>}
              </div>
            </>
          )}
        </>
      )}
    </Sidebar>
  );
}
