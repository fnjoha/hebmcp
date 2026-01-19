import { describe, it, expect } from "vitest";
import { parseCookieTsv } from "../src/heb/cookies";

describe("parseCookieTsv", () => {
  it("builds a Cookie header from TSV", () => {
    const tsv = [
      "A\t1\t.heb.com\t/\t2099-01-01T00:00:00.000Z",
      "B\t2\t.heb.com\t/\t2099-01-01T00:00:00.000Z"
    ].join("\n");
    expect(parseCookieTsv(tsv)).toBe("A=1; B=2");
  });

  it("skips expired cookies", () => {
    const tsv = "A\t1\t.heb.com\t/\t2000-01-01T00:00:00.000Z";
    expect(() => parseCookieTsv(tsv)).toThrow();
  });
});
