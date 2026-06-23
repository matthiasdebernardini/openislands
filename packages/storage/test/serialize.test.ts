import { describe, expect, it } from "vitest";
import { runExclusive } from "../src/serialize.js";

describe("runExclusive", () => {
  it("serializes operations on the same key, in call order", async () => {
    const log: string[] = [];
    const op = (label: string, ms: number) =>
      runExclusive("k", async () => {
        log.push(`start ${label}`);
        await new Promise((r) => setTimeout(r, ms));
        log.push(`end ${label}`);
      });
    // a is slow, b is fast — without the lock b would finish before a.
    await Promise.all([op("a", 30), op("b", 1)]);
    expect(log).toEqual(["start a", "end a", "start b", "end b"]);
  });

  it("runs different keys concurrently", async () => {
    const log: string[] = [];
    await Promise.all([
      runExclusive("x", async () => {
        await new Promise((r) => setTimeout(r, 20));
        log.push("x");
      }),
      runExclusive("y", async () => {
        log.push("y"); // y is instant and must not wait for x
      }),
    ]);
    expect(log).toEqual(["y", "x"]);
  });

  it("does not let one failure block the next caller", async () => {
    await expect(runExclusive("z", async () => Promise.reject(new Error("boom")))).rejects.toThrow("boom");
    const ok = await runExclusive("z", async () => 42);
    expect(ok).toBe(42);
  });
});
