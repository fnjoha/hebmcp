import { addToCart } from "./heb/cart";
import { searchItems } from "./heb/search";

type ToolRouterDeps = {
  client: { request: (body: any) => Promise<any> };
  storeId: number;
  shoppingContext: string;
};

type ToolDefinition = {
  name: string;
  description: string;
  inputSchema: Record<string, unknown>;
};

export function buildToolRouter(deps: ToolRouterDeps) {
  const tools: ToolDefinition[] = [
    {
      name: "searchItems",
      description: "Search HEB products and return Product items only.",
      inputSchema: {
        type: "object",
        properties: {
          query: { type: "string" },
          page: { type: "integer" },
          pageSize: { type: "integer" }
        },
        required: ["query"]
      }
    },
    {
      name: "addToCart",
      description: "Add an item to the HEB cart.",
      inputSchema: {
        type: "object",
        properties: {
          productId: { type: "string" },
          skuId: { type: "string" },
          purchasePreferenceId: { type: "string" },
          quantity: { type: "integer" },
          weight: { type: "number" },
          note: { type: "string" },
          allowSubstitution: { type: "boolean" },
          parentOrderId: { type: "string" }
        },
        required: ["productId", "skuId"]
      }
    }
  ];

  async function callTool(name: string, args: Record<string, unknown>) {
    if (name === "searchItems") {
      return searchItems(deps.client, {
        query: String(args.query ?? ""),
        page: Number(args.page ?? 0),
        pageSize: Number(args.pageSize ?? 24),
        storeId: deps.storeId,
        shoppingContext: deps.shoppingContext
      });
    }
    if (name === "addToCart") {
      return addToCart(deps.client, args as any);
    }
    throw new Error(`Unknown tool: ${name}`);
  }

  return { tools, callTool };
}
