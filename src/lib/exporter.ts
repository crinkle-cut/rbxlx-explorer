/* eslint-disable @typescript-eslint/no-explicit-any */
import JSZip from "jszip";
import { TreeNode, RBXLXProperty } from "@/types/rbxlx";

// ——————————————————————————————————————————————
// Types for export structures
// ——————————————————————————————————————————————

export interface ExportedProperty {
  [key: string]: any;
}

export interface ManifestEntry {
  originalName: string;
  className: string;
  exportedName: string;
  id: string;
}

export interface ExportManifest {
  version: string;
  timestamp: string;
  originalFileName?: string;
  nameMapping: ManifestEntry[];
  namingRules: {
    format: string;
    collision_strategy: string;
    sanitization: string;
  };
}

export interface AssetReference {
  instancePath: string;
  propertyName: string;
  assetId: string;
}

// ——————————————————————————————————————————————
// Windows reserved names and invalid characters
// ——————————————————————————————————————————————

const WINDOWS_RESERVED_NAMES = new Set([
  "CON",
  "PRN",
  "AUX",
  "NUL",
  "COM1",
  "COM2",
  "COM3",
  "COM4",
  "COM5",
  "COM6",
  "COM7",
  "COM8",
  "COM9",
  "LPT1",
  "LPT2",
  "LPT3",
  "LPT4",
  "LPT5",
  "LPT6",
  "LPT7",
  "LPT8",
  "LPT9",
]);

const INVALID_FILENAME_CHARS = /[<>:"|?*\\/\x00-\x1f]/g;

// ——————————————————————————————————————————————
// Name sanitization
// ——————————————————————————————————————————————

export function sanitizeName(name: string): string {
  if (!name || name.trim() === "") {
    return "Unnamed";
  }

  let sanitized = name.trim().replace(INVALID_FILENAME_CHARS, "_");

  // Remove leading/trailing dots and spaces (Windows doesn't allow these)
  sanitized = sanitized.replace(/^[.\s]+|[.\s]+$/g, "");

  // Check for Windows reserved names
  const upperName = sanitized.split(".")[0].toUpperCase();
  if (WINDOWS_RESERVED_NAMES.has(upperName)) {
    sanitized = `_${sanitized}`;
  }

  // Truncate if too long (leave room for suffixes and extensions)
  if (sanitized.length > 200) {
    sanitized = sanitized.substring(0, 200);
  }

  return sanitized || "Unnamed";
}

// ——————————————————————————————————————————————
// Generate folder name for an Instance
// ——————————————————————————————————————————————

export function generateFolderName(
  node: TreeNode,
  existingNames: Set<string>
): string {
  const baseName = sanitizeName(node.name || node.class);
  const folderName = `${baseName} [${node.class}]`;

  // Handle collisions
  let counter = 1;
  let finalName = folderName;
  while (existingNames.has(finalName)) {
    finalName = `${folderName} [${counter}]`;
    counter++;
  }

  existingNames.add(finalName);
  return finalName;
}

// ——————————————————————————————————————————————
// Serialize property with type hints
// ——————————————————————————————————————————————

export function serializeProperty(prop: RBXLXProperty): any {
  const { type, value } = prop;

  // Handle primitives
  if (
    type === "string" ||
    type === "bool" ||
    type === "int" ||
    type === "float" ||
    type === "double"
  ) {
    if (type === "bool") {
      return value === true || value === "true";
    }
    if (type === "int" || type === "float" || type === "double") {
      const numValue = typeof value === "number" ? value : parseFloat(value);
      return isNaN(numValue) ? 0 : numValue;
    }
    return value;
  }

  // Handle enums (token type)
  if (type === "token") {
    // Return enum as a readable string
    return typeof value === "string" ? value : String(value);
  }

  // Handle BrickColor
  if (type === "BrickColor") {
    return {
      type: "BrickColor",
      value: typeof value === "number" ? value : parseInt(value),
    };
  }

  // Handle Color3
  if (type === "Color3") {
    if (typeof value === "object" && "R" in value) {
      return {
        type: "Color3",
        value: [value.R, value.G, value.B],
      };
    }
    return { type: "Color3", value };
  }

  // Handle Vector2
  if (type === "Vector2") {
    if (typeof value === "string") {
      const parts = value.split(/[,\s]+/).map(Number);
      return {
        type: "Vector2",
        value: parts,
      };
    }
    if (typeof value === "object" && "X" in value) {
      return {
        type: "Vector2",
        value: [value.X, value.Y],
      };
    }
    return { type: "Vector2", value };
  }

  // Handle Vector3
  if (type === "Vector3") {
    if (typeof value === "string") {
      const parts = value.split(/[,\s]+/).map(Number);
      return {
        type: "Vector3",
        value: parts,
      };
    }
    if (typeof value === "object" && "X" in value) {
      return {
        type: "Vector3",
        value: [value.X, value.Y, value.Z],
      };
    }
    return { type: "Vector3", value };
  }

  // Handle UDim
  if (type === "UDim") {
    if (typeof value === "object" && "Scale" in value) {
      return {
        type: "UDim",
        scale: value.Scale,
        offset: value.Offset,
      };
    }
    return { type: "UDim", value };
  }

  // Handle UDim2
  if (type === "UDim2") {
    if (typeof value === "object") {
      return {
        type: "UDim2",
        scale: [value.XScale ?? 0, value.YScale ?? 0],
        offset: [value.XOffset ?? 0, value.YOffset ?? 0],
      };
    }
    return { type: "UDim2", value };
  }

  // Handle CFrame (CoordinateFrame)
  if (type === "CoordinateFrame") {
    if (typeof value === "string") {
      const components = value.split(/\s+/).map(Number);
      return {
        type: "CFrame",
        components,
      };
    }
    return { type: "CFrame", value };
  }

  // Handle NumberSequence
  if (type === "NumberSequence") {
    return { type: "NumberSequence", value };
  }

  // Handle ColorSequence
  if (type === "ColorSequence") {
    return { type: "ColorSequence", value };
  }

  // Handle PhysicalProperties
  if (type === "PhysicalProperties") {
    if (typeof value === "string") {
      const lowerVal = value.toLowerCase().trim();
      if (lowerVal === "true" || lowerVal === "false") {
        return { type: "PhysicalProperties", CustomPhysics: lowerVal === "true" };
      }
      // Parse density, friction, elasticity, etc.
      const parts = value.split(/\s+/).map(Number);
      if (parts.length >= 5) {
        return {
          type: "PhysicalProperties",
          Density: parts[0],
          Friction: parts[1],
          Elasticity: parts[2],
          FrictionWeight: parts[3],
          ElasticityWeight: parts[4],
        };
      }
    }
    return { type: "PhysicalProperties", value };
  }

  // Handle Content (asset IDs)
  if (type === "Content") {
    return value;
  }

  // Handle Ref (object references)
  if (type === "Ref") {
    return {
      type: "Ref",
      referent: value,
    };
  }

  // Default: return raw value with type hint
  return {
    type,
    value,
  };
}

// ——————————————————————————————————————————————
// Build properties.json for a node
// ——————————————————————————————————————————————

export function buildPropertiesJson(node: TreeNode): Record<string, any> {
  const properties: Record<string, any> = {};

  if (node.properties) {
    for (const prop of node.properties) {
      // Skip Source property for scripts (it's in the .lua file)
      if (
        node.isScript &&
        prop.name === "Source" &&
        prop.type === "ProtectedString"
      ) {
        continue;
      }

      properties[prop.name] = serializeProperty(prop);
    }
  }

  return properties;
}

// ——————————————————————————————————————————————
// Check if node is a script type
// ——————————————————————————————————————————————

function isScriptClass(className: string): boolean {
  return (
    className === "Script" ||
    className === "LocalScript" ||
    className === "ModuleScript"
  );
}

// ——————————————————————————————————————————————
// Get script filename based on class
// ——————————————————————————————————————————————

function getScriptFileName(className: string): string {
  if (className === "ModuleScript") {
    return "ModuleScript.lua";
  }
  return "script.lua";
}

// ——————————————————————————————————————————————
// Collect asset references from properties
// ——————————————————————————————————————————————

function collectAssetReferences(
  node: TreeNode,
  path: string,
  assetRefs: AssetReference[]
): void {
  if (!node.properties) return;

  const assetProperties = [
    "TextureID",
    "MeshId",
    "SoundId",
    "ImageId",
    "Texture",
    "Image",
    "SkyboxBk",
    "SkyboxDn",
    "SkyboxFt",
    "SkyboxLf",
    "SkyboxRt",
    "SkyboxUp",
  ];

  for (const prop of node.properties) {
    if (
      (prop.type === "Content" || assetProperties.includes(prop.name)) &&
      prop.value
    ) {
      const assetId = String(prop.value).trim();
      if (assetId && assetId !== "") {
        assetRefs.push({
          instancePath: path,
          propertyName: prop.name,
          assetId,
        });
      }
    }
  }
}

// ——————————————————————————————————————————————
// Build filesystem tree and populate ZIP
// ——————————————————————————————————————————————

export async function buildFilesystemTree(
  nodes: TreeNode[],
  zip: JSZip,
  currentPath: string,
  nameMapping: ManifestEntry[],
  assetRefs: AssetReference[],
  existingNames: Set<string> = new Set()
): Promise<void> {
  for (const node of nodes) {
    const folderName = generateFolderName(node, existingNames);
    const nodePath = currentPath ? `${currentPath}/${folderName}` : folderName;
    const nodeDisplayPath = `/${nodePath}`;

    // Add to name mapping if there was a transformation
    nameMapping.push({
      originalName: node.name,
      className: node.class,
      exportedName: folderName,
      id: node.id,
    });

    // Collect asset references
    collectAssetReferences(node, nodeDisplayPath, assetRefs);

    // Create the folder
    const folder = zip.folder(nodePath);
    if (!folder) {
      throw new Error(`Failed to create folder: ${nodePath}`);
    }

    // Handle scripts: write .lua file
    if (node.isScript && isScriptClass(node.class)) {
      const scriptFileName = getScriptFileName(node.class);
      let scriptContent = node.content || "";
      
      // Handle empty or whitespace-only scripts
      if (!scriptContent || scriptContent.trim() === "") {
        scriptContent = `-- Empty ${node.class}\n-- Created: ${new Date().toISOString()}\n`;
      }
      
      folder.file(scriptFileName, scriptContent);
    }

    // Write properties.json
    const properties = buildPropertiesJson(node);
    folder.file("properties.json", JSON.stringify(properties, null, 2));

    // Recursively process children
    if (node.children && node.children.length > 0) {
      const childNames = new Set<string>();
      await buildFilesystemTree(
        node.children,
        zip,
        nodePath,
        nameMapping,
        assetRefs,
        childNames
      );
    }
  }
}

// ——————————————————————————————————————————————
// Main export function
// ——————————————————————————————————————————————

export async function exportToZip(
  tree: TreeNode[],
  fileName?: string,
  onProgress?: (message: string) => void
): Promise<Blob> {
  onProgress?.("Initializing export...");

  const zip = new JSZip();
  const nameMapping: ManifestEntry[] = [];
  const assetRefs: AssetReference[] = [];

  // Build the filesystem tree
  onProgress?.("Building filesystem tree...");
  const rootNames = new Set<string>();
  await buildFilesystemTree(tree, zip, "", nameMapping, assetRefs, rootNames);

  // Create manifest.json
  onProgress?.("Creating manifest...");
  const manifest: ExportManifest = {
    version: "1.0",
    timestamp: new Date().toISOString(),
    originalFileName: fileName,
    nameMapping,
    namingRules: {
      format: "<sanitized-Name> [<ClassName>]",
      collision_strategy: "append [n] suffix",
      sanitization: "replace invalid chars with underscore",
    },
  };
  zip.file("manifest.json", JSON.stringify(manifest, null, 2));

  // Create asset_references.json
  if (assetRefs.length > 0) {
    onProgress?.("Collecting asset references...");
    zip.file("asset_references.json", JSON.stringify(assetRefs, null, 2));
  }

  // Generate the ZIP
  onProgress?.("Generating ZIP file...");
  const blob = await zip.generateAsync(
    {
      type: "blob",
      compression: "DEFLATE",
      compressionOptions: {
        level: 6,
      },
    },
    (metadata) => {
      const percent = metadata.percent.toFixed(0);
      onProgress?.(`Compressing... ${percent}%`);
    }
  );

  onProgress?.("Export complete!");
  return blob;
}
