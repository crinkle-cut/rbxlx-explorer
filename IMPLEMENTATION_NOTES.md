# ZIP Export Implementation Notes

## Overview

This document describes the implementation of the ZIP export feature for RBXLX Explorer. The feature replaces the previous RBXLX export with a ZIP archive containing a human-readable filesystem representation of the Roblox place hierarchy.

## Architecture

### Core Components

1. **src/lib/exporter.ts** - Main export logic
   - Name sanitization and collision handling
   - Property serialization with type hints
   - Filesystem tree generation
   - ZIP packaging with JSZip

2. **src/app/page.tsx** - UI integration
   - Export button with updated text ("Export as .zip")
   - Async export handler with progress feedback
   - Status message updates during export

3. **Supporting Files**
   - EXPORT_FORMAT.md - User-facing format documentation
   - test-export-functionality.mjs - Conceptual validation tests

## Key Functions

### Name Handling

#### `sanitizeName(name: string): string`
Transforms Instance names into filesystem-safe strings:
- Replaces invalid characters (`< > : " | ? * \ /` and control chars) with `_`
- Prefixes Windows reserved names (CON, PRN, AUX, NUL, COMn, LPTn) with `_`
- Removes leading/trailing dots and spaces
- Defaults empty names to "Unnamed"
- Truncates to 200 characters maximum

#### `generateFolderName(node: TreeNode, existingNames: Set<string>): string`
Creates unique folder names with collision handling:
- Format: `<sanitized-name> [<ClassName>]`
- Appends `[n]` suffix for duplicates under same parent
- Updates the existingNames set to track used names

### Property Serialization

#### `serializeProperty(prop: RBXLXProperty): any`
Converts RBXLX properties to JSON-friendly formats with type hints:

**Primitives** - Direct values:
- string, bool, int, float, double

**Structured Types** - Objects with type field:
- Vector2/Vector3: `{type: "Vector3", value: [x, y, z]}`
- Color3: `{type: "Color3", value: [r, g, b]}`
- UDim2: `{type: "UDim2", scale: [xs, ys], offset: [xo, yo]}`
- CFrame: `{type: "CFrame", components: [...]}`
- BrickColor: `{type: "BrickColor", value: number}`
- PhysicalProperties: `{type: "PhysicalProperties", Density, Friction, ...}`

**Special Cases**:
- Enums (token): String value (not "Enum.X.Y" format for simplicity)
- Content: Direct string value (asset IDs)
- Ref: `{type: "Ref", referent: string}`

#### `buildPropertiesJson(node: TreeNode): Record<string, any>`
Builds the properties.json object for a node:
- Iterates through all properties
- Skips Source property for scripts (in .lua file instead)
- Calls serializeProperty for each property
- Returns flat object with property names as keys

### Filesystem Generation

#### `buildFilesystemTree(...)`
Recursively constructs the ZIP filesystem:

**Parameters**:
- `nodes` - Current level of TreeNode array
- `zip` - JSZip instance
- `currentPath` - Accumulated path string
- `nameMapping` - Manifest entries array
- `assetRefs` - Asset references array
- `existingNames` - Set for collision detection at current level

**Process**:
1. For each node:
   - Generate unique folder name
   - Add manifest entry
   - Collect asset references
   - Create folder in ZIP
   - Write script.lua or ModuleScript.lua if script
   - Write properties.json
   - Recurse into children with new Set for names

**Script Handling**:
- Script/LocalScript → `script.lua`
- ModuleScript → `ModuleScript.lua`
- Empty scripts get comment header with timestamp

### Asset Collection

#### `collectAssetReferences(...)`
Scans properties for asset/content IDs:

**Detected Property Names**:
- TextureID, MeshId, SoundId, ImageId
- Texture, Image
- SkyboxBk, SkyboxDn, SkyboxFt, SkyboxLf, SkyboxRt, SkyboxUp

**Output**:
```json
{
  "instancePath": "/Workspace/Part [Part]",
  "propertyName": "TextureID",
  "assetId": "rbxassetid://123456789"
}
```

### Main Export Function

#### `exportToZip(tree, fileName, onProgress): Promise<Blob>`
Orchestrates the entire export:

1. Initialize JSZip instance
2. Build filesystem tree (calls buildFilesystemTree)
3. Generate manifest.json
4. Generate asset_references.json (if assets found)
5. Compress to ZIP blob with progress callback
6. Return blob for download

**Progress Callbacks**:
- "Initializing export..."
- "Building filesystem tree..."
- "Creating manifest..."
- "Collecting asset references..." (conditional)
- "Generating ZIP file..."
- "Compressing... X%" (during compression)
- "Export complete!"

## UI Integration

### Export Button (page.tsx)

**Changes**:
- Import `exportToZip` instead of `exportToRBXLX`
- Change button text to "Export as .zip"
- Add tooltip: "Export as .zip with script files and properties"
- Make handleExport async

**Export Flow**:
1. Show "Preparing export..." status
2. Call exportToZip with progress callback
3. Progress callback updates status message with each step
4. On completion, create download link
5. Trigger download with filename "project.zip"
6. Clear modified flag
7. Show "ZIP exported successfully" status

### Status Messages

Status messages use the existing toast system with three types:
- **info** (blue) - During export progress
- **success** (green) - On successful export
- **error** (red) - On failure

## Dependencies

### Added Packages
- **jszip** (^3.10.1) - ZIP file generation
- **@types/jszip** (^3.4.1) - TypeScript definitions

### Existing Dependencies Used
- fast-xml-parser - Already used for RBXLX parsing
- React state hooks - For progress and status updates

## Edge Cases & Robustness

### Handled Edge Cases
1. **Empty/whitespace names** → "Unnamed"
2. **Duplicate names** → Numbered suffixes
3. **Invalid chars** → Replaced with underscore
4. **Reserved names** → Prefixed with underscore
5. **Long names** → Truncated to 200 chars
6. **Empty scripts** → Generated with header comment
7. **Missing properties** → Empty properties.json
8. **No assets** → asset_references.json omitted

### Error Handling
- Try-catch around entire export
- Error logging to console
- User-friendly error status messages
- ZIP generation errors caught by JSZip

### Performance Considerations
- Async export prevents UI blocking
- Streaming ZIP compression with progress
- Compression level 6 (balanced speed/size)
- Progress callback throttling by JSZip

## Testing Strategy

### Manual Testing
1. Load test-place.rbxlx
2. Click "Export as .zip"
3. Observe progress messages
4. Download completes
5. Extract and verify:
   - Folder structure matches hierarchy
   - Script files contain correct content
   - Properties.json files are valid JSON
   - Manifest contains all mappings
   - Asset references listed (if present)

### Conceptual Tests (test-export-functionality.mjs)
- Name sanitization rules
- Property serialization logic
- Tree structure validation
- Expected file listing

### Build Verification
```bash
npm run build
```
Should complete without errors.

## Future Enhancements

### Potential Improvements
1. **Re-import functionality** - Parse ZIP back to RBXLX
2. **Selective export** - Export only selected subtrees
3. **Export format options** - YAML properties instead of JSON
4. **Git-friendly mode** - Consistent sorting, omit timestamps
5. **Large project optimization** - Stream very large ZIPs
6. **Custom script filenames** - Use Instance name as filename
7. **Folder-only Instances** - Omit .lua files for non-script folders

### Breaking Changes to Consider
- Change to flat UUID-based naming (not human-readable)
- Split properties by type into separate files
- Use TOML/YAML instead of JSON
- Store scripts at root level with path metadata

## Migration Notes

### From Previous RBXLX Export

**Removed**:
- `exportToRBXLX` function import (still exists in parser.ts)
- XML export flow
- .rbxlx file extension

**Changed**:
- Button text: "Export" → "Export as .zip"
- Download filename: "modified.rbxlx" → "project.zip"
- Export handler: synchronous → async
- Status messaging: simple success/error → progressive updates

**Preserved**:
- Same parsed tree structure
- Same property editing
- Same script editing
- Same status message system
- Same modified tracking

### Backward Compatibility

The RBXLX parser and internal tree structure remain unchanged. If needed, the old RBXLX export can be restored by:
1. Re-importing `exportToRBXLX` from parser
2. Reverting the handleExport function
3. Adding a second export button

This allows supporting both formats simultaneously if desired.

## Maintenance

### Code Organization
- Keep exporter.ts focused on pure export logic
- UI concerns stay in page.tsx
- Type definitions in types/rbxlx.ts
- Documentation separate from code

### Updating Property Types
To support a new Roblox property type:
1. Add case to `serializeProperty` in exporter.ts
2. Document format in EXPORT_FORMAT.md
3. Add example to conceptual tests

### Modifying Naming Rules
To change folder naming:
1. Update `generateFolderName` logic
2. Update manifest.json namingRules
3. Update EXPORT_FORMAT.md documentation
4. Consider versioning the manifest

## References

- [JSZip Documentation](https://stuk.github.io/jszip/)
- [Roblox Instance API](https://create.roblox.com/docs/reference/engine/classes/Instance)
- [Windows Filename Rules](https://docs.microsoft.com/en-us/windows/win32/fileio/naming-a-file)
