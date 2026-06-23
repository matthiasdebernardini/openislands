/**
 * URL-scheme allowlist for any href/src/window.open built from untrusted content
 * (manifest config, markdown sources, pasted editor links). Only http/https,
 * mailto/tel, and same-origin relative/anchor URLs are allowed; an active scheme
 * such as `javascript:` or `data:` is rejected so a link can't execute script in
 * the OpenIslands origin.
 */
const SAFE_SCHEME = /^(https?|mailto|tel)$/i;

/** Returns `raw` if it is a safe URL to navigate to, else `null`. */
export function safeUrl(raw: string): string | null {
  const url = raw.trim();
  if (!url) return null;
  // Detect a leading scheme on a copy with control chars + whitespace stripped,
  // so `java\tscript:` / ` javascript:` can't smuggle an active scheme past us.
  // eslint-disable-next-line no-control-regex
  const probe = url.replace(/[\u0000-\u0020]+/g, "");
  const scheme = /^([a-z][a-z0-9+.-]*):/i.exec(probe);
  if (!scheme) return url; // no scheme → relative path / anchor → same-origin, safe
  return SAFE_SCHEME.test(scheme[1]!) ? url : null;
}
