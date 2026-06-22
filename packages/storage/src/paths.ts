/**
 * Path confinement — the filesystem boundary every storage operation enforces.
 *
 * A candidate path (absolute or root-relative) must resolve, AFTER following
 * symlinks, to a location inside the project root. This is the chokepoint that
 * stops an absolute path, a `../` traversal, or a symlinked leaf inside an
 * allowed directory from reaching a file outside the app. Confine helpers in
 * the MCP server and runtime layer their own denylists/allowlists on top of
 * this primitive.
 */
import { realpathSync } from "node:fs";
import { isAbsolute, relative, resolve } from "node:path";

export class PathConfinementError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "PathConfinementError";
  }
}

/**
 * Realpath of `p`, or of its nearest existing ancestor when `p` does not yet
 * exist — so confinement holds for not-yet-created files (and for paths that
 * carry a literal glob `*`, which never exists on disk).
 */
export function realpathNearest(p: string): string {
  let dir = resolve(p);
  for (;;) {
    try {
      return realpathSync(dir);
    } catch {
      const parent = resolve(dir, "..");
      if (parent === dir) return dir;
      dir = parent;
    }
  }
}

/**
 * Resolve `candidate` under `root` and assert its real path stays inside the
 * real `root`, following symlinks. Returns the resolved absolute path — joined
 * to `root` as given, so the returned string matches what callers historically
 * saw; only the confinement *decision* uses realpath. Throws
 * `PathConfinementError` on any escape: an absolute path outside root, a `../`
 * traversal, or a symlink whose target leaves the root. The root itself is
 * allowed (listing the project root is legitimate); callers needing "strictly
 * inside" add their own check on the returned path.
 */
export function confineToRoot(root: string, candidate: string): string {
  const abs = isAbsolute(candidate) ? resolve(candidate) : resolve(root, candidate);
  // Decide on the real paths: follow symlinks on `root` (e.g. macOS /tmp →
  // /private/tmp) and on the candidate's leaf, or its nearest existing ancestor
  // for a not-yet-created file (or a literal glob `*`, which never exists).
  const realRel = relative(realpathNearest(root), realpathNearest(abs));
  if (realRel.startsWith("..") || isAbsolute(realRel)) {
    throw new PathConfinementError(`path '${candidate}' resolves outside the project root`);
  }
  return abs;
}
