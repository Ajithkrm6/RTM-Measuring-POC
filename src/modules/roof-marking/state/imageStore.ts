import { create } from 'zustand';

interface ImageState {
  // Image data
  imageData: string | null;
  imageName: string | null;
  imageWidth: number;
  imageHeight: number;
  imageOpacity: number;
  
  // Image management
  setImage: (data: string, name: string, width: number, height: number) => void;
  setImageOpacity: (opacity: number) => void;
  clearImage: () => void;
}

export const useImageStore = create<ImageState>((set) => ({
  imageData: null,
  imageName: null,
  imageWidth: 0,
  imageHeight: 0,
  imageOpacity: 0.6,
  
  setImage: (data, name, width, height) => set({
    imageData: data,
    imageName: name,
    imageWidth: width,
    imageHeight: height,
  }),
  
  setImageOpacity: (opacity) => set({
    imageOpacity: Math.max(0, Math.min(opacity, 1)),
  }),
  
  clearImage: () => set({
    imageData: null,
    imageName: null,
    imageWidth: 0,
    imageHeight: 0,
  }),
}));

