# 🎬 Step-by-Step Testing Instructions

## Setup
✅ Dev server running on: **http://localhost:5174**

---

## Test 1: Image Upload & Immediate Display

### Steps
1. Open: http://localhost:5174
2. Left sidebar → Click **"📤 Upload Image"** button
3. Select a JPG/PNG/WEBP image from your computer
4. **Expected Result**: 
   - Image appears **IMMEDIATELY** on canvas
   - Image is centered
   - No delay or flicker
   - Shows image filename

### Success Criteria
✅ Image visible immediately after selection  
✅ No need to click canvas for image to appear  
✅ Image properly scaled to fit canvas  

**If FAILS**: 
- Open browser console (F12 → Console)
- Check for red error messages
- Share error message

---

## Test 2: Metadata Editing

### Steps
1. With image uploaded, look at **right sidebar**
2. Find **DOCUMENT** section at the top
3. Click **✎ (pencil) icon** next to "DOCUMENT"
4. **Edit mode** should appear with form fields
5. Fill in some metadata:
   - Company Name: "Test Company"
   - Vendor Name: "Test Vendor"
   - Project Name: "Test Project"
   - Address: "123 Test Street"
   - Notes: "This is a test"
6. Click **Save** button (green)
7. **Expected Result**:
   - Form closes
   - Metadata displays in read-only view
   - Shows "Company: Test Company", etc.

### Success Criteria
✅ ✎ button opens edit mode  
✅ All 5 fields are editable  
✅ Save button saves changes  
✅ Metadata displays after saving  
✅ Name/ID/Version/Scale are read-only  

**If FAILS**:
- Check if ✎ button is visible and clickable
- Try refreshing page and repeat
- Check browser console for errors

---

## Test 3: Drawing Lines

### Steps
1. Left sidebar → Click **"📏 Draw Line"** tool
2. Move mouse to canvas
3. Click first point on the image
4. Click second point (creates a line)
5. **Expected Result**:
   - Blue line appears between points
   - Line is visible and straight
   - Right sidebar shows "Lines: 1"

### Advanced: Multiple Lines
1. Continue drawing more lines
2. Each click creates a new line
3. Right sidebar should show "Lines: 2", "Lines: 3", etc.

### Success Criteria
✅ Lines appear in blue color  
✅ Lines connect the clicked points  
✅ Line count increases in sidebar  
✅ Grid helps align lines  

**If FAILS**:
- Try clicking in different locations
- Check if Draw Line tool is selected
- Verify image is fully visible

---

## Test 4: Line Interaction

### Steps
1. Click on a drawn line
2. **Expected**: Line turns red (selected)
3. With line selected, delete button (✕) appears
4. Try dragging the line to new position
5. Try dragging individual endpoints

### Success Criteria
✅ Click selects line (turns red)  
✅ Delete button appears  
✅ Can drag entire line  
✅ Can drag individual endpoints  

**If FAILS**:
- Try clicking more precisely on the line
- Check browser console for errors

---

## Test 5: Zoom & Pan

### Zoom Test
1. Hold **Ctrl** key (or **Cmd** on Mac)
2. Scroll mouse wheel to zoom in
3. Scroll wheel to zoom out
4. **Expected Results**:
   - Zoom centered on cursor position
   - Image zooms WITH lines (stays aligned)
   - Grid zooms with everything
   - Zoom range: 0.1x to 5x (smooth)

### Pan Test
1. Left sidebar → Select **"🖱️ Pan"** tool
2. Click and drag on canvas
3. **Expected Results**:
   - Entire view moves
   - Image, grid, and lines move together
   - Everything stays aligned

### Success Criteria
✅ Ctrl + scroll = zoom (centered on cursor)  
✅ Image stays aligned with lines after zoom  
✅ Pan tool moves entire view  
✅ All objects move together  

**If FAILS** (Zoom not working):
- Verify Ctrl key is being held
- Try on different area of canvas
- Check for Ctrl key conflicts

**If FAILS** (Alignment off after zoom):
- This is a critical bug
- Take screenshot
- Check browser console
- Clear cache and try again

---

## Test 6: Export - JSON Download

### Steps
1. Make sure you have:
   - ✅ Image uploaded
   - ✅ At least 1 line drawn
   - ✅ Metadata filled in (Company Name, Vendor Name, etc.)
2. Right sidebar → **"📤 Export Measurements"** section
3. Status should show:
   - Lines: 1+ (green if >0)
   - Image: ✓ (green if present)
   - Status: **Ready** (green text)
4. Click **"💾 Download JSON"** button
5. **Expected Result**:
   - File `measurements_<timestamp>.json` downloads
   - File opens in text editor
   - Contains all your metadata and line data

### Verify Downloaded File
1. Open the downloaded JSON file
2. Should contain:
   ```json
   {
     "id": "measurement_...",
     "imageName": "your_file.jpg",
     "companyName": "Test Company",
     "vendorName": "Test Vendor",
     "projectName": "Test Project",
     "address": "123 Test Street",
     "timestamp": ...,
     "lines": [{...}],
     "scale": 1
   }
   ```
3. **Verify**:
   - ✅ All your metadata is present
   - ✅ At least 1 line object in `lines` array
   - ✅ imageName matches your uploaded file

### Success Criteria
✅ Export panel shows "Ready"  
✅ JSON file downloads successfully  
✅ Metadata included in file  
✅ Line data included in file  

**If FAILS**:
- Check if Status shows "Ready"
- If "Waiting", make sure image + 1 line exist
- Check browser console for errors
- Try refreshing and re-uploading

---

## Test 7: Export - API Send

### Setup (if testing API)
1. Have a backend API running that accepts:
   ```
   POST /api/measurements
   Content-Type: application/json
   Body: { measurement data }
   ```
   
   Or configure endpoint in export panel

### Steps
1. Right sidebar → **"📤 Export Measurements"**
2. Update **API Endpoint** field if needed (default: http://localhost:3000/api/measurements)
3. Click **"🚀 Send to Backend"** button
4. **Expected Result**:
   - Button shows "⏳ Sending..." temporarily
   - Success message appears: "✓ Exported X line(s) successfully!"
   - Message disappears after 3 seconds

### Verify Request Was Sent
1. Open browser DevTools (F12)
2. Go to **Network** tab
3. Click "🚀 Send to Backend"
4. Look for POST request to your API endpoint
5. Click the request to see details:
   - **Status**: 200 (success) or other code
   - **Request Body**: Shows your measurement data
   - **Response**: Backend response

### Success Criteria
✅ Button shows sending state  
✅ Success message appears  
✅ POST request sent in Network tab  
✅ Request includes all metadata  

**If FAILS**:
- Check API endpoint is correct
- Verify backend server is running
- Look at Network tab for response code
- Check browser console for error message
- If 404/500, backend might not exist

---

## Test 8: Complete Workflow (Full Test)

### End-to-End Test
Follow this sequence to test everything:

```
1. Upload Image
   └─> Image appears immediately ✓

2. Edit Metadata
   └─> Click ✎, fill fields, save ✓

3. Draw Lines
   └─> Draw at least 2 lines ✓

4. Test Drawing Interaction
   └─> Select, move, delete lines ✓

5. Test Zoom & Pan
   └─> Ctrl+scroll to zoom ✓
   └─> Pan tool to move view ✓

6. Export JSON
   └─> Click Download JSON ✓
   └─> Verify metadata in file ✓

7. Send to Backend (Optional)
   └─> Click Send to Backend ✓
   └─> Verify request in Network tab ✓
```

### Expected Result
Everything should work smoothly without errors or delays.

---

## Troubleshooting Guide

### Problem: Image doesn't appear

**Solution**:
1. Check browser console (F12 → Console)
2. Look for error: "Failed to load background image"
3. Try different image format (JPG if PNG doesn't work)
4. Clear browser cache (Ctrl+Shift+Delete)
5. Refresh page

### Problem: Image appears but takes time

**Solution**:
1. This is the bug we fixed
2. Refresh page completely
3. If still slow, check browser console
4. Clear cache and retry

### Problem: Can't edit metadata

**Solution**:
1. Find ✎ icon next to "DOCUMENT" in right sidebar
2. Click ✎ to open edit mode
3. If button not visible, scroll up in Inspector
4. If still not working, refresh page

### Problem: Export button is grayed out

**Solution**:
- Make sure you have BOTH:
  - [ ] Image uploaded
  - [ ] At least 1 line drawn
- Both must be true for export to be enabled
- Check status: should show "Ready" (green)

### Problem: Export fails with error

**Solution**:
1. Open browser DevTools (F12)
2. Go to Console tab
3. Take screenshot of error message
4. Check Network tab for POST request
5. If 404: Backend URL is wrong
6. If 500: Backend error, check server logs

### Problem: Lines don't align with image

**Critical issue** - this shouldn't happen

**Solution**:
1. Clear browser cache (Ctrl+Shift+Delete)
2. Close DevTools (F12)
3. Refresh page
4. Upload image fresh
5. Try drawing again
6. If still misaligned, check browser console

---

## Quick Checklist

```
Test Item                          Status
─────────────────────────────────────────────
Image uploads & visible            ☐
Image doesn't have delay           ☐
Can edit metadata                  ☐
Metadata saves correctly           ☐
Can draw lines                     ☐
Lines visible and aligned          ☐
Can select/move/delete lines       ☐
Zoom works (Ctrl + scroll)         ☐
Lines stay aligned during zoom     ☐
Pan tool works                     ☐
Export panel shows Ready           ☐
JSON download works                ☐
JSON contains all metadata         ☐
Backend send works (if applicable) ☐
No console errors                  ☐
Smooth 60 FPS performance          ☐
```

---

## Performance Testing

### Check Frame Rate
1. Open DevTools (F12)
2. Go to **Performance** tab
3. While drawing/zooming/panning, record performance
4. Expected: **60 FPS** (green)
5. Acceptable: **30 FPS+** (yellow)
6. Poor: **Below 30 FPS** (red)

---

## Next: Bug Reporting

If any test FAILS:

**Provide**:
1. Screenshot of issue
2. Browser console error (F12 → Console)
3. Network tab details if export fails
4. Steps to reproduce
5. Browser version and OS

**Example Format**:
> **Issue**: Image doesn't appear
> **Steps**: Upload JPG → no image on canvas
> **Error**: "Failed to load background image"
> **Browser**: Chrome 120, Windows 11
> **Expected**: Image should appear immediately

---

## Success!

If all tests pass ✅, the application is ready for:
- Production deployment
- Real roof image testing
- Backend integration
- User feedback collection

🎉 **Congratulations! Your app is working perfectly!**
