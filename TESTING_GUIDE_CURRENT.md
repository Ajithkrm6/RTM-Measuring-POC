# 🧪 Testing Guide - Latest Build

## Server Status
✅ **Dev Server Running on**: http://localhost:5174

---

## Quick Test (5 minutes)

### Step 1: Open the Application
1. Navigate to: **http://localhost:5174**
2. You should see the Roof Marking Editor

### Step 2: Upload an Image
1. Click **"📤 Upload Image"** button in the left sidebar
2. Select a JPG, PNG, or WEBP file from your computer
3. **Expected**: Image appears **IMMEDIATELY** on the canvas
   - If image doesn't appear, check browser console (F12 → Console tab)
   - Report error message if any

### Step 3: Edit Metadata
1. In the right sidebar, find the **DOCUMENT** section
2. Click the **✎ (pencil) icon** to enter edit mode
3. Fill in some metadata:
   - Company Name: "ABC Roofing"
   - Vendor Name: "John Doe"
   - Project Name: "Main Street Roof"
   - Address: "123 Main Street, City"
4. Click **Save** button (green)
5. **Expected**: Changes are saved and displayed

### Step 4: Draw Lines
1. In left sidebar, click **📏 Draw Line** tool
2. Click two points on the image to create a line
3. **Expected**: 
   - Blue line appears between the points
   - Line aligns with image features
   - Snap indicator (red circle) appears on grid

### Step 5: Export
1. In right sidebar, **EXPORT MEASUREMENTS** section
2. Status should show:
   - Lines: 1
   - Image: ✓
   - Status: Ready (green)
3. Click **💾 Download JSON**
4. **Expected**: 
   - File `measurements_<timestamp>.json` is downloaded
   - Contains all metadata and line data
5. Open the downloaded file and verify it contains your metadata

---

## Detailed Testing

### Image Loading
- [ ] Upload image → appears immediately (not on click)
- [ ] Image is centered in canvas
- [ ] Image opacity slider works (0-100%)
- [ ] Can replace image (Replace button)
- [ ] Can remove image (Remove button)

### Metadata Editing
- [ ] Click ✎ toggles edit mode
- [ ] Read-only fields are grayed out (Name, ID, Version, Scale)
- [ ] All 5 editable fields work:
  - [ ] Company Name
  - [ ] Vendor Name
  - [ ] Project Name
  - [ ] Address
  - [ ] Notes (multi-line)
- [ ] Save button saves changes
- [ ] Cancel button reverts changes
- [ ] Metadata persists after saving

### Drawing & Interaction
- [ ] Select Line tool from toolbar
- [ ] Click points to draw lines
- [ ] Lines are colored blue
- [ ] Can select line (turns red)
- [ ] Can delete line (delete button appears when selected)
- [ ] Grid is visible and helps with alignment

### Zoom & Pan
- [ ] Hold **Ctrl** (or **Cmd** on Mac) and scroll to zoom
- [ ] Zoom centered on cursor position
- [ ] Image zooms WITH the lines (stays aligned)
- [ ] Zoom range: 0.1x to 5x
- [ ] Select Pan tool and drag to move view
- [ ] All objects move together (image + grid + lines)

### Export & API
- [ ] JSON export works
- [ ] JSON contains all metadata
- [ ] API endpoint field is editable
- [ ] "Send to Backend" button sends POST request
- [ ] Check Network tab (F12 → Network) to see request

---

## Troubleshooting

### Image Doesn't Appear
1. Open Browser DevTools: **F12**
2. Go to **Console** tab
3. Check for red error messages
4. Upload a different image format (try JPG if PNG doesn't work)
5. Check browser console for "Failed to load background image" error

### Export Button Disabled
1. Verify:
   - [ ] At least 1 line is drawn
   - [ ] Image is uploaded
   - [ ] Export panel shows "Ready"
2. If still disabled, check browser console for errors

### Export Fails with Error
1. Open Browser DevTools: **F12**
2. Go to **Console** tab
3. Take screenshot of error message
4. Check Network tab → POST request to see response code
5. If 404/500, backend might not be running

### Lines Don't Align with Image
1. This should not happen with the latest build
2. Clear browser cache (Ctrl+Shift+Delete)
3. Reload page (F5)
4. Try drawing again

### Zoom Triggers Without Ctrl Key
1. This should not happen
2. Only Ctrl (Windows/Linux) or Cmd (Mac) + scroll should zoom
3. Clear browser cache and reload if it happens

---

## Browser Console Commands

### Check Image Store
```javascript
// In browser console (F12 → Console)
// Check if image is loaded
localStorage.getItem('imageStore')
```

### Check Drawing Store
```javascript
// Check document metadata
localStorage.getItem('drawingStore')
```

### Monitor Exports
```javascript
// Watch for export success
// Check Network tab when exporting
// Look for POST requests to your API endpoint
```

---

## Export Data Structure

**Expected JSON format** (should be in downloaded file):
```json
{
  "id": "measurement_1703001234567",
  "imageName": "your_image.jpg",
  "companyName": "ABC Roofing",
  "vendorName": "John Doe",
  "projectName": "Main Street Roof",
  "address": "123 Main Street",
  "timestamp": 1703001234567,
  "lines": [
    {
      "id": "line_001",
      "start": {"x": 100, "y": 200},
      "end": {"x": 300, "y": 150},
      "type": "line",
      "classification": null
    }
  ],
  "scale": 1,
  "calibration": null
}
```

---

## Common Issues & Solutions

| Issue | Solution |
|-------|----------|
| Image doesn't appear | Check console for errors, try different image format |
| Export disabled | Make sure image uploaded + at least 1 line drawn |
| Export fails | Check API endpoint, verify backend is running |
| Zoom triggers on scroll | Only use Ctrl/Cmd + scroll, clear cache if still happens |
| Lines misaligned | Clear cache, reload page, try drawing again |
| Metadata not saved | Make sure to click Save button (green) |
| Can't edit fields | Make sure edit mode is enabled (click ✎ icon) |

---

## Success Indicators

✅ **Working Correctly If**:
- Image loads immediately after upload
- Metadata fields can be edited in Document section
- Metadata persists after save
- Lines are drawn and visible
- Export panel shows "Ready" with image + lines
- JSON download contains all metadata
- API export sends POST request to backend

---

## Next Phase

**After confirming everything works**:
1. Test with real roof images
2. Verify metadata accuracy
3. Test export to actual backend server
4. Collect performance metrics
5. Gather user feedback

---

## Support

**If issues occur**:
1. Take screenshot of the issue
2. Open DevTools (F12) and check Console tab
3. Copy any error messages
4. Share screenshot + error messages for debugging

---

**Happy Testing! 🚀**
