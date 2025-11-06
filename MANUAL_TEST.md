# Manual Testing Guide for ZIP Export

## Prerequisites
- Node.js and npm installed
- The project built successfully (`npm run build`)
- A web browser (Chrome, Firefox, Safari, or Edge)

## Test Steps

### 1. Start the Development Server
```bash
npm run dev
```
Wait for the server to start (typically at http://localhost:3000)

### 2. Open the Application
Navigate to http://localhost:3000 in your web browser.

### 3. Load a Test File

#### Option A: Use the Provided Test File
Drag and drop `test-place.rbxlx` from the project root into the upload area.

#### Option B: Use Your Own RBXLX File
Drag and drop any valid Roblox place file (.rbxlx) from your computer.

### 4. Verify File Loading

After upload, you should see:
- ✅ "File loaded successfully" green status message
- ✅ Explorer panel showing the Instance hierarchy
- ✅ Instances displayed with their names and icons

### 5. Test Export

Click the **"Export as .zip"** button in the top-right corner.

### 6. Observe Progress Messages

You should see status messages appearing in sequence:
1. "Preparing export..." (blue/info)
2. "Initializing export..." (blue/info)
3. "Building filesystem tree..." (blue/info)
4. "Creating manifest..." (blue/info)
5. "Collecting asset references..." (blue/info, if assets present)
6. "Generating ZIP file..." (blue/info)
7. "Compressing... X%" (blue/info, progressing from 0% to 100%)
8. "Export complete!" (blue/info)
9. "ZIP exported successfully" (green/success)

### 7. Verify Download

Check that a file named `project.zip` has been downloaded to your Downloads folder.

### 8. Extract and Inspect the ZIP

#### Extract the ZIP
- Windows: Right-click → Extract All
- Mac: Double-click the ZIP file
- Linux: `unzip project.zip -d project-extracted`

#### Verify Structure

The extracted folder should contain:

```
project/
├── manifest.json
├── asset_references.json (if assets are present)
├── Workspace [Workspace]/
│   ├── properties.json
│   └── (child instances...)
├── ReplicatedStorage [ReplicatedStorage]/
│   └── ...
└── (other root instances...)
```

#### Check Individual Files

1. **manifest.json**
   - Valid JSON
   - Contains version, timestamp, originalFileName
   - Has nameMapping array with entries
   - Has namingRules object

2. **properties.json files**
   - Valid JSON
   - Contains property names as keys
   - Primitive values are direct (strings, numbers, booleans)
   - Complex types have `type` field

3. **script.lua files**
   - UTF-8 text files
   - Contain Lua source code
   - Found in Script/LocalScript/ModuleScript folders

4. **ModuleScript.lua files**
   - Found in ModuleScript folders
   - Contain module source code

### 9. Detailed Verification Tests

#### Test A: Name Sanitization
Look for instances with:
- Special characters in names → Should be replaced with `_`
- Duplicate names → Should have `[1]`, `[2]` suffixes

#### Test B: Script Export
1. Find a script folder (e.g., `TestScript [Script]/`)
2. Open `script.lua` or `ModuleScript.lua`
3. Verify content matches what you see in the Script Editor panel

#### Test C: Properties Export
1. Find a Part folder
2. Open `properties.json`
3. Check for expected properties:
   - `Name`: string
   - `Size`: `{"type": "Vector3", "value": [x, y, z]}`
   - `Anchored`: boolean
   - etc.

#### Test D: Asset References
If your place has textures, meshes, or sounds:
1. Open `asset_references.json`
2. Verify it lists all asset IDs
3. Check `instancePath` points to correct Instance
4. Check `propertyName` matches property with asset
5. Check `assetId` is the correct ID string

### 10. Edge Case Testing

#### Test Empty Script
1. If test file has an empty script
2. Check that its .lua file contains a comment header like:
   ```lua
   -- Empty Script
   -- Created: 2024-01-15T10:30:00.000Z
   ```

#### Test Name Collisions
1. If test file has duplicate names under same parent
2. Check folder names have numbered suffixes:
   - `Part [Part]`
   - `Part [Part] [1]`
   - `Part [Part] [2]`

#### Test Invalid Characters
1. If test file has names with special chars
2. Check they're replaced with underscores in folder names

#### Test Windows Reserved Names
1. If test file has instances named CON, PRN, AUX, etc.
2. Check folder names are prefixed: `_CON [Folder]`

### 11. Regression Testing

Ensure existing features still work:

✅ **File Upload**
- Can still drag-and-drop RBXLX files
- Parsing works correctly
- Tree displays properly

✅ **Instance Selection**
- Clicking instances selects them
- Properties panel updates
- Script editor shows content (for scripts)

✅ **Property Editing**
- Can modify property values
- Changes reflect in tree
- "Unsaved changes" indicator appears

✅ **Script Editing**
- Can modify script content in Monaco editor
- Changes reflect in tree
- "Unsaved changes" indicator appears

✅ **Status Messages**
- Success/error/info messages appear
- Auto-dismiss after 3 seconds
- Don't interfere with UI

### 12. Performance Testing

Test with large files:

1. Load a large RBXLX (1000+ instances)
2. Click export
3. Verify:
   - ✅ UI remains responsive during export
   - ✅ Progress messages update smoothly
   - ✅ No browser freeze or crash
   - ✅ Export completes successfully
   - ✅ ZIP file is reasonable size

### Expected Results

All tests should pass with:
- ✅ No console errors (check browser DevTools)
- ✅ No TypeScript errors
- ✅ No broken UI elements
- ✅ Clean, readable exported structure
- ✅ All data preserved correctly
- ✅ Valid JSON in all .json files
- ✅ Valid Lua in all .lua files

## Troubleshooting

### Export Fails
- Check browser console for errors
- Try with a smaller test file
- Verify JSZip is installed: `npm list jszip`

### Invalid ZIP
- Try extracting with different tool
- Check file size (should not be 0 bytes)
- Re-run export

### Missing Files in ZIP
- Check manifest.json for mapping
- Verify instance exists in Explorer tree
- Check for console errors during export

### Slow Export
- Expected for very large files (>5000 instances)
- Progress messages should still update
- Consider compression level adjustment (future)

## Reporting Issues

If you find bugs, report with:
1. Browser name and version
2. RBXLX file size and complexity
3. Console error messages
4. Screenshot of issue
5. Exported ZIP file (if relevant)
