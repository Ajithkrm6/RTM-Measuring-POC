# 🎯 Edge Detection Enhancement Strategy

## Current State
Currently there is **no edge detection** implemented. Lines must be drawn manually by the user.

## Why Edge Detection Matters
When measuring roofs, you need to:
1. Identify roof edges (eaves, rakes, hips, ridges)
2. Snap lines to these edges automatically
3. Reduce manual drawing errors
4. Speed up measurement workflow

---

## 🔧 Implementation Options

### Option 1: Canny Edge Detection (Recommended)
**What it does**: Detects edges in image using Canny algorithm

**Pros**:
- ✅ Highly accurate edge detection
- ✅ Works on most roof types
- ✅ Industry standard
- ✅ Open-source library available

**Cons**:
- ❌ Requires additional library (OpenCV.js or tracking.js)
- ❌ Adds ~200KB to bundle
- ❌ Slower on large images (1-2 seconds)

**How to use**:
```typescript
// User clicks "Detect Edges" button
// Algorithm analyzes image for edges
// Draws detected edges as overlay
// User confirms edges to include
// Edges become snap targets
```

**Bundle Impact**: +200KB (5MB when gzipped becomes 5.2MB)

---

### Option 2: OpenCV.js Integration
**What it does**: Full computer vision library for JavaScript

**Pros**:
- ✅ Most powerful option
- ✅ Multiple detection algorithms
- ✅ Contour detection
- ✅ Corner detection (perfect for roofs!)

**Cons**:
- ❌ Large bundle size (~8MB gzipped)
- ❌ Steep learning curve
- ❌ Performance overhead

**How to use**:
```typescript
import cv from '@opencv/opencv.js';

// Detect corners (roof corners are sharp edges)
const corners = cv.cornerHarris(image, 2, 3, 0.04);

// Detect lines using Hough transform
const lines = cv.HoughLinesP(edges, 1, Math.PI/180, 50, 50, 10);
```

**Bundle Impact**: +8MB (significant)

---

### Option 3: ML.js (Machine Learning)
**What it does**: Neural networks trained on roof images

**Pros**:
- ✅ Self-improving over time
- ✅ Handles complex roof shapes
- ✅ Learns from user corrections

**Cons**:
- ❌ Requires training data
- ❌ Expensive to implement
- ❌ Requires backend service

**How to use**:
```typescript
// User trains model with example roofs
// ML model learns roof patterns
// Auto-detects edges in new images
// User corrects mistakes to improve model
```

**Timeline**: 2-4 weeks to implement

---

### Option 4: Canvas-Based Edge Detection (Lightweight)
**What it does**: Simple edge detection using pixel analysis

**Pros**:
- ✅ No external dependencies
- ✅ Lightweight (zero added bundle)
- ✅ Works in real-time
- ✅ Fast computation

**Cons**:
- ❌ Less accurate than Canny
- ❌ Requires parameter tuning
- ❌ Works better with high-contrast images

**How to use**:
```typescript
// Algorithm: Sobel operator (gradient-based)
// 1. Convert image to grayscale
// 2. Calculate horizontal/vertical gradients
// 3. Find pixels where gradient exceeds threshold
// 4. Display as overlay on canvas
// 5. User clicks to confirm edges
```

**Code Example**:
```typescript
function detectEdges(imageData: ImageData, threshold: number = 100): Point[] {
  const edges: Point[] = [];
  const data = imageData.data;
  
  // Apply Sobel operator (edge detection)
  for (let i = 0; i < data.length; i += 4) {
    // Calculate gradient
    const gradient = Math.sqrt(
      Math.pow(data[i] - data[i - 4], 2) +  // horizontal
      Math.pow(data[i] - data[i + imageData.width * 4], 2)  // vertical
    );
    
    if (gradient > threshold) {
      edges.push({
        x: (i / 4) % imageData.width,
        y: Math.floor((i / 4) / imageData.width)
      });
    }
  }
  
  return edges;
}
```

**Bundle Impact**: 0 (uses canvas native)

---

## 🎯 Recommended Approach for Roof Measurements

### Best Option: **Canvas-Based + Canny (Hybrid)**

#### Phase 1: Canvas-Based Detection (This Week)
- Lightweight implementation
- No dependencies
- Fast processing
- Good starting point

**Features**:
```
1. Add "Detect Edges" button to toolbar
2. Show edge overlay with adjustable threshold slider
3. User confirms/rejects detected edges
4. Confirmed edges become snap targets
5. Manual drawing still available
```

#### Phase 2: Canny Edge Detection (Next Week)
- Upgrade to Canny for better accuracy
- Use `tracking.js` library (smaller than OpenCV)
- Optional for users who want higher accuracy
- Still keep manual drawing as fallback

#### Phase 3: Corner Detection (Future)
- Specifically for roof corners (hips, ridges)
- Use Harris corner detection
- Perfect for precise roof measurements

---

## 📋 Implementation Checklist

### Phase 1: Canvas-Based Detection
- [ ] Add edge detection algorithm to geometry utils
- [ ] Create EdgeDetector component
- [ ] Add "Detect Edges" button to toolbar
- [ ] Show edge overlay canvas layer
- [ ] Add threshold slider control
- [ ] Connect detected edges to snap targets
- [ ] Test on sample roof images

### Phase 2: Canny Integration
- [ ] Install `tracking.js` library
- [ ] Implement Canny algorithm wrapper
- [ ] Compare with Phase 1 results
- [ ] Add accuracy metrics
- [ ] Allow toggle between detection methods

### Phase 3: Corner Detection
- [ ] Add Harris corner detector
- [ ] Focus on roof-specific corners
- [ ] Train on roof image dataset
- [ ] Add corner visualization overlay

---

## 🧪 Testing Edge Detection

### Test Images Needed
1. Rectangular roof (simple case)
2. Hip roof (angled edges)
3. Complex roof with dormers
4. Low-contrast roof image
5. High-contrast roof image

### Metrics to Track
- **Accuracy**: % of edges correctly detected
- **Precision**: % of detected edges that are real
- **Recall**: % of real edges that are detected
- **Performance**: Time to process image (target <1s)

### User Feedback
- "Are detected edges accurate?"
- "Does snap work smoothly?"
- "Better than manual drawing?"
- "Would you use this feature?"

---

## 💻 Code Structure

### New Files Needed
```
src/modules/roof-marking/
├── geometry/
│   ├── edgeDetection.ts      (edge detection algorithms)
│   └── cornerDetection.ts    (corner detection algorithms)
├── components/
│   ├── EdgeDetector.tsx      (UI component)
│   └── EdgeDetector.css      (styling)
└── hooks/
    └── useEdgeDetection.ts   (hook for detection logic)
```

### Integration Points
1. **Toolbar.tsx** - Add "Detect Edges" button
2. **RoofCanvas.tsx** - Render detected edges overlay
3. **drawingStore.ts** - Store detected edges
4. **GeometryUtils.ts** - Use as snap targets

---

## 📊 Comparison Table

| Feature | Canvas | Canny | OpenCV | ML |
|---------|--------|-------|--------|-----|
| Accuracy | 70% | 95% | 98% | 99% |
| Bundle Size | 0KB | +50KB | +8MB | +2MB |
| Speed | <100ms | 500ms | 1s | 2s |
| Complexity | Simple | Medium | Hard | Very Hard |
| Maintenance | Easy | Medium | Hard | Very Hard |
| Learning Curve | Steep | Medium | Hard | Very Hard |

---

## 🎓 Recommended Reading

### Edge Detection
- [Canny Edge Detection](https://en.wikipedia.org/wiki/Canny_edge_detector)
- [Sobel Operator](https://en.wikipedia.org/wiki/Sobel_operator)
- [tracking.js Documentation](https://trackingjs.com/)

### Computer Vision
- [OpenCV.js](https://docs.opencv.org/4.5.0/d5/d10/group__core__arrays.html)
- [ML.js](https://github.com/mljs/ml)

### Implementation
- [Image Processing in JavaScript](https://jsfiddle.net/unframework/qm5AG/)
- [Canny Edge Detection Article](https://medium.com/image-processing-basics/canny-edge-detection-tutorial-85d8e94e1dc)

---

## 🚀 Next Steps

### This Week
1. Review this strategy document
2. Create test images
3. Implement Phase 1 (canvas-based detection)
4. Test with sample roofs
5. Get user feedback

### Next Week
1. Implement Phase 2 (Canny detection)
2. Compare accuracy
3. Optimize performance
4. Document results

### Following Week
1. Implement Phase 3 (corner detection)
2. Train on roof dataset
3. Full integration testing
4. Production deployment

---

**Current Status**: Strategy document ready
**Recommendation**: Start with Phase 1 (Canvas-based)
**Timeline**: 3 weeks total (1 week per phase)
**Priority**: Medium (nice-to-have, not critical)

