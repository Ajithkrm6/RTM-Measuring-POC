# 🔧 Testing & Troubleshooting Guide

## 🎯 Recent Fixes (Current Session)

### ✅ Fix 1: Immediate Image Loading
- **Issue:** Image only appeared after selecting draw tool and clicking canvas
- **Solution:** Implemented continuous animation frame rendering (60fps)
- **Status:** FIXED - Image now loads immediately
- **File:** `src/modules/roof-marking/components/RoofCanvas.tsx`

### ✅ Fix 2: Calibration Dialog Rendering  
- **Issue:** Calibration dialog component was created but never rendered on screen
- **Solution:** Imported CalibrationDialog in RoofMarkingEditor and conditionally rendered
- **Status:** FIXED - Dialog now appears when "Set Scale" is clicked
- **File:** `src/modules/roof-marking/components/RoofMarkingEditor.tsx`

### ✅ Fix 3: Image Preload Optimization
- **Issue:** Image loading had async timing issues causing delays
- **Solution:** Improved image preload logic in useCanvasRenderer hook
- **Status:** FIXED - Better loading performance
- **File:** `src/modules/roof-marking/hooks/useCanvasRenderer.ts`

---

## Quick Test Checklist

Before deploying or showing to others, run through this checklist:

### ✅ Basic Functionality

```
□ App loads without errors
  → Open DevTools (F12), check Console tab
  → Should show no red errors

□ UI renders correctly
  → Toolbar visible on left (250px)
  → Canvas in center (responsive)
  → Inspector visible on right (280px)
  → Header with title

□ Drawing lines works
  → Click "📏 Draw Line" in toolbar
  → Click canvas to set start point
  → Move mouse (should see dashed line preview)
  → Click again to set end point
  → Line appears permanently
  → Inspector shows line count increased

□ Multiple lines
  → Draw 5-10 different lines
  → All lines should be visible
  → Each line shown in Inspector
  → No performance issues

□ Zoom works
  → Use slider in toolbar "Zoom: 100%"
  → Or scroll mouse wheel
  → Canvas should zoom in/out
  → Lines scale proportionally

□ Grid snap works
  → Check "Snap to Grid" option
  → Set grid to 20 pixels
  → Draw a line
  → End points should align to grid
  → Uncheck and draw again - should be free

□ Undo/Redo works
  → Draw a line
  → Click "↶ Undo" button
  → Line should disappear
  → Click "↷ Redo" button
  → Line should reappear

□ New project works
  → Draw some lines
  → Click "🗑️ New" button
  → Canvas should clear
  → Line count should be 0
  → Confirm in Inspector

□ Inspector updates live
  → While drawing, watch Inspector
  → Cursor position should update
  → Active tool should match selected tool
  → Line list should show all drawn lines
```

### 🖱️ User Interaction Tests

```
□ Tool switching
  → Click each tool button
  → Button should highlight in blue
  → store.activeTool should change
  → Cursor appearance may change

□ Keyboard shortcuts (if implemented)
  → L key → Line tool
  → Z key → Zoom tool
  → Ctrl+Z → Undo
  → Ctrl+Shift+Z → Redo

□ Canvas responsiveness
  → Resize browser window
  → Canvas should resize
  → Lines should remain visible
  → No layout breaking

□ Edge cases
  → Draw line at (0,0)
  → Draw line at negative coords
  → Draw very long line (edge to edge)
  → Draw very short line (< 1 pixel)
  → All should work without crashing
```

### 📊 Data Integrity Tests

```
□ Geometry calculations
  → Draw line from (0,0) to (100,100)
  → Check Inspector: coordinates match
  → Distance should be √(100²+100²) ≈ 141.42

□ Snap to grid (with grid=10)
  → Draw from (5,5) with snap ON
  → Should snap to (10,10)
  → Draw from (5,5) with snap OFF
  → Should be exactly (5,5)

□ Store state consistency
  → Open DevTools Console
  → Type: window.__STORE__.getState()
  → Should show full store state
  → document.lines.size should match Inspector count

□ History integrity
  → Draw 10 lines
  → Undo 5 times
  → Redo 3 times
  → Document should be in consistent state
  → No duplicate lines
  → No lost lines
```

## Common Issues & Solutions

### ❌ "Canvas is white / nothing shows up"

**Symptoms:**
- App loads, canvas is white
- Toolbar works but canvas empty
- No errors in console

**Causes & Solutions:**
```
1. Grid might be drawing but no lines added
   → Solution: Select "Line" tool and draw
   
2. Canvas size is 0
   → Solution: Check browser DevTools > Elements > canvas
   → Should have width="800" height="600"
   → If 0, parent container might not have size
   
3. Fabric.js didn't initialize
   → Solution: Check console for Fabric errors
   → Verify fabric package installed: npm list fabric
   
4. Canvas reference not found
   → Solution: Check useRoofCanvas hook
   → canvasRef.current should not be null
```

**Debug Steps:**
```javascript
// In browser console
1. Check canvas element exists:
   document.querySelector('canvas')

2. Check Fabric canvas initialized:
   window.__CANVAS__  // if exported

3. Check store state:
   window.__STORE__.getState()

4. Manually render test line:
   canvas = new fabric.Canvas('canvas-id');
   canvas.add(new fabric.Line([0,0,100,100], {stroke: 'red'}));
   canvas.renderAll();
```

### ❌ "Lines disappear after drawing"

**Symptoms:**
- Line appears briefly, then vanishes
- Inspector shows line was created
- Canvas is blank

**Causes:**
```
1. Canvas being cleared on every render
   → Solution: Check useEffect dependencies
   → Should only clear when needed

2. Line z-index issue (rendered behind grid)
   → Solution: Render lines after grid
   
3. Fabric.js object not added to canvas
   → Solution: Verify addLineToCanvas() is called
```

**Debug:**
```javascript
// Before/after drawing
canvas.forEachObject((obj) => console.log(obj));
// Should include your line
```

### ❌ "Coordinates are wrong / off by a lot"

**Symptoms:**
- You click at (100, 100) but line appears at (500, 500)
- Coordinates don't match mouse position

**Causes:**
```
1. Zoom/pan transformation incorrect
   → Check: getCanvasPoint() calculation
   → Verify: zoomLevel and panOffset values

2. Canvas positioned off-screen
   → Solution: Check canvas CSS margins/padding
   
3. Canvas not positioned at (0, 0) in viewport
   → Solution: Use getBoundingClientRect()
```

**Fix:**
```typescript
// In useRoofCanvas
const getCanvasPoint = (canvasPoint: { x: number; y: number }): Point => {
  const rect = canvasRef.current?.getBoundingClientRect();
  return {
    x: (canvasPoint.x - rect.left) / store.zoomLevel - store.panOffset.x,
    y: (canvasPoint.y - rect.top) / store.zoomLevel - store.panOffset.y,
  };
};
```

### ❌ "Undo/Redo doesn't work or has bugs"

**Symptoms:**
- Undo button is always disabled
- Redo shows wrong state
- Can't undo after drawing

**Causes:**
```
1. addToHistory() not called
   → Solution: Check mouse:up handler calls addToHistory()

2. History index not reset after new action
   → Solution: Verify addToHistory() slices off future branch

3. History entries not deep-cloned
   → Solution: Check RoofDocumentFactory.clone()
```

**Debug:**
```javascript
// In console
const state = window.__STORE__.getState();
console.log('History length:', state.history.length);
console.log('Current index:', state.historyIndex);
console.log('Can undo:', state.historyIndex > 0);
console.log('Can redo:', state.historyIndex < state.history.length - 1);
```

### ❌ "Performance is slow / laggy"

**Symptoms:**
- Drawing feels sluggish
- Zoom is slow
- Inspector is not updating smoothly

**Causes & Solutions:**
```
1. Too many objects on canvas
   → Solution: Implement viewport culling
   → Don't render lines outside visible area

2. Canvas re-rendering too often
   → Solution: Use useCallback and useMemo
   → Reduce effect dependencies

3. Grid has too many lines
   → Solution: Increase gridSize
   → Or implement grid as pattern instead of objects

4. Inspector rendering all lines in long list
   → Solution: Virtual scrolling or pagination
   → Only render visible lines in list
```

**Profiling:**
```javascript
// In DevTools Performance tab
1. Start recording
2. Draw a few lines
3. Stop recording
4. Look for long frames (>16ms)
5. Identify slowest components
```

## Manual Testing Scenarios

### Scenario 1: Simple Drawing Session
```
1. Load app
2. Select Line tool
3. Draw 3 lines forming a triangle
4. Verify all 3 visible and in Inspector
5. Undo 1 line
6. Verify only 2 lines remain
7. Redo
8. Verify all 3 back
9. Zoom to 200%
10. Verify lines still visible and proportional
11. New document
12. Verify all cleared

Expected: All steps succeed without errors
```

### Scenario 2: Grid Snap Test
```
1. Check "Snap to Grid"
2. Set grid to 25px
3. Draw line from (7, 13) to (48, 92)
4. Check Inspector coordinates
5. Should see: (0, 0) to (50, 100) [snapped to grid]
6. Uncheck "Snap to Grid"
7. Draw another line from (7, 13)
8. Should see: exactly (7, 13)

Expected: Grid snap working, coordinates exact when off
```

### Scenario 3: Large Document
```
1. Manually add 100 lines programmatically:
   for (let i = 0; i < 100; i++) {
     const line = LineFactory.createLine(
       { x: i * 10, y: i * 10 },
       { x: i * 10 + 50, y: i * 10 + 50 }
     );
     store.document.lines.set(line.id, line);
   }
   store.updateDocument();

2. Measure performance
   → Should still be interactive
   → Zoom/pan should be smooth
   → Inspector scrollable with 100 items
   → No lag on drawing new lines

Expected: No significant slowdown
```

### Scenario 4: Stress Test Undo/Redo
```
1. Draw 20 lines
2. Undo all 20 times
3. Redo all 20 times
4. Draw 5 more lines
5. Undo to first state
6. Verify no duplicate lines
7. Verify state consistency

Expected: Full history maintained, no corruption
```

## Browser Testing

### Desktop Browsers (Primary)
```
Chrome 90+
  □ Canvas rendering
  □ Mouse events
  □ Zoom/scroll wheel
  □ DevTools debugging
  
Firefox 88+
  □ Same as Chrome
  □ May have different DevTools behavior
  
Safari 14+
  □ Canvas rendering
  □ Touch events (if testing on Mac)
  □ CSS compatibility
  
Edge 90+
  □ Chromium-based, similar to Chrome
```

### Mobile Testing (Future)
```
iOS Safari
  □ Touch drawing
  □ Pinch zoom
  □ Mobile viewport
  
Android Chrome
  □ Touch drawing
  □ Performance
  □ Responsive layout
```

## Automated Testing (Future)

```typescript
// Example unit test
import { describe, it, expect } from 'vitest';
import { GeometryUtils } from '../geometry';

describe('GeometryUtils', () => {
  it('should calculate distance correctly', () => {
    const p1 = { x: 0, y: 0 };
    const p2 = { x: 3, y: 4 };
    expect(GeometryUtils.distance(p1, p2)).toBe(5);
  });

  it('should snap to grid', () => {
    const point = { x: 7, y: 13 };
    const snapped = GeometryUtils.snapToGrid(point, 10);
    expect(snapped).toEqual({ x: 10, y: 10 });
  });
});

// Example integration test
describe('Drawing Workflow', () => {
  it('should draw a line and update store', async () => {
    const store = useDrawingStore();
    const line = LineFactory.createLine({ x: 0, y: 0 }, { x: 100, y: 100 });
    store.document.lines.set(line.id, line);
    expect(store.document.lines.size).toBe(1);
  });
});

// Example E2E test (Playwright)
describe('Drawing E2E', () => {
  it('should draw a line by clicking canvas', async ({ page }) => {
    await page.goto('http://localhost:5173');
    await page.click('button:has-text("Draw Line")');
    await page.click('canvas', { position: { x: 100, y: 100 } });
    await page.click('canvas', { position: { x: 200, y: 200 } });
    const lineCount = await page.textContent('text:has-text("Lines:")');
    expect(lineCount).toContain('Lines: 1');
  });
});
```

## Performance Benchmarks

Target metrics for POC to be "acceptable":

```
Metric                  Target      Current
─────────────────────────────────────────
Canvas load time        < 500ms
Grid render             < 100ms
Line draw               < 50ms
Canvas redraw (50 lines)  < 100ms
Undo/Redo action        < 10ms
Zoom change             < 100ms
Pan action              < 50ms
Inspector update        < 50ms
Memory (100 lines)      < 50MB
FPS while drawing       > 30fps
FPS while idle          0fps (no animation)
```

## Validation Checklist Before Release

```
□ Code compiles without warnings
  npm run build

□ No console errors
  Open DevTools, draw, check console

□ Performance acceptable
  60 FPS drawing, no lag

□ All features work
  Drawing, undo, redo, zoom, grid

□ No memory leaks
  DevTools Memory tab, heap snapshot

□ Responsive design
  Test on multiple window sizes

□ Accessibility (future)
  Keyboard navigation
  Screen reader compatibility

□ Security (future)
  No XSS vulnerabilities
  Input validation
  CORS headers

□ Documentation complete
  README updated
  Code comments present
  API documented
```

## Getting Help

If something isn't working:

1. **Check DevTools Console** (F12)
   - Look for red errors
   - Check network tab for failed requests

2. **Check Application State**
   ```javascript
   window.__STORE__.getState()
   ```

3. **Review ARCHITECTURE.md**
   - Understand data flow
   - Check expected state shape

4. **Review VISUAL_GUIDE.md**
   - See visual diagrams
   - Understand coordinate systems

5. **Check Browser Compatibility**
   - Chrome, Firefox, Safari, Edge
   - Disable extensions, try incognito mode

6. **Create Minimal Reproduction**
   - Document exact steps
   - Show before/after state
   - Provide screenshots/video
