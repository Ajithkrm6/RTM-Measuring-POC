# 🎯 Roof Marking POC - Getting Started Guide

## What You Have

A fully functional POC for drawing roof layouts with points and lines. This is a solid foundation to build upon.

## How to Use the POC

### 1. **Drawing Lines**
   - Click the **📏 Draw Line** button in the left toolbar
   - Click once to set the **start point**
   - Move the mouse to preview the line
   - Click again to set the **end point**
   - The line is saved automatically!

### 2. **Viewing Your Work**
   - **Left Panel (Toolbar)**: Tools and controls
   - **Right Panel (Inspector)**: Shows all your drawn lines with coordinates
   - **Status Bar**: Shows number of lines and unsaved changes indicator (● Unsaved)

### 3. **Navigation**
   - **Zoom**: Use the zoom slider or scroll wheel
   - **Pan**: Click the **✋ Pan** tool (not fully implemented yet)

### 4. **Grid Snapping**
   - Check "Snap to Grid" to align points to a grid
   - Adjust grid size with the slider

### 5. **Undo/Redo**
   - Click **↶ Undo** and **↷ Redo** buttons
   - Full history of all your actions!

### 6. **Start Fresh**
   - Click **🗑️ New** to clear the canvas

## Project Files Overview

### Core Modules

**`src/modules/roof-marking/`** - Everything related to the roof marking feature

```
types/
  └── index.ts                  # All TypeScript interfaces
                                # Point, LineSegment, RoofDocument, etc.

geometry/
  └── index.ts                  # Helper functions for calculations
                                # Distance, snap to grid, polygon area, etc.

state/
  └── drawingStore.ts           # Zustand store (like Redux but simpler)
                                # Manages all app state

hooks/
  └── useRoofCanvas.ts          # React hook for canvas setup
                                # Handles mouse events and rendering

components/
  ├── RoofMarkingEditor.tsx      # Main layout component
  ├── RoofCanvas.tsx            # The actual drawing canvas
  ├── Toolbar.tsx               # Left panel with tools
  └── Inspector.tsx             # Right panel with info
```

## Next Features to Build

After you're satisfied with the basic POC, here's what to add:

### Phase 1: Improve Drawing
- ✅ Draw lines
- ⬜ Draw curves (Bezier)
- ⬜ Select and move points
- ⬜ Delete lines
- ⬜ Snap to existing points

### Phase 2: Create Roof Planes
- ⬜ Auto-detect closed loops
- ⬜ Create roof planes from lines
- ⬜ Calculate area and perimeter
- ⬜ Line classification (Eave, Rake, Ridge, etc.)

### Phase 3: Images & Calibration
- ⬜ Upload roof image
- ⬜ Place calibration line (known distance)
- ⬜ Auto-scale drawing
- ⬜ Image transparency control

### Phase 4: Measurements & Reporting
- ⬜ Display measurements
- ⬜ Calculate roof area
- ⬜ Export to PDF
- ⬜ Save/load documents

### Phase 5: Collaboration & Backend
- ⬜ Save to database
- ⬜ User authentication
- ⬜ Role-based permissions
- ⬜ Real-time sync (autosave)

## Code Examples

### Adding a New Tool

To add a new tool (e.g., "Freehand Drawing"):

1. **Add the tool type** in `types/index.ts`:
```typescript
export type DrawingTool = 'pointer' | 'line' | 'curve' | 'freehand' | 'text' | 'zoom' | 'pan';
```

2. **Add handler** in `hooks/useRoofCanvas.ts`:
```typescript
const handleMouseDown = (e: fabric.IEvent) => {
  // ... existing code ...
  if (store.activeTool === 'freehand') {
    // Start freehand drawing
    initFreehand(store.startPoint);
  }
};
```

3. **Add UI button** in `components/Toolbar.tsx`:
```typescript
{ id: 'freehand', label: 'Freehand', icon: '✏️' }
```

### Accessing Store Data

Anywhere in a component, use the store:

```typescript
import { useDrawingStore } from '../state/drawingStore';

function MyComponent() {
  const store = useDrawingStore();
  
  // Read state
  console.log(store.document.lines.size); // Number of lines
  
  // Modify state
  store.setActiveTool('line');
  store.setZoomLevel(1.5);
  
  // Undo/Redo
  store.undo();
  store.redo();
  
  return <div>{store.activeTool}</div>;
}
```

### Creating a New Line Programmatically

```typescript
import { LineFactory } from '../geometry';
import { useDrawingStore } from '../state/drawingStore';

const store = useDrawingStore();
const newLine = LineFactory.createLine(
  { x: 0, y: 0 },
  { x: 100, y: 100 },
  'line'
);
store.document.lines.set(newLine.id, newLine);
store.addToHistory('Added line');
```

## Debugging

### View All Store State
Open browser console and run:
```javascript
// Using Zustand devtools (if installed)
// Or directly:
const store = require('./state/drawingStore');
console.log(store.getState());
```

### Inspect Drawn Lines
In the Inspector panel on the right, you'll see:
- Total number of lines
- Coordinates of each line
- Line IDs

### Common Issues

| Issue | Solution |
|-------|----------|
| Canvas is white | Make sure to select "Line" tool first |
| Lines don't appear | Scroll the canvas or zoom to fit |
| Store not updating | Check that actions are calling `store.updateDocument()` |
| Performance slow | Disable grid, reduce zoom level |

## Deployment

When ready for production:

```bash
# Build optimized version
npm run build

# This creates a 'dist' folder with static files
# Deploy to: Netlify, Vercel, AWS S3, Azure Blob Storage, etc.
```

## Architecture Decisions Made

✅ **World Coordinates**: All geometry stored independent of screen rendering
✅ **Zustand for State**: Simple, fast, no boilerplate
✅ **Fabric.js for Canvas**: Battle-tested, good for interactive objects
✅ **Modular Structure**: Easy to add new features without touching others
✅ **Type Safety**: Full TypeScript for error prevention

## Questions?

Refer to the main `README-POC.md` for more details!
