import { useEffect, useRef, useState } from 'react';
import { SidebarButton } from '../../../components/sidebar/Sidebar';
import { downloadFile, parseProject, serializeProject } from '../geometry/project-file';
import { useDrawingStore } from '../state/drawingStore';
import { useCalibrationStore } from '../state/calibrationStore';
import { useImageStore } from '../state/imageStore';

export function DrawingFiles() {
  const inputRef = useRef<HTMLInputElement>(null);
  const loadIdRef = useRef(0);
  const [error, setError] = useState('');
  useEffect(() => () => { loadIdRef.current += 1; }, []);
  return (
    <div className="col-span-full grid grid-cols-2 gap-1">
      <SidebarButton label="Save project" icon="M5 4h14v16H5zM8 4v6h8V4M8 20v-6h8v6" onClick={() => {
        const image = useImageStore.getState();
        downloadFile('roof-project.json', serializeProject(useDrawingStore.getState().document,
          image.imageData ? { data: image.imageData, name: image.imageName ?? 'image', width: image.imageWidth, height: image.imageHeight } : undefined),
        'application/json');
        useDrawingStore.getState().setIsDirty(false);
      }} />
      <SidebarButton label="Open project" icon="M3 7h7l2 3h9l-3 10H3z" onClick={() => inputRef.current?.click()} />
      <input ref={inputRef} className="hidden" type="file" accept=".json,application/json" aria-label="Open CAD project"
        onChange={async (event) => {
          const file = event.target.files?.[0];
          event.target.value = '';
          if (!file) return;
          const loadId = ++loadIdRef.current;
          setError('');
          try {
            const project = parseProject(await file.text());
            if (project.image) {
              const { data, width, height } = project.image;
              await new Promise<void>((resolve, reject) => {
                const image = new Image();
                image.onload = () => image.naturalWidth === width && image.naturalHeight === height
                  ? resolve() : reject(new Error('Project image dimensions do not match its saved coordinates.'));
                image.onerror = () => reject(new Error('The saved project image could not be decoded.'));
                image.src = data;
              });
            }
            if (loadId !== loadIdRef.current) return;
            if (useDrawingStore.getState().isDirty && !window.confirm('Open this project and discard unsaved changes?')) return;
            useCalibrationStore.getState().clearCalibrations();
            if (project.image) {
              const { data, name, width, height } = project.image;
              useImageStore.getState().setImage(data, name, width, height);
            } else useImageStore.getState().clearImage();
            useDrawingStore.getState().setDocument(project.document);
          } catch (error) {
            if (loadId === loadIdRef.current) setError(error instanceof Error ? error.message : 'The project could not be opened.');
          }
        }} />
      {error && <p role="alert" className="col-span-full text-xs text-red-300">{error}</p>}
    </div>
  );
}
