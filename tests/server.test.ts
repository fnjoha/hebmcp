import { describe, it, expect } from "vitest";
import { buildToolRouter } from "../src/server";

describe("buildToolRouter", () => {
  it("exposes searchItems and addToCart", () => {
    const router = buildToolRouter({
      client: { request: async () => ({}) },
      storeId: 1,
      shoppingContext: "CURBSIDE_PICKUP"
    });
    const toolNames = router.tools.map((tool) => tool.name);
    expect(toolNames).toEqual(["searchItems", "addToCart"]);
  });

  it("defaults page to 0 when not provided", async () => {
    let captured: any = null;
    const router = buildToolRouter({
      client: {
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
      },
      storeId: 1,
      shoppingContext: "CURBSIDE_PICKUP"
    });

    await router.callTool("searchItems", { query: "milk" });

    expect(captured?.variables?.params?.pageIndex).toBe(0);
    expect(captured?.variables?.params?.pageSize).toBe(24);
  });
});
