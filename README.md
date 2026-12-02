# Rooftop measuring workspace

## Roof canvas navigation

The reusable React Konva canvas lives in `src/components/cad`; the roof module
adapts it to the drawing, image and reference-line calibration stores.
Geometry uses original-image pixel coordinates. Pan, zoom and browser resizing
do not change measurements or exported coordinates.

- Draw with clicks, rather than dragging: line, polyline, polygon, rectangle,
  circle, three-point arc, interpolating spline, text and offset dimension.
- For multi-point tools, press Enter to finish or Backspace to remove a draft
  vertex. Click the first vertex to close a boundary. Escape cancels.
- Select and drag an object or its control points. The properties panel supports
  move/copy (image-pixel offsets), rotate, uniform scale, mirror and deletion.
- Endpoint, midpoint, straight-edge intersection and grid snapping are available.
  Hold Shift for 45-degree constraints when no object snap wins.
- Wheel zooms around the cursor; Pan or Space + drag moves the view.
  Home / Fit drawing fits all geometry and the background.
- Keyboard aliases while the canvas is focused: V select, L line, P polyline,
  R rectangle, C circle, A arc, S spline, T text, D dimension.
  Delete removes a selected editable object; Ctrl/Cmd+Z and Ctrl/Cmd+Shift+Z
  undo/redo complete edits.
- Layers control visibility, locking and color. Choose a visible, unlocked layer
  before drawing. Trim line removes the clicked interval between straight-edge
  intersections; Extend line extends the nearest endpoint to a straight boundary.

## Calibration and measurement

Select a reference line, choose Calibrate and enter its known length and unit.
The existing rooftop calibration dialog is retained; calibration now applies
locally to the document, canvas labels, properties and measurement exports.
Calibration changes participate in document undo/redo. Length conversion is
`pixels * actualLength / referencePixelLength`; area uses the squared factor.
Distance and Area tools inspect geometry without adding an object.
Without calibration, values are explicitly in pixels / square pixels.
Polygon areas are **projected areas**, not pitch-corrected roof surface areas.
Spline lengths are sampled approximations; dimensions are independent annotations,
not associative constraints.

## Save, open and export

Save project downloads an editable `rooftop-cad` version-1 JSON project containing
objects, layers, classifications, metadata, calibration and an optional embedded
PNG/JPEG/WebP image. Open project validates it before replacing the current work.
Old measurement-report JSON is not an editable project format.
Replacing the reference image clears geometry/calibration after confirmation
and starts a new history boundary. Removing only the image keeps geometry and
calibration in their original coordinates. There is no automatic browser persistence;
save a project before closing or reloading.

Use Show image / Hide image in the image section, including the collapsed icon
rail, to inspect annotations without their background. This does not change opacity,
geometry, calibration, undo history or the current view. New uploads and opened
projects start with the image visible; visibility is an editor-only preference.

The File section includes a PDF background selector and Export PDF. Choose
Drawing only for a white-background drawing or Image + drawing to include the
uploaded image at its selected opacity, even when hidden in the editor.
PDF export includes all objects on visible layers (including locked layers),
calibrated labels, annotations and calibration details, independently of screen
zoom/pan. Hidden layers, grid, handles and draft geometry are excluded.
The output is a high-resolution raster drawing in an A4 landscape PDF, fit to
page, **not print to scale** or an editable/vector CAD document.
Keep Save project JSON for later editing.

Download JSON exports a **schemaVersion 2 measurement report**, not a project:
`document`, `lines`, `planes`, `entities`, `objects`, `calibration`, `unit` and
`coordinateSpace: "image-pixels"`. Lines/planes are ID-keyed records; each generic
object includes converted length and optional projected area. Backend consumers
of the former line-array payload must migrate to this schema. Send to Backend
requires an independently running API accepting that report.

## Current scope

This is an openwebcad-inspired CAD increment, not full CAD compatibility.
Selection is single-object; splines use Catmull-Rom interpolation. Curved
trim/extend, curve-intersection/tangent snaps, multi-selection, groups, offset,
fillet/chamfer, arrays and standard CAD exchange (DXF/SVG or editable PDF import) are not implemented.
No placeholder controls are exposed for those features.

## Development

Use `pnpm install`, `pnpm dev`, `pnpm build` and `pnpm lint`.
There are no automated test files. Validate drawing/editing, calibration, snapping,
trim/extend, undo/redo, save/open and measurement exports in the browser.

The tools sidebar can be collapsed to an icon rail. On narrow screens it
starts as a horizontally scrollable rail; expand it for image settings, zoom
and snap controls. Sidebar preferences are kept separately for mobile and
desktop while the editor is open.

This template provides a minimal setup to get React working in Vite with HMR and some Oxlint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the Oxlint configuration

If you are developing a production application, we recommend enabling type-aware lint rules by installing `oxlint-tsgolint` and editing `.oxlintrc.json`:

```json
{
  "$schema": "./node_modules/oxlint/configuration_schema.json",
  "plugins": ["react", "typescript", "oxc"],
  "options": {
    "typeAware": true
  },
  "rules": {
    "react/rules-of-hooks": "error",
    "react/only-export-components": ["warn", { "allowConstantExport": true }]
  }
}
```

See the [Oxlint rules documentation](https://oxc.rs/docs/guide/usage/linter/rules) for the full list of rules and categories.
