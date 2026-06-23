import { describe, expect, it } from "vitest";
import { safeUrl } from "../src/islands/url.js";
import { safeCssColor, escapeHtml } from "../src/islands/chart.js";

describe("safeUrl", () => {
  it("allows http/https, mailto, tel, and relative/anchor URLs", () => {
    for (const url of [
      "https://example.com/x?y=1#z",
      "http://localhost:3000/a",
      "mailto:a@b.com",
      "tel:+15551234",
      "/api/file?app=x&path=docs/a.md",
      "./relative/path.md",
      "#anchor",
      "page?q=1",
    ]) {
      expect(safeUrl(url), url).toBe(url);
    }
  });

  it("rejects active and unknown schemes", () => {
    for (const url of [
      "javascript:alert(1)",
      "JavaScript:alert(1)",
      "  javascript:alert(1)",
      "java\tscript:alert(1)",
      "java\nscript:alert(1)",
      "data:text/html,<script>alert(1)</script>",
      "vbscript:msgbox(1)",
      "file:///etc/passwd",
    ]) {
      expect(safeUrl(url), url).toBeNull();
    }
  });

  it("rejects empty / whitespace-only", () => {
    expect(safeUrl("")).toBeNull();
    expect(safeUrl("   ")).toBeNull();
  });
});

describe("safeCssColor", () => {
  it("allows hex, rgb(a), hsl(a), and named colors", () => {
    for (const c of ["#fff", "#22C55E", "#22C55E80", "rgb(1,2,3)", "rgba(1,2,3,0.5)", "hsl(200, 50%, 50%)", "red", "currentColor"]) {
      expect(safeCssColor(c, "x"), c).toBe(c);
    }
  });

  it("falls back for anything that could break out of a style attribute", () => {
    for (const c of [
      'red;"></span><img src=x onerror=alert(1)>',
      "url(javascript:alert(1))",
      "expression(alert(1))",
      "#fff; background-image: url(//evil)",
      "",
    ]) {
      expect(safeCssColor(c, "FALLBACK"), c).toBe("FALLBACK");
    }
  });
});

describe("escapeHtml", () => {
  it("neutralizes an injected tag", () => {
    expect(escapeHtml('<img src=x onerror=alert(1)>')).toBe("&lt;img src=x onerror=alert(1)&gt;");
    expect(escapeHtml('a"b')).toBe("a&quot;b");
  });
});
