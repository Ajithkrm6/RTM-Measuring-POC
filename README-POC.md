# 🏠 Rooftop Measurement SaaS - Roof Marking POC

A proof-of-concept web-based roof marking drawing tool built with React, TypeScript, Fabric.js, and Zustand.

## Quick Start

```bash
# Install dependencies
npm install

# Start dev server
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview
```

The app runs at **http://localhost:5173/**

## Project Structure

```
src/
├── modules/roof-marking/
│   ├── types/
│   │   └── index.ts              # Core types (Point, LineSegment, RoofPlane, etc.)
│   ├── geometry/
│   │   └── index.ts              # Geometry utilities & factories
│   ├── state/
│   │   └── drawingStore.ts        # Zustand store for editor state
│   ├── hooks/
│   │   └── useRoofCanvas.ts       # Canvas initialization & event handling
│   └── components/
│       ├── RoofMarkingEditor.tsx  # Main editor container
│       ├── RoofCanvas.tsx         # Fabric.js canvas component
│       ├── Toolbar.tsx            # Drawing tools & controls
│       └── Inspector.tsx          # Document & element inspector
└── App.tsx                        # Main app entry point
```

## Features

### ✅ Current POC Features

- **Drawing Canvas**: HTML5 Canvas powered by Fabric.js
- **Line Drawing Tool**: Draw straight lines by clicking start and end points
- **Grid System**: Optional snap-to-grid with configurable grid size
- **Zoom Control**: Zoom in/out with slider or mouse wheel
- **Pan**: Move around the canvas (placeholder for implementation)
- **Undo/Redo**: Full history tracking with undo/redo support
- **Geometry Model**: World-coordinate independent drawing system
- **Live Inspector**: View document structure and drawn elements
- **Responsive UI**: Sidebar toolbar and inspector panels

### 🚀 Next Steps for Full Implementation

1. **Point Plotting**: Interactive point placement with vertex editing
2. **Curve Drawing**: Bezier curve support with control points
3. **Roof Plane Creation**: Auto-detect and create closed polygons
4. **Line Classification**: Eave, Rake, Hip, Ridge, Valley tagging
5. **Image Underlays**: Upload and calibrate reference images
6. **Measurements**: Calculate distances, areas, and angles
7. **Text Annotations**: Add labels and measurements to drawing
8. **Auto-Detection**: Line and face detection using computer vision
9. **PDF Export**: Generate professional roof reports
10. **Autosave**: Background persistence to backend

## Core Concepts

### World Coordinates vs Screen Coordinates

The geometry model stores all data in **world coordinates** (independent of zoom/pan):
- Lines, points, and planes are stored with absolute positions
- Screen coordinates are transformed for rendering
- Measurements and calculations use world coordinates
- This ensures consistency across zoom levels and devices

### Zustand Store Structure

The `useDrawingStore` manages:
- **Document**: The roof document with lines and planes
- **Tools**: Active tool, drawing state, cursor position
- **History**: Full undo/redo stack
- **View**: Zoom level, pan offset, grid settings
- **UI**: Dirty flag, snap-to-grid toggle

### Geometry Utilities

Helper functions for:
- Distance calculation
- Point snapping
- Polygon area calculation
- Point-in-polygon testing
- Angle calculation

## Keyboard Shortcuts (Planned)

- `Z` - Zoom tool
- `L` - Line tool
- `C` - Curve tool
- `P` - Pointer/Select tool
- `Ctrl+Z` - Undo
- `Ctrl+Shift+Z` - Redo
- `Delete` - Delete selected
- `Escape` - Deselect all

## API Integration (Planned)

The backend will handle:
- Case/Document persistence
- User authentication & authorization
- Tenant isolation
- Image storage (Azure Blob Storage)
- PDF generation
- Geometry computation (optional)

## Technology Stack

- **Frontend**: React 18 + TypeScript
- **Build**: Vite
- **Canvas**: Fabric.js
- **State**: Zustand
- **Testing**: Vitest + Playwright (planned)
- **Styling**: CSS Modules + vanilla CSS

## Development Notes

### Adding a New Tool

1. Add to `DrawingTool` enum in `types/index.ts`
2. Implement handler in `useRoofCanvas` hook
3. Add button in `Toolbar.tsx`
4. Update geometry model if needed

### Extending Geometry

1. Add new types to `types/index.ts`
2. Add utilities to `geometry/index.ts`
3. Update store in `state/drawingStore.ts`
4. Update canvas rendering in `useRoofCanvas`

### Performance Considerations

- Grid rendering only happens on canvas init
- Preview lines are removed during drawing
- Canvas re-renders only on geometry changes
- Pointer events are debounced for pan/zoom
- Large documents may need spatial indexing (R-tree)

## Troubleshooting

**Canvas not rendering?**
- Check browser console for errors
- Verify canvas reference is valid
- Ensure Fabric.js is loaded

**Lines not appearing?**
- Select "Line" tool from toolbar
- Click to set start point, click to set end point
- Check Inspector panel for line count

**Performance issues?**
- Reduce grid size or disable grid
- Check browser DevTools Performance tab
- Consider using requestAnimationFrame for pan/zoom

## License

MIT
