import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { loadManifest } from "../src/server/project.js";

const dirs: string[] = [];
afterEach(() => {
  for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true });
});

function project(manifestJson: string): string {
  const dir = mkdtempSync(join(tmpdir(), "oi-project-"));
  mkdirSync(join(dir, "app"), { recursive: true });
  writeFileSync(join(dir, "app", "manifest.json"), manifestJson);
  dirs.push(dir);
  return dir;
}

describe("loadManifest", () => {
  it("returns the fallback manifest + a parse error for malformed JSON, never throws", () => {
    const dir = project("{ this is not valid json ");
    const result = loadManifest(dir); // must not throw — the page renders the error UI
    expect(result.manifest.title).toBe("OpenIslands"); // fallback
    expect(result.errors.some((e) => /not valid JSON/.test(e.message))).toBe(true);
  });

  it("loads a valid manifest with no errors", () => {
    const dir = project(JSON.stringify({ version: 1, title: "T", datasets: {}, pages: [] }));
    const result = loadManifest(dir);
    expect(result.errors).toEqual([]);
    expect(result.manifest.title).toBe("T");
  });
});
