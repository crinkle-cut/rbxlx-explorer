# RBXLX Export Format Documentation

## Overview

The RBXLX Explorer exports Roblox place files as ZIP archives containing a human-readable filesystem representation of the Instance hierarchy. This format makes it easy to view, edit, and version-control Roblox projects using standard text editors and tools.

## Directory Structure

The exported ZIP contains:

```
project.zip/
├── manifest.json                          # Export metadata
├── asset_references.json                  # Asset ID catalog (if applicable)
├── Workspace [Workspace]/
│   ├── properties.json
│   ├── Part [Part]/
│   │   ├── properties.json
│   │   └── Script [Script]/
│   │       ├── properties.json
│   │       └── script.lua
│   └── Model [Model]/
│       ├── properties.json
│       └── ...
└── ReplicatedStorage [ReplicatedStorage]/
    ├── properties.json
    └── ModuleScript [ModuleScript]/
        ├── properties.json
        └── ModuleScript.lua
```

## Naming Convention

### Folder Names

Each Instance is represented as a folder with the format:

```
<Name> [<ClassName>]
```

- **Name**: The Instance's Name property, sanitized for filesystem compatibility
- **ClassName**: The Roblox class name (Part, Script, Model, etc.)

#### Name Sanitization

- Invalid filesystem characters (`< > : " | ? * \ /` and control characters) are replaced with `_`
- Windows reserved names (CON, PRN, AUX, NUL, COM1-9, LPT1-9) are prefixed with `_`
- Leading and trailing dots and spaces are removed
- Empty or whitespace-only names default to the ClassName
- Names longer than 200 characters are truncated

#### Collision Handling

When multiple Instances have identical names and classes under the same parent:

```
Part [Part]
Part [Part] [1]
Part [Part] [2]
```

## File Types

### Script Files

Scripts are exported as UTF-8 plaintext `.lua` files:

- **Script** and **LocalScript**: `script.lua`
- **ModuleScript**: `ModuleScript.lua`

Empty or missing script content generates:

```lua
-- Empty Script
-- Created: 2024-01-15T10:30:00.000Z
```

### Properties Files

Each Instance folder contains a `properties.json` file with all non-script properties.

#### Property Serialization

**Primitives**:
```json
{
  "Name": "MyPart",
  "Anchored": true,
  "Transparency": 0.5
}
```

**Enums** (token):
```json
{
  "Shape": "Ball"
}
```

**BrickColor**:
```json
{
  "BrickColor": {
    "type": "BrickColor",
    "value": 21
  }
}
```

**Color3**:
```json
{
  "Color": {
    "type": "Color3",
    "value": [1, 0, 0]
  }
}
```

**Vector2**:
```json
{
  "Position": {
    "type": "Vector2",
    "value": [100, 50]
  }
}
```

**Vector3**:
```json
{
  "Size": {
    "type": "Vector3",
    "value": [4, 1, 2]
  }
}
```

**UDim2**:
```json
{
  "Position": {
    "type": "UDim2",
    "scale": [0.5, 0.5],
    "offset": [0, 0]
  }
}
```

**CFrame** (CoordinateFrame):
```json
{
  "CFrame": {
    "type": "CFrame",
    "components": [0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1]
  }
}
```

**PhysicalProperties**:
```json
{
  "CustomPhysicalProperties": {
    "type": "PhysicalProperties",
    "Density": 0.7,
    "Friction": 0.3,
    "Elasticity": 0.5,
    "FrictionWeight": 1,
    "ElasticityWeight": 1
  }
}
```

**Object References** (Ref):
```json
{
  "Target": {
    "type": "Ref",
    "referent": "RBX1234567890"
  }
}
```

**Asset IDs** (Content):
```json
{
  "TextureID": "rbxassetid://123456789",
  "MeshId": "http://www.roblox.com/asset/?id=987654321"
}
```

## Root Files

### manifest.json

Export metadata and name mapping:

```json
{
  "version": "1.0",
  "timestamp": "2024-01-15T10:30:00.000Z",
  "originalFileName": "project",
  "nameMapping": [
    {
      "originalName": "Workspace",
      "className": "Workspace",
      "exportedName": "Workspace [Workspace]",
      "id": "RBX0"
    }
  ],
  "namingRules": {
    "format": "<sanitized-Name> [<ClassName>]",
    "collision_strategy": "append [n] suffix",
    "sanitization": "replace invalid chars with underscore"
  }
}
```

### asset_references.json

Catalog of all asset/content IDs discovered (created only if assets are present):

```json
[
  {
    "instancePath": "/Workspace/Part [Part]",
    "propertyName": "TextureID",
    "assetId": "rbxassetid://123456789"
  },
  {
    "instancePath": "/Workspace/Model [Model]/Sound [Sound]",
    "propertyName": "SoundId",
    "assetId": "rbxassetid://987654321"
  }
]
```

## Import Compatibility

While this exporter produces a readable filesystem representation, it is designed for:

- **Human editing**: Use your favorite text editor to modify scripts and properties
- **Version control**: Track changes in Git with meaningful diffs
- **Code review**: Easily review script changes in pull requests
- **Tooling integration**: Build custom tools that read/analyze Roblox projects

**Note**: This format is not directly importable back into Roblox Studio. A companion importer would need to reconstruct the RBXLX format from these files.

## Edge Cases

- **Duplicate names**: Automatically numbered with `[n]` suffix
- **Invalid characters**: Replaced with underscores
- **Reserved names**: Prefixed with underscore
- **Empty scripts**: Generated with comment header
- **Missing properties**: Omitted from properties.json
- **Long paths**: Component names truncated to 200 characters

## Version History

- **1.0** (2024): Initial export format specification
