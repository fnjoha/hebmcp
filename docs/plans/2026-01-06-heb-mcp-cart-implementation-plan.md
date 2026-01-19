# HEB MCP Cart Server Implementation Plan

> **For Codex:** REQUIRED SUB-SKILL: Use executing-plans to implement this plan task-by-task.

**Goal:** Implement an MCP (stdio) server that searches HEB products and adds items to the cart via the HEB GraphQL API using a cookie TSV and env defaults.

**Architecture:** A small TypeScript Node.js server loads env config and cookie TSV at startup, then exposes `searchItems` and `addToCart` tools. GraphQL requests are posted to `https://www.heb.com/graphql` with the cookie header, and responses are camelCased and filtered to Product items.

**Tech Stack:** Node.js, TypeScript, @modelcontextprotocol/sdk, zod, vitest

---

### Task 1: Bootstrap tooling and test harness

**Files:**
- Create: `package.json`
- Create: `tsconfig.json`
- Create: `vitest.config.ts`
- Create: `tests/smoke.test.ts`

**Step 1: Write a failing smoke test**

```ts
import { describe, it, expect } from "vitest";

describe("smoke", () => {
  it("fails until tests are wired", () => {
    expect(true).toBe(false);
  });
});
```

**Step 2: Create project config**

```json
{
  "name": "heb-mcp",
  "version": "0.1.0",
  "private": true,
  "type": "module",
  "scripts": {
    "build": "tsc -p tsconfig.json",
    "dev": "tsx src/index.ts",
    "start": "node dist/index.js",
    "test": "vitest run"
  },
  "dependencies": {
    "@modelcontextprotocol/sdk": "^1.0.0",
    "zod": "^3.24.0"
  },
  "devDependencies": {
    "@types/node": "^20.11.0",
    "tsx": "^4.7.0",
    "typescript": "^5.4.0",
    "vitest": "^1.5.0"
  }
}
```

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "NodeNext",
    "moduleResolution": "NodeNext",
    "lib": ["ES2022", "DOM"],
    "outDir": "dist",
    "rootDir": "src",
    "strict": true,
    "esModuleInterop": true,
    "forceConsistentCasingInFileNames": true,
    "skipLibCheck": true
  },
  "include": ["src", "tests"]
}
```

```ts
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node"
  }
});
```

**Step 3: Install dependencies**

Run: `npm install`
Expected: exit 0

**Step 4: Run tests to confirm failure**

Run: `npm test`
Expected: FAIL with the smoke test assertion

**Step 5: Fix smoke test**

```ts
import { describe, it, expect } from "vitest";

describe("smoke", () => {
  it("runs", () => {
    expect(true).toBe(true);
  });
});
```

**Step 6: Run tests to confirm pass**

Run: `npm test`
Expected: PASS

**Step 7: Commit**

```bash
git add package.json tsconfig.json vitest.config.ts tests/smoke.test.ts
git commit -m "chore: bootstrap tooling"
```

---

### Task 2: Add config loader for required env defaults

**Files:**
- Create: `src/config.ts`
- Create: `tests/config.test.ts`

**Step 1: Write failing tests**

```ts
import { describe, it, expect } from "vitest";
import { loadConfig } from "../src/config";

const baseEnv = {
  HEB_STORE_ID: "YOUR_STORE_ID",
  HEB_SHOPPING_CONTEXT: "CURBSIDE_PICKUP",
  HEB_SEARCH_PAGE_LAYOUT: "SEARCH",
  HEB_COOKIE_TSV: "name\tvalue\t.heb.com\t/\t2099-01-01T00:00:00.000Z"
};

describe("loadConfig", () => {
  it("throws when required env is missing", () => {
    expect(() => loadConfig({})).toThrow();
  });

  it("parses required env", () => {
    const config = loadConfig(baseEnv);
    expect(config.storeId).toBe(YOUR_STORE_ID);
    expect(config.shoppingContext).toBe("CURBSIDE_PICKUP");
    expect(config.searchPageLayout).toBe("SEARCH");
    expect(config.cookieTsv).toContain("name");
  });
});
```

**Step 2: Run tests to confirm failure**

Run: `npm test`
Expected: FAIL with "loadConfig is not defined"

**Step 3: Implement config loader**

```ts
import { z } from "zod";

const configSchema = z.object({
  HEB_STORE_ID: z.string().min(1),
  HEB_SHOPPING_CONTEXT: z.string().min(1),
  HEB_SEARCH_PAGE_LAYOUT: z.string().min(1),
  HEB_COOKIE_TSV: z.string().min(1)
});

export type HebConfig = {
  storeId: number;
  shoppingContext: string;
  searchPageLayout: string;
  cookieTsv: string;
};

export function loadConfig(env: NodeJS.ProcessEnv): HebConfig {
  const parsed = configSchema.parse(env);
  return {
    storeId: Number(parsed.HEB_STORE_ID),
    shoppingContext: parsed.HEB_SHOPPING_CONTEXT,
    searchPageLayout: parsed.HEB_SEARCH_PAGE_LAYOUT,
    cookieTsv: parsed.HEB_COOKIE_TSV
  };
}
```

**Step 4: Run tests to confirm pass**

Run: `npm test`
Expected: PASS

**Step 5: Commit**

```bash
git add src/config.ts tests/config.test.ts
git commit -m "feat: add config loader"
```

---

### Task 3: Implement cookie TSV parsing

**Files:**
- Create: `src/heb/cookies.ts`
- Create: `tests/cookies.test.ts`

**Step 1: Write failing tests**

```ts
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
```

**Step 2: Run tests to confirm failure**

Run: `npm test`
Expected: FAIL with "parseCookieTsv is not defined"

**Step 3: Implement TSV parser**

```ts
export function parseCookieTsv(tsv: string): string {
  const lines = tsv.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  const cookies: string[] = [];
  const now = Date.now();

  for (const line of lines) {
    const [name, value, , , expires] = line.split("\t");
    if (!name || !value) continue;
    if (expires) {
      const expiry = Date.parse(expires);
      if (!Number.isNaN(expiry) && expiry < now) continue;
    }
    cookies.push(`${name}=${value}`);
  }

  if (cookies.length === 0) {
    throw new Error("No valid cookies found in TSV.");
  }

  return cookies.join("; ");
}
```

**Step 4: Run tests to confirm pass**

Run: `npm test`
Expected: PASS

**Step 5: Commit**

```bash
git add src/heb/cookies.ts tests/cookies.test.ts
git commit -m "feat: parse cookie TSV"
```

---

### Task 4: Add camelCase conversion and Product filtering

**Files:**
- Create: `src/heb/mappers.ts`
- Create: `tests/mappers.test.ts`

**Step 1: Write failing tests**

```ts
import { describe, it, expect } from "vitest";
import { camelizeKeysDeep, filterProducts } from "../src/heb/mappers";

describe("camelizeKeysDeep", () => {
  it("converts nested keys", () => {
    const input = { hello_world: { nested_key: 1 } };
    expect(camelizeKeysDeep(input)).toEqual({ helloWorld: { nestedKey: 1 } });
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
```

**Step 2: Run tests to confirm failure**

Run: `npm test`
Expected: FAIL with "camelizeKeysDeep is not defined"

**Step 3: Implement mappers**

```ts
function toCamel(key: string): string {
  return key.replace(/_([a-z])/g, (_, chr) => chr.toUpperCase());
}

export function camelizeKeysDeep<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => camelizeKeysDeep(item)) as T;
  }
  if (value && typeof value === "object") {
    const result: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(value as Record<string, unknown>)) {
      result[toCamel(key)] = camelizeKeysDeep(val);
    }
    return result as T;
  }
  return value;
}

export function filterProducts<T extends { __typename?: string }>(items: T[]): T[] {
  return items.filter((item) => item.__typename === "Product");
}
```

**Step 4: Run tests to confirm pass**

Run: `npm test`
Expected: PASS

**Step 5: Commit**

```bash
git add src/heb/mappers.ts tests/mappers.test.ts
git commit -m "feat: add mappers"
```

---

### Task 5: Add GraphQL client with error handling

**Files:**
- Create: `src/heb/client.ts`
- Create: `tests/client.test.ts`

**Step 1: Write failing tests**

```ts
import { describe, it, expect } from "vitest";
import { createHebClient } from "../src/heb/client";

describe("createHebClient", () => {
  it("posts to GraphQL with cookie header", async () => {
    const requests: Array<{ headers: HeadersInit; body: string }> = [];
    const fetchFn = async (_url: string, init?: RequestInit) => {
      requests.push({ headers: init?.headers ?? {}, body: String(init?.body) });
      return new Response(JSON.stringify({ data: { ok: true } }), { status: 200 });
    };
    const client = createHebClient({ cookieHeader: "A=1", fetchFn });
    const result = await client.request({ operationName: "test", query: "query test { ok }", variables: {} });
    expect(result.data.ok).toBe(true);
    expect(requests[0].body).toContain("operationName");
  });

  it("throws on 401/403", async () => {
    const fetchFn = async () => new Response("unauthorized", { status: 401 });
    const client = createHebClient({ cookieHeader: "A=1", fetchFn });
    await expect(client.request({ operationName: "test", query: "query test { ok }", variables: {} }))
      .rejects
      .toThrow("unauthorized");
  });
});
```

**Step 2: Run tests to confirm failure**

Run: `npm test`
Expected: FAIL with "createHebClient is not defined"

**Step 3: Implement client**

```ts
type GraphQLRequest = {
  operationName: string;
  query: string;
  variables: Record<string, unknown>;
};

type GraphQLResponse<T> = {
  data?: T;
  errors?: Array<{ message: string }>;
};

type HebClientOptions = {
  endpoint?: string;
  cookieHeader: string;
  fetchFn?: typeof fetch;
};

export function createHebClient(options: HebClientOptions) {
  const endpoint = options.endpoint ?? "https://www.heb.com/graphql";
  const fetchFn = options.fetchFn ?? fetch;

  return {
    async request<T>(body: GraphQLRequest): Promise<GraphQLResponse<T>> {
      const response = await fetchFn(endpoint, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          cookie: options.cookieHeader
        },
        body: JSON.stringify(body)
      });

      if (response.status === 401 || response.status === 403) {
        throw new Error("unauthorized");
      }
      if (response.status === 429) {
        throw new Error("rate limited");
      }
      if (!response.ok) {
        throw new Error(`HEB API error ${response.status}`);
      }

      const payload = (await response.json()) as GraphQLResponse<T>;
      if (payload.errors && payload.errors.length > 0) {
        throw new Error(payload.errors[0].message);
      }
      return payload;
    }
  };
}
```

**Step 4: Run tests to confirm pass**

Run: `npm test`
Expected: PASS

**Step 5: Commit**

```bash
git add src/heb/client.ts tests/client.test.ts
git commit -m "feat: add GraphQL client"
```

---

### Task 6: Implement searchItems helper

**Files:**
- Create: `src/heb/search.ts`
- Create: `src/heb/queries.ts`
- Create: `tests/search.test.ts`

**Step 1: Write failing tests**

```ts
import { describe, it, expect } from "vitest";
import { searchItems } from "../src/heb/search";

describe("searchItems", () => {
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
      storeId: YOUR_STORE_ID,
      shoppingContext: "CURBSIDE_PICKUP",
      searchPageLayout: "SEARCH"
    });
    expect(items).toEqual([{ __typename: "Product", id: "1" }]);
  });
});
```

**Step 2: Run tests to confirm failure**

Run: `npm test`
Expected: FAIL with "searchItems is not defined"

**Step 3: Implement query strings**

```ts
export const PRODUCT_SEARCH_ITEMS_QUERY = `
  query productSearchItems(
    $params: SearchPageParamsV2!
    $searchMode: SearchMode
    $searchContextToken: String
    $searchPageLayout: SearchPageLayout!
    $amount: Float = 0.00
    $includeUnitPriceDiff: Boolean! = false
    $storeId: Int!
    $shoppingContext: ShoppingContext!
    $userIsLoggedIn: Boolean = false
  ) {
    productSearchItems(
      params: $params
      searchMode: $searchMode
      searchContextToken: $searchContextToken
      searchPageLayout: $searchPageLayout
    ) {
      ... on ProductSearchItemsResult {
        searchGrid {
          items {
            __typename
          }
        }
      }
    }
  }
`;
```

Note: Replace the query body above with the full query + fragments extracted from
`/tmp/heb_js/scripts/_app-*.js` (include `SearchGridV2Fragment`,
`ProductSearchFragment`, `ProductSearchWithPriceDiffFragment`,
`ProductCardFragment`, `ProductAvailabilityFragment`, `PricingContextFragment`,
and `SponsoredHeaderBannerFragment`) so the response includes all Product fields.

**Step 4: Implement searchItems**

```ts
import { camelizeKeysDeep, filterProducts } from "./mappers";
import { PRODUCT_SEARCH_ITEMS_QUERY } from "./queries";

type SearchArgs = {
  query: string;
  page: number;
  pageSize: number;
  storeId: number;
  shoppingContext: string;
  searchPageLayout: string;
};

export async function searchItems(client: any, args: SearchArgs) {
  const variables = {
    params: {
      term: args.query,
      paging: {
        page: args.page,
        size: args.pageSize
      }
    },
    searchPageLayout: args.searchPageLayout,
    storeId: args.storeId,
    shoppingContext: args.shoppingContext,
    includeUnitPriceDiff: false
  };

  const response = await client.request({
    operationName: "productSearchItems",
    query: PRODUCT_SEARCH_ITEMS_QUERY,
    variables
  });

  const data = camelizeKeysDeep(response.data ?? {});
  const items = data.productSearchItems?.searchGrid?.items ?? [];
  return filterProducts(items);
}
```

**Step 5: Run tests to confirm pass**

Run: `npm test`
Expected: PASS

**Step 6: Commit**

```bash
git add src/heb/search.ts src/heb/queries.ts tests/search.test.ts
git commit -m "feat: add search helper"
```

---

### Task 7: Implement addToCart helper

**Files:**
- Modify: `src/heb/queries.ts`
- Create: `src/heb/cart.ts`
- Create: `tests/cart.test.ts`

**Step 1: Write failing tests**

```ts
import { describe, it, expect } from "vitest";
import { addToCart } from "../src/heb/cart";

describe("addToCart", () => {
  it("posts addItemToCartV2 mutation", async () => {
    const client = {
      request: async () => ({
        data: { addItemToCartV2: { __typename: "Cart" } }
      })
    };
    const result = await addToCart(client as any, {
      productId: "100",
      skuId: "200",
      quantity: 1
    });
    expect(result.__typename).toBe("Cart");
  });
});
```

**Step 2: Run tests to confirm failure**

Run: `npm test`
Expected: FAIL with "addToCart is not defined"

**Step 3: Add mutation string**

```ts
export const ADD_ITEM_TO_CART_MUTATION = `
  mutation cartItemV2(
    $productId: String!
    $skuId: String!
    $weight: Float
    $note: String
    $quantity: Int
    $purchasePreferenceId: String
    $allowSubstitution: Boolean
    $parentOrderId: String
    $userIsLoggedIn: Boolean = false
  ) {
    addItemToCartV2(
      productId: $productId
      skuId: $skuId
      weight: $weight
      note: $note
      quantity: $quantity
      purchasePreferenceId: $purchasePreferenceId
      allowSubstitution: $allowSubstitution
      parentOrderId: $parentOrderId
    ) {
      __typename
    }
  }
`;
```

**Step 4: Implement addToCart**

```ts
import { ADD_ITEM_TO_CART_MUTATION } from "./queries";
import { camelizeKeysDeep } from "./mappers";

type AddToCartArgs = {
  productId: string;
  skuId: string;
  purchasePreferenceId?: string;
  quantity?: number;
  weight?: number;
  note?: string;
  allowSubstitution?: boolean;
  parentOrderId?: string;
};

export async function addToCart(client: any, args: AddToCartArgs) {
  const response = await client.request({
    operationName: "cartItemV2",
    query: ADD_ITEM_TO_CART_MUTATION,
    variables: args
  });
  const data = camelizeKeysDeep(response.data ?? {});
  return data.addItemToCartV2;
}
```

**Step 5: Run tests to confirm pass**

Run: `npm test`
Expected: PASS

**Step 6: Commit**

```bash
git add src/heb/queries.ts src/heb/cart.ts tests/cart.test.ts
git commit -m "feat: add cart helper"
```

---

### Task 8: Wire MCP server entrypoint

**Files:**
- Create: `src/index.ts`
- Create: `src/server.ts`
- Create: `tests/server.test.ts`

**Step 1: Write failing tests**

```ts
import { describe, it, expect } from "vitest";
import { buildToolRouter } from "../src/server";

describe("buildToolRouter", () => {
  it("exposes searchItems and addToCart", () => {
    const router = buildToolRouter({} as any);
    const toolNames = router.tools.map((tool) => tool.name);
    expect(toolNames).toEqual(["searchItems", "addToCart"]);
  });
});
```

**Step 2: Run tests to confirm failure**

Run: `npm test`
Expected: FAIL with "buildTools is not defined"

**Step 3: Implement MCP wiring**

```ts
import { searchItems } from "./heb/search";
import { addToCart } from "./heb/cart";

type ToolRouterDeps = {
  client: { request: (body: any) => Promise<any> };
  storeId: number;
  shoppingContext: string;
  searchPageLayout: string;
};

export function buildToolRouter(deps: ToolRouterDeps) {
  const tools = [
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
        page: Number(args.page ?? 1),
        pageSize: Number(args.pageSize ?? 24),
        storeId: deps.storeId,
        shoppingContext: deps.shoppingContext,
        searchPageLayout: deps.searchPageLayout
      });
    }
    if (name === "addToCart") {
      return addToCart(deps.client, args as any);
    }
    throw new Error(`Unknown tool: ${name}`);
  }

  return { tools, callTool };
}
```

**Step 4: Implement entrypoint**

```ts
import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema
} from "@modelcontextprotocol/sdk/types.js";
import { loadConfig } from "./config";
import { parseCookieTsv } from "./heb/cookies";
import { createHebClient } from "./heb/client";
import { buildToolRouter } from "./server";

const config = loadConfig(process.env);
const cookieHeader = parseCookieTsv(config.cookieTsv);
const client = createHebClient({ cookieHeader });

const server = new Server(
  { name: "heb-mcp", version: "0.1.0" },
  { capabilities: { tools: {} } }
);
const transport = new StdioServerTransport();

const router = buildToolRouter({
  client,
  storeId: config.storeId,
  shoppingContext: config.shoppingContext,
  searchPageLayout: config.searchPageLayout
});

server.setRequestHandler(ListToolsRequestSchema, async () => ({
  tools: router.tools
}));

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const result = await router.callTool(request.params.name, request.params.arguments ?? {});
  return {
    content: [{ type: "text", text: JSON.stringify(result) }]
  };
});

await server.connect(transport);
```

**Step 5: Run tests to confirm pass**

Run: `npm test`
Expected: PASS

**Step 6: Commit**

```bash
git add src/index.ts src/server.ts tests/server.test.ts
git commit -m "feat: wire MCP server"
```

---

### Task 9: Add README with usage notes

**Files:**
- Create: `README.md`

**Step 1: Write README**

```md
# HEB MCP Server

## Env
- `HEB_STORE_ID`
- `HEB_SHOPPING_CONTEXT`
- `HEB_SEARCH_PAGE_LAYOUT`
- `HEB_COOKIE_TSV`

## Run
```bash
npm install
npm run dev
```
```

**Step 2: Commit**

```bash
git add README.md
git commit -m "docs: add README"
```

---

### Task 10: Verify end-to-end manually

**Files:**
- None (manual)

**Step 1: Run dev server**

Run: `HEB_STORE_ID=... HEB_SHOPPING_CONTEXT=... HEB_SEARCH_PAGE_LAYOUT=... HEB_COOKIE_TSV="$(cat cookies.tsv)" npm run dev`
Expected: Server starts without error

**Step 2: Call tools via MCP client**

Expected: `searchItems` returns Product items; `addToCart` adds item or returns a clear error.

---
