import { describe, it, expect } from "vitest";
import { searchItems } from "../src/heb/search";

describe("searchItems", () => {
  it("sends searchPageLayout in variables", async () => {
    let captured: any = null;
    const client = {
      request: async (body: any) => {
        captured = body;
        return {
          data: {
            productSearchItems: {
              searchGrid: { items: [] }
            }
          }
        };
      }
    };
    await searchItems(client as any, {
      query: "milk",
      page: 1,
      pageSize: 24,
      storeId: 1,
      shoppingContext: "CURBSIDE_PICKUP",
      searchPageLayout: "WEB_SEARCH_PAGE_LAYOUT"
    } as any);
    expect(captured?.variables).toBeDefined();
    expect(captured.variables.searchPageLayout).toBe("WEB_SEARCH_PAGE_LAYOUT");
  });

  it("maps page and preserves supported pageSize values", async () => {
    let captured: any = null;
    const client = {
      request: async (body: any) => {
        captured = body;
        return {
          data: {
            productSearchItems: {
              searchGrid: { items: [] }
            }
          }
        };
      }
    };
    await searchItems(client as any, {
      query: "milk",
      page: 2,
      pageSize: 48,
      storeId: 1,
      shoppingContext: "CURBSIDE_PICKUP"
    });
    expect(captured?.variables?.params?.pageIndex).toBe(2);
    expect(captured?.variables?.params?.pageSize).toBe(48);
  });

  it("normalizes small pageSize values to 24", async () => {
    let captured: any = null;
    const client = {
      request: async (body: any) => {
        captured = body;
        return {
          data: {
            productSearchItems: {
              searchGrid: { items: [] }
            }
          }
        };
      }
    };
    await searchItems(client as any, {
      query: "milk",
      page: 0,
      pageSize: 5,
      storeId: 1,
      shoppingContext: "CURBSIDE_PICKUP"
    });
    expect(captured?.variables?.params?.pageSize).toBe(24);
  });

  it("filters to Product items only", async () => {
    const client = {
      request: async () => ({
        data: {
          productSearchItems: {
            searchGrid: {
              items: [
                { __typename: "Product", id: "1" },
                { __typename: "SponsoredBanner", id: "2" }
              ]
            }
          }
        }
      })
    };
    const items = await searchItems(client as any, {
      query: "milk",
      page: 1,
      pageSize: 24,
      storeId: 1,
      shoppingContext: "CURBSIDE_PICKUP"
    });
    expect(items).toEqual([{ __typename: "Product", id: "1" }]);
  });
});
