# RBXLX Explorer

A lightweight, browser-based tool for inspecting and editing Roblox RBXLX (.rbxlx / .xml) files. Upload your place files, navigate the object tree, tweak properties on the fly, edit Lua script sources, and export your project as a ZIP archive with human-readable script files and property data.

## Getting Started

1. **Clone the repo**  
   ```bash
   git clone https://github.com/GooglyBlox/rbxlx-explorer.git
   cd rbxlx-explorer
   ```

2. **Install dependencies**  
   ```bash
   npm install
   # or
   yarn install
   ```

3. **Run the dev server**  
   ```bash
   npm run dev
   # or
   yarn dev
   ```
   Open <http://localhost:3000> in your browser.

4. **Upload & edit**  
   - Drop or select an RBXLX/XML file  
   - Click items in the tree to view/edit properties  
   - Switch to the Script panel for Lua source  
   - Hit **Export as .zip** to download your project  

## Features

### 🗂️ ZIP Export with Filesystem Layout
Export your Roblox place as a ZIP archive containing:
- **Readable folder hierarchy** mirroring the Instance tree
- **Script files** (`.lua`) extracted as UTF-8 text for easy editing and version control
- **Property files** (`properties.json`) with type-aware serialization
- **Metadata files** (`manifest.json`, `asset_references.json`) for tracking and tooling

Example structure:
```
project.zip/
├── manifest.json
├── asset_references.json
├── Workspace [Workspace]/
│   ├── properties.json
│   └── Part [Part]/
│       ├── properties.json
│       └── Script [Script]/
│           ├── script.lua
│           └── properties.json
└── ReplicatedStorage [ReplicatedStorage]/
    └── ModuleScript [ModuleScript]/
        ├── ModuleScript.lua
        └── properties.json
```

### 📝 Script Editing
- Syntax-highlighted Lua editor powered by Monaco
- Edit Script, LocalScript, and ModuleScript sources
- Changes tracked and reflected in the tree

### 🎛️ Property Editing
- View and modify Instance properties
- Type-aware editing for strings, numbers, booleans, Vector3, Color3, and more
- Live preview of changes

### 🌳 Interactive Explorer
- Hierarchical tree view of all Instances
- Click to select and inspect
- Visual indicators for different Instance types

## Export Format

See [EXPORT_FORMAT.md](./EXPORT_FORMAT.md) for complete documentation on the ZIP export structure, property serialization formats, and naming conventions.

Key highlights:
- **Name sanitization**: Invalid filesystem characters replaced, Windows-reserved names handled
- **Collision handling**: Duplicate names get numbered suffixes (`[1]`, `[2]`, etc.)
- **Type preservation**: Vector3, Color3, UDim2, CFrame, and other Roblox types serialized with type hints
- **Asset tracking**: All content IDs cataloged in `asset_references.json`

## Documentation

- **[EXPORT_FORMAT.md](./EXPORT_FORMAT.md)** - User guide for the ZIP export format
- **[IMPLEMENTATION_NOTES.md](./IMPLEMENTATION_NOTES.md)** - Developer documentation
- **[MANUAL_TEST.md](./MANUAL_TEST.md)** - Testing guide

## License

This project is open source under the MIT License.  
