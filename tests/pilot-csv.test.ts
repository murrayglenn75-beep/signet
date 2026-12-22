import { describe, expect, it } from "vitest";
import { csvCell, toCsv } from "../lib/pilot/csv";

describe("pilot CSV export", () => {
  it("quotes delimiters and quotes", () => {
    expect(csvCell('A, "B"')).toBe('"A, ""B"""');
  });
  it("neutralizes formula prefixes, including leading whitespace", () => {
    for (const value of ["=1+1", "+1", "-1", "@SUM(A1)", "  =1", "\t=1", "\r=1"]) {
      expect(csvCell(value).startsWith("\"'")).toBe(true);
    }
  });
  it("preserves numeric cells and missing values", () => {
    expect(csvCell(-12.5)).toBe('"-12.5"');
    expect(csvCell(null)).toBe('""');
  });
  it("uses CRLF and a header even for an empty export", () => {
    expect(toCsv(["id", "name"], [])).toBe('"id","name"\r\n');
  });
});
