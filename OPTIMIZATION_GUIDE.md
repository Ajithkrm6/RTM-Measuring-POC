# Optimized Roof Measurement Workflow

## Overview

The application now provides a complete, optimized workflow for roof measurements:

1. **Upload Image** → Automatic Canvas Loading
2. **Draw Lines** → Plot roof edges on the image
3. **Export Measurements** → Send to backend for precise calculations

## Key Features & Optimizations

### 1. **Image Upload Component** (`ImageUpload.tsx`)
- **Instant Preview**: Uploaded images are automatically displayed in the canvas
- **Opacity Control**: Adjust image transparency to focus on drawings (0-100%)
- **Image Replacement**: Easily swap images without resetting work
- **Supported Formats**: JPG, PNG, WEBP

**Location**: Top-left sidebar panel

### 2. **Enhanced Canvas Rendering**
- **Background Image Display**: Image appears behind the grid and lines
- **Smart Layering**: 
  - White background
  - Semi-transparent image overlay
  - Grid lines
  - User-drawn lines on top
- **Responsive Scaling**: Images scale to fit canvas while maintaining aspect ratio

**Configuration**:
```typescript
// In RoofCanvas.tsx
{
  backgroundImage: imageStore.imageData || undefined,
  imageOpacity: imageStore.imageOpacity,
}
```

### 3. **Measurement Export (`ExportPanel.tsx`)**
- **Real-time Status**: Shows line count and image status
- **API Endpoint Configuration**: Change backend URL dynamically
- **Multiple Export Options**:
  - 🚀 **Send to Backend**: POST measurements to your API
  - 💾 **Download JSON**: Save locally for offline use
- **Error Handling**: Clear error messages if export fails
- **Success Feedback**: Visual confirmation when export succeeds

**Location**: Bottom-right sidebar panel

### 4. **State Management**

#### Drawing Store (`drawingStore.ts`)
```typescript
- document.lines: All drawn line segments
- document.scale: Measurement scale
- document.calibration: Reference measurements
```

#### Image Store (`imageStore.ts`)
```typescript
- imageData: Base64-encoded image
- imageName: Original filename
- imageWidth/Height: Original dimensions
- imageOpacity: Display opacity
```

#### Measurement Store (`measurementStore.ts`)
```typescript
- prepareMeasurementData(): Format data for export
- exportMeasurements(): Send to backend API
- Tracks export status and errors
```

## Workflow Steps

### Step 1: Upload Image
```
1. Click "📤 Upload Image" button
2. Select JPG, PNG, or WEBP file
3. Image appears as background in canvas automatically
4. Adjust opacity with slider if needed
```

### Step 2: Draw Roof Measurements
```
1. Click "📏 Draw Line" in toolbar
2. Click to start point on roof edge
3. Click to end point
4. Line appears as blue on the image
5. Repeat for all roof edges
```

### Step 3: Manage Drawings
```
- Select Tool (🖱️): Click lines to select/move them
- Pan Tool (✋): Hold to drag canvas around
- Zoom: Use mouse wheel or zoom slider
- Snap to Grid: Enable for precise alignment
- Undo/Redo: Track all changes
```

### Step 4: Export Measurements
```
1. Verify line count in stats
2. Configure API endpoint (optional):
   - Default: http://localhost:3000/api/measurements
   - Change to your backend URL
3. Click "🚀 Send to Backend"
   - Sends: Image filename, all lines, scale, calibration
   - Receives: Processing result from backend
4. Or click "💾 Download JSON" to save locally
```

## API Integration

### Expected Backend Endpoint

**POST** `/api/measurements`

**Request Body**:
```json
{
  "id": "measurement_1234567890",
  "imageName": "roof_photo.jpg",
  "timestamp": 1234567890,
  "lines": [
    {
      "id": "line_001",
      "start": { "x": 100, "y": 200 },
      "end": { "x": 300, "y": 150 },
      "type": "line",
      "classification": null
    },
    // ... more lines
  ],
  "scale": 1,
  "calibration": {
    "referenceDistance": 10,
    "pixelDistance": 100
  }
}
```

**Response Example**:
```json
{
  "id": "measurement_1234567890",
  "status": "processed",
  "measurements": {
    "totalRoofArea": 1500,
    "lineSegments": [
      {
        "lineId": "line_001",
        "length": 282.8,
        "angle": 45,
        "classification": "ridge"
      }
    ]
  }
}
```

## UI Layout

### Desktop (1024px+)
```
┌─────────────────────────────────────────────────────┐
│                    Header                            │
├──────────┬────────────────────────────┬──────────────┤
│          │                            │              │
│ Sidebar  │                            │   Sidebar    │
│ Left     │      Canvas                │   Right      │
│          │      (Main Area)           │              │
│ Image    │                            │ Inspector    │
│ Upload   │                            │ Export       │
│ Toolbar  │                            │              │
│          │                            │              │
└──────────┴────────────────────────────┴──────────────┘
```

### Mobile/Tablet
Responsive layout stacks vertically with scrollable sections

## Performance Optimizations

### 1. **Efficient Rendering**
- Canvas-based rendering (not DOM elements)
- Batch updates on user interaction
- Debounced resize handling

### 2. **Memory Management**
- Base64 image encoding for in-memory storage
- Efficient line data structure
- Zustand for minimal re-renders

### 3. **Zoom & Pan**
- Hardware-accelerated transformations
- Smooth mouse wheel zooming
- Instant pan tool for large images

### 4. **Smart Snapping**
- Grid snapping for alignment
- Endpoint snapping to existing lines
- Configurable tolerance settings

## Code Architecture

```
src/modules/roof-marking/
├── components/
│   ├── RoofMarkingEditor.tsx      # Main layout
│   ├── RoofCanvas.tsx             # Canvas component
│   ├── Toolbar.tsx                # Drawing tools
│   ├── Inspector.tsx              # Line details
│   ├── ImageUpload.tsx            # NEW: Image upload
│   ├── ExportPanel.tsx            # NEW: Export panel
│   └── *.css                      # Styles
├── state/
│   ├── drawingStore.ts            # Drawing state
│   ├── imageStore.ts              # NEW: Image state
│   └── measurementStore.ts        # NEW: Measurement export
├── hooks/
│   ├── useCanvasRenderer.ts       # Canvas rendering
│   └── useRoofCanvas.ts           # Canvas interaction
├── geometry/
│   └── index.ts                   # Geometry utilities
└── types/
    └── index.ts                   # TypeScript types
```

## Configuration

### Image Upload Settings
```typescript
// In ImageUpload.tsx
accept="image/jpeg,image/png,image/webp"  // Supported formats
imageOpacity: 0.6  // Default opacity
```

### Canvas Settings
```typescript
// In RoofCanvas.tsx
gridSize: 20                    // Grid spacing
lineColor: '#0033cc'           // Line color
lineWidth: 4                   // Line thickness
backgroundColor: '#ffffff'    // Canvas background
gridColor: '#e0e0e0'          // Grid color
zoomLevel: 0.1 - 5.0          // Zoom range
```

### API Configuration
```typescript
// In ExportPanel.tsx
// Change default endpoint:
const apiEndpoint = 'http://localhost:3000/api/measurements';
```

## Browser Compatibility

- ✅ Chrome 90+
- ✅ Firefox 88+
- ✅ Safari 14+
- ✅ Edge 90+

Requires:
- HTML5 Canvas API
- ES2020 JavaScript
- Base64 encoding support

## Development

### Run Development Server
```bash
npm run dev
```

### Build for Production
```bash
npm run build
```

### Format Code
```bash
npm run lint
```

## Troubleshooting

### Image Not Appearing
1. Check image upload was successful (filename shows in panel)
2. Verify image opacity is > 0%
3. Clear canvas zoom to default (100%)
4. Try a different image format

### Lines Not Drawing
1. Ensure "📏 Draw Line" tool is selected
2. Check that canvas is focused (click on it)
3. Try clicking the canvas first to focus it
4. Verify no other tool is active

### Export Failing
1. Verify backend server is running
2. Check API endpoint URL is correct
3. Ensure at least one line is drawn
4. Check browser console for error details
5. Verify CORS is configured on backend

### Performance Issues
1. Reduce number of drawn lines
2. Decrease zoom level
3. Close other browser tabs
4. Disable snap-to-grid if not needed
5. Use a smaller image file

## Future Enhancements

- [ ] Automatic roof edge detection (ML)
- [ ] Measurement units (feet, meters, pixels)
- [ ] Area calculation visualization
- [ ] Multiple image support
- [ ] Collaboration/sharing features
- [ ] Mobile app version
- [ ] 3D visualization preview
