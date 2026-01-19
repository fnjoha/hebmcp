import { describe, it, expect } from "vitest";
import { addToCart } from "../src/heb/cart";

describe("addToCart", () => {
  it("posts addItemToCartV2 mutation", async () => {
    let captured: any = null;
    const client = {
      request: async (body: any) => {
        captured = body;
        return {
          data: { addItemToCartV2: { __typename: "Cart" } }
        };
      }
    };
    const result = await addToCart(client as any, {
      productId: "100",
      skuId: "200",
      quantity: 1
    });
    expect(result.__typename).toBe("Cart");
    expect(captured?.query).toContain("mutation cartItemV2");
    expect(captured?.query).not.toContain("userIsLoggedIn");
  });
});
