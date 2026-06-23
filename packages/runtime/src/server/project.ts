import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { type Manifest, validateManifest } from "@openislands/schema";

/** The absolute path to the user's project, set by `openislands serve` (M2.4). */
export function projectDir(): string {
  const dir = process.env.OPENISLANDS_PROJECT_DIR;
  if (!dir)
    throw new Error(
      "OPENISLANDS_PROJECT_DIR is not set — the runtime must be booted by `openislands serve`",
    );
  return dir;
}

export interface LoadedManifest {
  manifest: Manifest;
  errors: { page: string; index: number; type: string; field?: string; message: string }[];
}

/**
 * Read and validate the project's manifest server-side. A failed read or an
 * invalid manifest is not a crash: errors flow to the UI so the page still
 * renders and tells the user what their agent must fix.
 */
export function loadManifest(dir: string): LoadedManifest {
  const path = join(dir, "app", "manifest.json");
  if (!existsSync(path)) {
    return {
      manifest: { version: 1, title: "OpenIslands", datasets: {}, pages: [] },
      errors: [{ page: "-", index: -1, type: "-", message: `no manifest at ${path}` }],
    };
  }

  const fallback: Manifest = { version: 1, title: "OpenIslands", datasets: {}, pages: [] };
  let raw: unknown;
  try {
    raw = JSON.parse(readFileSync(path, "utf8"));
  } catch (err) {
    // A half-written or malformed manifest must surface as the error UI, not a 500
    // — especially in workspace mode, where one bad app shouldn't break the listing.
    return {
      manifest: fallback,
      errors: [{ page: "-", index: -1, type: "-", message: `manifest.json is not valid JSON: ${(err as Error).message}` }],
    };
  }
  const result = validateManifest(raw);
  if (!result.ok || !result.manifest) {
    return { manifest: fallback, errors: result.errors };
  }
  return { manifest: result.manifest, errors: [] };
}
