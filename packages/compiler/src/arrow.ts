import { Bool, Float64, Table, Utf8, tableToIPC, vectorFromArray, type Vector } from "apache-arrow";
import type { Column, QueryResult, Row } from "./index.js";

function numberColumn(rows: Row[], field: string): (number | null)[] {
  return rows.map((row) => {
    const v = row[field];
    if (typeof v === "number") return Number.isFinite(v) ? v : null;
    if (v === null || v === undefined) return null;
    const n = Number(v);
    return Number.isFinite(n) ? n : null;
  });
}

function boolColumn(rows: Row[], field: string): (boolean | null)[] {
  return rows.map((row) => {
    const v = row[field];
    if (typeof v === "boolean") return v;
    return v === null || v === undefined ? null : Boolean(v);
  });
}

function stringColumn(rows: Row[], field: string): (string | null)[] {
  return rows.map((row) => {
    const v = row[field];
    return v === null || v === undefined ? null : String(v);
  });
}

function vectorFor(column: Column, rows: Row[]): Vector {
  if (column.type === "number") {
    // rowsFromReader keeps BIGINT/HUGEINT values beyond Number.MAX_SAFE_INTEGER as
    // strings to avoid precision loss; coercing those to Float64 would round them.
    // If any value arrived as a string, emit the column as Utf8 so the exact
    // integers (ids, counters) survive the wire instead of being silently corrupted.
    if (rows.some((row) => typeof row[column.name] === "string")) {
      return vectorFromArray(stringColumn(rows, column.name), new Utf8());
    }
    return vectorFromArray(numberColumn(rows, column.name), new Float64());
  }
  if (column.type === "boolean") return vectorFromArray(boolColumn(rows, column.name), new Bool());
  return vectorFromArray(stringColumn(rows, column.name), new Utf8());
}

/**
 * Encodes a JSON query result as an Arrow IPC stream. Dates and unmapped types are
 * carried as Utf8 so the wire format is lossless for display; Perspective parses the
 * stream zero-copy on the client.
 */
export function queryResultToArrowIPC(result: QueryResult): Uint8Array {
  const vectors: Record<string, Vector> = {};
  for (const column of result.columns) vectors[column.name] = vectorFor(column, result.rows);
  return tableToIPC(new Table(vectors), "stream");
}
