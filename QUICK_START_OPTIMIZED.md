# Quick Start: Optimized Roof Measurement Workflow

## 🚀 5-Minute Setup

### 1. Start the Application
```bash
npm install
npm run dev
```
Opens at `http://localhost:5173`

### 2. Upload a Roof Image
- Click **"📤 Upload Image"** in the top-left panel
- Select a JPG, PNG, or WEBP file of a roof
- Image appears automatically in the canvas ✓

### 3. Adjust Image (Optional)
- Use the **opacity slider** to adjust image transparency
- Lower opacity = see grid better
- Higher opacity = see roof details better

### 4. Draw Roof Measurements
- Select **"📏 Draw Line"** tool from toolbar
- Click on the image to place line start point
- Click again to place end point
- Repeat for all roof edges you want to measure

### 5. Export Measurements
- Check line count in the **"📤 Export Measurements"** panel (bottom-right)
- Configure API endpoint if needed (or use default)
- Click **"🚀 Send to Backend"** to export
- Or click **"💾 Download JSON"** to save locally

## ⚙️ Configuration for Backend

### For Node.js/Express Backend

```javascript
// backend/routes/measurements.js
app.post('/api/measurements', (req, res) => {
  const { id, imageName, lines, scale, calibration } = req.body;
  
  // Process measurements
  const results = {
    id,
    status: 'processed',
    lineCount: lines.length,
    measurements: lines.map(line => ({
      lineId: line.id,
      startX: line.start.x,
      startY: line.start.y,
      endX: line.end.x,
      endY: line.end.y,
      // Calculate real-world measurements here
    }))
  };
  
  res.json(results);
});
```

### For Python/Flask Backend

```python
# backend/routes.py
@app.route('/api/measurements', methods=['POST'])
def process_measurements():
    data = request.json
    
    measurements = {
        'id': data['id'],
        'status': 'processed',
        'line_count': len(data['lines']),
        'lines': [
            {
                'line_id': line['id'],
                'start': line['start'],
                'end': line['end'],
                # Process measurements here
            }
            for line in data['lines']
        ]
    }
    
    return jsonify(measurements)
```

### For ASP.NET Backend

```csharp
// Controllers/MeasurementsController.cs
[HttpPost]
[Route("api/measurements")]
public async Task<IActionResult> ProcessMeasurements([FromBody] MeasurementData data)
{
    var result = new MeasurementResult
    {
        Id = data.Id,
        Status = "processed",
        LineCount = data.Lines.Count,
        Lines = data.Lines.Select(line => new LineResult
        {
            LineId = line.Id,
            Start = line.Start,
            End = line.End
        }).ToList()
    };
    
    return Ok(result);
}
```

## 📊 Data Format Reference

### Request Sent to Backend

```json
{
  "id": "measurement_1703001234567",
  "imageName": "roof_photo.jpg",
  "timestamp": 1703001234567,
  "lines": [
    {
      "id": "line_abc123",
      "start": { "x": 150.5, "y": 200.3 },
      "end": { "x": 450.8, "y": 180.2 },
      "type": "line",
      "classification": null
    }
  ],
  "scale": 1,
  "calibration": null
}
```

### Expected Response from Backend

```json
{
  "id": "measurement_1703001234567",
  "status": "processed",
  "measurements": {
    "totalRoofArea": 1500.5,
    "lineSegments": [
      {
        "lineId": "line_abc123",
        "length": 300.5,
        "angle": 15.5,
        "classification": "ridge"
      }
    ]
  }
}
```

## 🎨 UI Controls

### Drawing Tools
| Tool | Icon | Action |
|------|------|--------|
| Select | 🖱️ | Click lines to select/move |
| Draw Line | 📏 | Click-click to draw line |
| Pan | ✋ | Drag to move canvas |
| Zoom | 🔍 | Mouse wheel to zoom |

### View Options
- **Zoom Slider**: 10% - 500%
- **Snap to Grid**: Enable/disable alignment
- **Grid Size**: 1-50 pixels
- **Snap Tolerance**: 5-50 pixels (snap distance)

### Edit Actions
- **Undo**: Revert last action
- **Redo**: Restore undone action
- **New**: Clear and start over

## 🔍 Tips & Tricks

### For Accurate Measurements
1. **Use high-quality images** (2000x2000px or larger)
2. **Enable Snap to Grid** for alignment
3. **Zoom in** (200%+) for precision
4. **Enable Snap Tolerance** (15-20px) for endpoint snapping
5. **Use consistent line start/end** (always trace edges consistently)

### For Performance
- Disable grid display if not needed
- Zoom to focus on specific areas
- Keep line count under 100 for smooth drawing
- Use lighter/smaller image files

### Canvas Navigation
- **Mouse Wheel**: Zoom in/out
- **Middle Mouse Drag** (with Pan tool): Move canvas
- **Right Click**: May be used for context menu (check settings)

## 🐛 Common Issues

### "Image won't upload"
- ✓ Check file format (JPG, PNG, WEBP only)
- ✓ Verify file size is reasonable (< 10MB)
- ✓ Check browser console for errors

### "Lines won't draw"
- ✓ Make sure "Draw Line" tool is selected
- ✓ Click on canvas first to focus it
- ✓ Try clicking more deliberately (not too fast)

### "Export fails with error"
- ✓ Verify backend server is running
- ✓ Check endpoint URL is correct
- ✓ Ensure CORS is enabled on backend
- ✓ Verify at least one line is drawn
- ✓ Check browser console for details

### "Canvas is slow/laggy"
- ✓ Reduce zoom level
- ✓ Decrease number of lines
- ✓ Use a smaller image
- ✓ Close other browser tabs
- ✓ Disable snap-to-grid

## 📱 Mobile Usage

The app is responsive but optimized for desktop:

### Desktop (1024px+)
- Side panels + main canvas
- Best experience

### Tablet (768-1023px)
- Smaller panels
- Usable but cramped

### Mobile (< 768px)
- Stacked layout
- Smaller canvas area
- Fine for simple measurements

## 🔗 API Endpoints

### Default
```
http://localhost:3000/api/measurements
```

### Configure Custom Endpoint
1. Open Export Measurements panel
2. Change "API Endpoint" field
3. Enter your backend URL
4. Click "Send to Backend"

Supported protocols: HTTP, HTTPS

## 📚 Additional Resources

- **Full Documentation**: See `OPTIMIZATION_GUIDE.md`
- **Architecture Details**: See `ARCHITECTURE.md`
- **Development Guide**: See `README.md`

## 🎯 Workflow Summary

```
┌─────────────────────────────────────────┐
│          Upload Roof Image              │
│    (Auto-displays in canvas)            │
└──────────────┬──────────────────────────┘
               ↓
┌─────────────────────────────────────────┐
│    Draw Lines on Roof (Blue lines)      │
│  • Use Draw Line tool                   │
│  • Adjust opacity as needed             │
│  • Use Snap to Grid for precision       │
└──────────────┬──────────────────────────┘
               ↓
┌─────────────────────────────────────────┐
│    Review & Export Measurements         │
│  • Check line count in stats            │
│  • Configure API endpoint               │
│  • Click "Send to Backend" or "Download"│
└──────────────┬──────────────────────────┘
               ↓
┌─────────────────────────────────────────┐
│    Backend Processes & Calculates       │
│  • Receives line data                   │
│  • Calculates measurements              │
│  • Returns results to app               │
└─────────────────────────────────────────┘
```

## ✅ Verification Checklist

Before considering workflow complete:

- [x] Image uploaded successfully
- [x] Image displays in canvas background
- [x] Can draw lines on the image
- [x] At least 2-3 lines drawn
- [x] Lines are clearly visible
- [x] Can adjust image opacity
- [x] Export panel shows correct line count
- [x] API endpoint is configured
- [x] Successfully exported/downloaded measurements
- [x] Can verify data in JSON (if downloaded)

## 📞 Need Help?

1. Check the **browser console** (F12) for errors
2. Review **OPTIMIZATION_GUIDE.md** for detailed info
3. Verify **backend server** is running (if using API)
4. Check **network tab** in DevTools for failed requests
5. Try with a **different image file**

---

**Happy measuring! 🏠📐**
