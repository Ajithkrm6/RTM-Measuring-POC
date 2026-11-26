# Architecture & Design Document - Roof Marking POC

## Overview

This POC implements a web-based roof drawing tool with a focus on:
- **Geometry Independence**: World coordinates separated from screen rendering
- **State Management**: Centralized Zustand store for all application state
- **Extensibility**: Modular architecture for adding new drawing tools
- **Type Safety**: Full TypeScript coverage

## Data Flow Diagram

```
┌─────────────────────────────────────────────────────────────┐
│                     React Components                        │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐      │
│  │   Toolbar    │  │  RoofCanvas  │  │  Inspector   │      │
│  └──────┬───────┘  └──────┬───────┘  └──────┬───────┘      │
│         │                 │                 │               │
└─────────┼─────────────────┼─────────────────┼───────────────┘
          │                 │                 │
          └────────┬────────┴────────┬────────┘
                   │                 │
          ┌────────▼─────────────────▼──────────┐
          │    Zustand Store (drawingStore)     │
          │  ┌──────────────────────────────┐   │
          │  │  Document (lines, planes)    │   │
          │  ├──────────────────────────────┤   │
          │  │  Tool State (active tool)    │   │
          │  ├──────────────────────────────┤   │
          │  │  View State (zoom, pan)      │   │
          │  ├──────────────────────────────┤   │
          │  │  History (undo/redo stack)   │   │
          │  └──────────────────────────────┘   │
          └────────┬─────────────────────────────┘
                   │
          ┌────────▼──────────────┐
          │  Geometry Utils       │
          │  & Factories          │
          │                       │
          │  • Distance calc      │
          │  • Snap to grid       │
          │  • Point in polygon   │
          │  • LineFactory        │
          │  • PlaneFactory       │
          └───────────────────────┘
                   │
          ┌────────▼──────────────────────┐
          │  Fabric.js Canvas             │
          │                               │
          │  • Grid rendering             │
          │  • Line visualization         │
          │  • Event handling             │
          │  • Transformation             │
          └───────────────────────────────┘
```

## Module Structure

### 1. Types Module (`types/index.ts`)

Defines all TypeScript interfaces and enums:

```typescript
// Core geometry types
Point                 // { x, y } coordinates
LineSegment          // Start, end, type, classification
RoofPlane            // Vertices, lines, area
RoofDocument         // Collection of lines and planes

// Tool types
DrawingTool          // 'pointer' | 'line' | 'curve' | etc.
ToolState            // Active tool, drawing flag
LineClassification   // EAVE, RAKE, HIP, RIDGE, etc.

// State types
HistoryEntry         // For undo/redo
```

**Dependencies**: None (pure types)

### 2. Geometry Module (`geometry/index.ts`)

Utilities and factories for geometry operations:

```
GeometryUtils
├── distance()           // Calculate distance between points
├── isNearPoint()        // Check proximity (for snapping)
├── midpoint()           // Find midpoint
├── angle()              // Calculate angle
├── snapToGrid()         // Snap point to grid
├── isPointInPolygon()   // Ray casting algorithm
└── polygonArea()        // Shoelace formula

RoofDocumentFactory
├── createNew()          // Create blank document
└── clone()              // Deep copy for undo/redo

LineFactory
└── createLine()         // Create line segment with ID

PlaneFactory
└── createPlane()        // Create roof plane with vertices
```

**Dependencies**: `types/`

### 3. State Module (`state/drawingStore.ts`)

Zustand store managing all application state:

```
State Sections:
├── Document State
│   ├── document: RoofDocument
│   ├── setDocument()
│   └── updateDocument()
│
├── Tool State
│   ├── activeTool: DrawingTool
│   ├── setActiveTool()
│   ├── isDrawing: boolean
│   └── setIsDrawing()
│
├── Drawing State
│   ├── startPoint, currentPoint
│   ├── setStartPoint(), setCurrentPoint()
│
├── History
│   ├── history: HistoryEntry[]
│   ├── historyIndex: number
│   ├── addToHistory()
│   ├── undo()
│   └── redo()
│
├── View State
│   ├── zoomLevel, panOffset
│   ├── setZoomLevel(), setPanOffset()
│   ├── isDirty
│   └── setIsDirty()
│
└── Settings
    ├── snapToGrid, gridSize
    ├── setSnapToGrid(), setGridSize()
    └── reset()
```

**Pattern**: Zustand with side effects free (no async operations in store)

**Dependencies**: `types/`, `geometry/`

### 4. Hooks Module (`hooks/useRoofCanvas.ts`)

Custom React hook for canvas initialization and event handling:

```
useRoofCanvas(canvasRef, config)
│
├── Initialize Fabric.js canvas
│
├── Event Handlers
│   ├── mouse:down → start drawing
│   ├── mouse:move → update preview
│   └── mouse:up → save geometry
│
├── Render Methods
│   ├── drawGrid()
│   ├── addLineToCanvas()
│   └── drawPreviewLine()
│
└── Returns
    └── { canvas, getCanvasPoint() }
```

**Coordinate Transformation**:
```
Canvas Coords → World Coords
x_world = (x_canvas / zoomLevel) - panOffset.x
y_world = (y_canvas / zoomLevel) - panOffset.y

World Coords → Canvas Coords
x_canvas = (x_world + panOffset.x) * zoomLevel
y_canvas = (y_world + panOffset.y) * zoomLevel
```

**Dependencies**: `types/`, `state/`, `geometry/`

### 5. Components Module (`components/`)

Presentation layer - React components:

#### RoofMarkingEditor.tsx
- Main layout container
- Three-column layout: Toolbar | Canvas | Inspector

#### RoofCanvas.tsx
- Canvas element wrapper
- Responds to state changes
- Handles resize and zoom

#### Toolbar.tsx
- Tool selection buttons
- Zoom and grid controls
- Undo/Redo buttons
- Settings toggles
- File operations

#### Inspector.tsx
- Document info display
- Element listing
- Cursor position
- State debugging

**Dependencies**: `state/`, `hooks/`, `types/`

## State Management Flow

### Drawing a Line (Example)

1. **User clicks Toolbar → "Draw Line"**
   ```
   Toolbar.tsx → store.setActiveTool('line')
   ```

2. **User clicks Canvas (start point)**
   ```
   RoofCanvas.tsx (mouse:down event)
   → getCanvasPoint() → convert to world coords
   → store.setIsDrawing(true)
   → store.setStartPoint(point)
   ```

3. **User moves mouse (preview)**
   ```
   RoofCanvas.tsx (mouse:move event)
   → store.setCurrentPoint(point)
   → drawPreviewLine() → visual feedback
   ```

4. **User clicks Canvas (end point)**
   ```
   RoofCanvas.tsx (mouse:up event)
   → LineFactory.createLine(startPoint, endPoint)
   → store.document.lines.set(line.id, line)
   → store.updateDocument() → mark dirty
   → store.addToHistory('Added line')
   → addLineToCanvas() → render
   ```

5. **Components re-render** (Zustand subscriptions)
   ```
   Toolbar: Line count updates
   Inspector: New line appears in list
   ```

## Rendering Architecture

### Grid Rendering
- Called once on canvas init
- Creates Fabric.Line objects for each grid line
- Set as non-selectable/non-evented for performance

### Line Rendering
- Each LineSegment → Fabric.Line object
- Added to canvas when created
- Can be made selectable for future editing

### Preview Line
- Temporary preview while drawing
- Removed before final line added
- Uses dashed stroke for visual distinction

### Re-rendering Strategy
```
State Change → Component Re-render
       ↓
useRoofCanvas Hook Detects Change
       ↓
Fabric.js canvas.clear() + redraw all lines
       ↓
canvas.renderAll() → visual update
```

## Extensibility Points

### Adding a New Tool

1. **Add type**:
   ```typescript
   // types/index.ts
   type DrawingTool = '...' | 'new-tool'
   ```

2. **Add handler**:
   ```typescript
   // hooks/useRoofCanvas.ts
   if (store.activeTool === 'new-tool') {
     handleNewToolMouseDown();
   }
   ```

3. **Update store** (if needed):
   ```typescript
   // state/drawingStore.ts
   // Add new fields to track tool state
   ```

4. **Add UI button**:
   ```typescript
   // components/Toolbar.tsx
   { id: 'new-tool', label: 'New Tool', icon: '🆕' }
   ```

### Adding a New Element Type

1. **Add interface**:
   ```typescript
   // types/index.ts
   interface NewElement { ... }
   ```

2. **Add to document**:
   ```typescript
   // types/index.ts
   RoofDocument {
     elements: Map<string, NewElement>
   }
   ```

3. **Add factory**:
   ```typescript
   // geometry/index.ts
   class NewElementFactory { ... }
   ```

4. **Update rendering**:
   ```typescript
   // hooks/useRoofCanvas.ts
   // Add addNewElementToCanvas() method
   ```

## Performance Considerations

### Current Optimizations
- Grid rendered once (static)
- Preview line removed after draw (no accumulation)
- Canvas rendering only on geometry changes
- Fabric.js object caching

### Future Optimizations
- Spatial indexing (R-tree) for large documents
- Viewport culling (only render visible elements)
- Debounced pan/zoom events
- Web Workers for geometry calculations
- Virtual scrolling for element list

### Known Bottlenecks
- Complete canvas redraw on each change (OK for POC)
- No lazy loading for large images
- All lines kept in memory

## Testing Strategy

### Unit Tests (Planned)
- Geometry utilities
- Factory methods
- Store actions

### Integration Tests (Planned)
- Canvas event handling
- Drawing workflow
- Undo/redo functionality

### E2E Tests (Planned)
- Complete drawing session
- Multi-user scenarios
- Image upload and calibration

## Security Considerations

### Current (POC - Not Secure)
- No authentication
- All data in client memory
- No validation

### Future (Production)
- Backend API validation
- User authentication/authorization
- Tenant isolation
- Secure file storage (Azure Blob)
- Rate limiting
- Input sanitization

## Browser Compatibility

- Chrome 90+
- Firefox 88+
- Safari 14+
- Edge 90+

Fabric.js handles canvas compatibility internally.

## Next Architecture Phases

### Phase 2: Collaborative Editing
- WebSocket for real-time sync
- Operational Transformation for conflict resolution
- Presence indicators

### Phase 3: Mobile Optimization
- Touch event handling
- Gesture support (pinch zoom)
- Mobile-specific UI
- Responsive canvas sizing

### Phase 4: Advanced Features
- Layer management
- Grouping/organization
- Keyboard shortcuts
- Custom brush patterns
- Color themes

## References

- [Fabric.js Documentation](http://fabricjs.com/)
- [Zustand Documentation](https://github.com/pmndrs/zustand)
- [React TypeScript Cheatsheet](https://react-typescript-cheatsheet.netlify.app/)
- [Canvas Coordinate Systems](https://developer.mozilla.org/en-US/docs/Web/API/Canvas_API)
