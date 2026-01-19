import { describe, it, expect } from "vitest";
import { camelizeKeysDeep, filterProducts } from "../src/heb/mappers";

describe("camelizeKeysDeep", () => {
  it("converts nested keys", () => {
    const input = { hello_world: { nested_key: 1 } };
    expect(camelizeKeysDeep(input)).toEqual({ helloWorld: { nestedKey: 1 } });
  });

  it("preserves __typename", () => {
    const input = { __typename: "Product", foo_bar: true };
    expect(camelizeKeysDeep(input)).toEqual({ __typename: "Product", fooBar: true });
  });
});

describe("filterProducts", () => {
  it("keeps only Product items", () => {
    const items = [
      { __typename: "Product", id: "1" },
      { __typename: "SponsoredBanner", id: "2" }
    ];
    expect(filterProducts(items)).toEqual([{ __typename: "Product", id: "1" }]);
  });
});
