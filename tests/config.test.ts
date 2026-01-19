import { describe, it, expect } from "vitest";
import { loadConfig } from "../src/config";

const baseEnv = {
  HEB_STORE_ID: "1",
  HEB_SHOPPING_CONTEXT: "CURBSIDE_PICKUP",
  HEB_COOKIE_TSV: "name\tvalue\t.heb.com\t/\t2099-01-01T00:00:00.000Z"
};

describe("loadConfig", () => {
  it("throws when required env is missing", () => {
    expect(() => loadConfig({})).toThrow();
  });

  it("parses required env", () => {
    const config = loadConfig(baseEnv);
    expect(config.storeId).toBe(1);
    expect(config.shoppingContext).toBe("CURBSIDE_PICKUP");
    expect(config.cookieTsv).toContain("name");
  });
});
