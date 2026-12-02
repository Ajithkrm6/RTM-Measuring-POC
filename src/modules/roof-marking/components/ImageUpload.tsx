import { useEffect, useId, useRef, useState, type ChangeEvent } from 'react';
import { SidebarButton } from '../../../components/sidebar/Sidebar';
import { useImageStore } from '../state/imageStore';
import { useDrawingStore } from '../state/drawingStore';
import { useCalibrationStore } from '../state/calibrationStore';

export function ImageUpload({ collapsed = false }: { collapsed?: boolean }) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const loadIdRef = useRef(0);
  const opacityId = useId();
  const [error, setError] = useState<string | null>(null);
  const { imageData, imageName, imageOpacity, imageVisible, setImage, setImageOpacity, clearImage, toggleImageVisibility } = useImageStore();
  const updateImageMetadata = useDrawingStore((state) => state.updateImageMetadata);
  const updateDocument = useDrawingStore((state) => state.updateDocument);

  useEffect(() => () => {
    loadIdRef.current += 1;
  }, []);

  const handleFileSelect = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    const currentDocument = useDrawingStore.getState().document;
    const hasDrawing = Object.keys(currentDocument.lines).length + Object.keys(currentDocument.planes).length
      + Object.keys(currentDocument.entities ?? {}).length > 0;
    if (hasDrawing && !window.confirm('Changing the reference image starts a new drawing and clears its calibration. Continue?')) return;
    setError(null);
    const loadId = ++loadIdRef.current;

    const reader = new FileReader();
    reader.onerror = () => {
      if (loadId === loadIdRef.current) setError('Could not read the selected image.');
    };
    reader.onload = () => {
      if (loadId !== loadIdRef.current) return;
      if (typeof reader.result !== 'string') {
        setError('Could not read the selected image.');
        return;
      }
      const data = reader.result;
      const image = new Image();
      image.onload = () => {
        if (loadId !== loadIdRef.current) return;
        const drawing = useDrawingStore.getState();
        drawing.setDocument({
          ...drawing.document, lines: {}, planes: {}, entities: {}, calibration: undefined, scale: 1,
          imageName: file.name, imageWidth: image.width, imageHeight: image.height,
        });
        useCalibrationStore.getState().clearCalibrations();
        setImage(data, file.name, image.width, image.height);
        updateImageMetadata(file.name, image.width, image.height);
      };
      image.onerror = () => {
        if (loadId === loadIdRef.current) setError('Could not load the selected image.');
      };
      image.src = data;
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className={collapsed ? 'flex min-w-0 gap-1 md:flex-col' : 'col-span-full min-w-0'}>
      <SidebarButton
        label={imageData ? 'Replace image' : 'Upload image'}
        icon="M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M15 8h.01"
        collapsed={collapsed}
        onClick={() => fileInputRef.current?.click()}
      />
      {imageData && <SidebarButton
        label={imageVisible ? 'Hide image' : 'Show image'}
        icon={imageVisible ? 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6' : 'M3 3l18 18M10 5a12 12 0 0 1 12 7s-2 4-6 6M6 6a20 20 0 0 0-4 6s4 7 10 7h2'}
        collapsed={collapsed}
        active={!imageVisible}
        title={imageVisible ? 'Hide background image without changing the drawing' : 'Show background image'}
        onClick={toggleImageVisibility}
      />}
      <input ref={fileInputRef} type="file" accept="image/jpeg,image/png,image/webp"
        onChange={handleFileSelect} className="hidden" tabIndex={-1} aria-hidden="true" />
      {error && <p className="mx-0.5 mt-[7px] max-w-40 break-words text-xs text-[#f07a6e]" role="alert">{error}</p>}
      {!collapsed && imageData && (
        <div className="mt-1 flex flex-col gap-2 bg-[#2a2926] p-2 text-xs text-[#a7a39c]">
          <span className="truncate text-[#eceae6]" title={imageName ?? undefined}>{imageName}</span>
          <label htmlFor={opacityId}>Opacity: {(imageOpacity * 100).toFixed(0)}%</label>
          <input id={opacityId} className="w-full accent-[#e99479] focus-visible:outline-2 focus-visible:outline-[#e8a466]" type="range" min="0" max="100" step="10"
            value={imageOpacity * 100}
            onChange={(event) => setImageOpacity(Number(event.target.value) / 100)} />
          <button type="button" className="cursor-pointer self-start border-0 bg-transparent py-0.5 text-xs text-[#f07a6e] focus-visible:outline-2 focus-visible:outline-[#e8a466]" onClick={() => {
            loadIdRef.current += 1;
            setError(null);
            clearImage();
            updateDocument({ imageName: undefined, imageWidth: undefined, imageHeight: undefined });
          }}>
            Remove image
          </button>
        </div>
      )}
      {!collapsed && !imageData && <p className="mx-0.5 mt-[7px] text-[11px] text-[#a7a39c]">JPG, PNG or WebP</p>}
    </div>
  );
}
