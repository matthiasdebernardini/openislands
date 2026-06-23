import { describe, expect, it } from "vitest";
import { toNumber } from "../src/islands/format.js";
import { buildRadarData } from "../src/islands/CompareRadar.js";
import { buildHeatmapData } from "../src/islands/DistributionHeatmap.js";

describe("toNumber", () => {
  it("returns finite numbers and parses numeric strings", () => {
    expect(toNumber(42)).toBe(42);
    expect(toNumber("3.5")).toBe(3.5);
    expect(toNumber(null)).toBeNull();
    expect(toNumber("nope")).toBeNull();
  });

  it("drops non-finite values (NaN and ±Infinity) so charts can't ingest them", () => {
    expect(toNumber(Infinity)).toBeNull();
    expect(toNumber(-Infinity)).toBeNull();
    expect(toNumber("Infinity")).toBeNull();
    expect(toNumber(NaN)).toBeNull();
  });
});

describe("non-finite data does not reach the chart options", () => {
  it("radar treats an Infinity metric as missing (axis max and series value stay finite)", () => {
    const data = buildRadarData({ metrics: ["a", "b"] }, [{ a: "Infinity", b: 5 }]);
    for (const ind of data.indicators) expect(Number.isFinite(ind.max)).toBe(true);
    for (const s of data.series) for (const v of s.value) expect(Number.isFinite(v)).toBe(true);
  });

  it("heatmap never emits a non-finite cell/min/max", () => {
    const data = buildHeatmapData({ x: "x", y: "y", value: "v" }, [
      { x: "a", y: "p", v: "Infinity" },
      { x: "b", y: "q", v: 3 },
    ]);
    expect(Number.isFinite(data.min) && Number.isFinite(data.max)).toBe(true);
    for (const [, , value] of data.cells) expect(Number.isFinite(value)).toBe(true);
  });
});
