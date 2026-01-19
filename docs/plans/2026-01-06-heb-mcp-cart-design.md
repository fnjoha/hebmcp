# HEB MCP Cart Server Design

## Overview
Build a Node.js + TypeScript MCP server (stdio) that can search products and add items to a HEB.com cart using a pre-authenticated cookie TSV exported from a normal browser session. The server is single-user: cookies and required search defaults are configured once at startup and used for all requests.

## Goals
- Provide `searchItems(query, page, pageSize)` returning a rich list of Product items from the search API.
- Provide `addToCart(productId, skuId, purchasePreferenceId?, quantity?, weight?)` that adds items to the cart.
- Use direct HEB GraphQL APIs with cookie injection (no browser automation).

## Non-goals
- Multi-user auth or per-request cookies.
- Per-item detail lookups beyond what search returns.
- Automatic cookie refresh or login.

## Architecture
- `src/index.ts`: MCP server bootstrap and tool handlers.
- `src/config.ts`: environment parsing (`HEB_STORE_ID`, `HEB_SHOPPING_CONTEXT`, `HEB_SEARCH_PAGE_LAYOUT`, `HEB_COOKIE_TSV`).
- `src/heb/cookies.ts`: parse TSV export into `Cookie` header.
- `src/heb/client.ts`: GraphQL client for `https://www.heb.com/graphql`.
- `src/heb/queries.ts`: GraphQL queries/mutations copied from the web bundle.
- `src/heb/mappers.ts`: deep camelCase conversion + response filtering.
- `src/heb/types.ts`: minimal response typing.

## Data Flow
1. Startup loads config, parses cookie TSV, and builds a `Cookie` header.
2. `searchItems` calls `productSearchItems` with `params` (query + pagination), `storeId`, `shoppingContext`, and `searchPageLayout`.
3. Response is deep camelCased and filtered to `__typename === "Product"` from `searchGrid.items` (no additional lookups).
4. `addToCart` calls the `cartItemV2` mutation (`addItemToCartV2`) with `productId`, `skuId`, optional `purchasePreferenceId`, and quantity/weight.
5. The mutation response is camelCased and returned as-is (Cart/AddOnsCart union).

## Tool Schemas
- `searchItems(query: string, page?: number, pageSize?: number) -> items[]` (camelCased Product items only).
- `addToCart(productId: string, skuId: string, purchasePreferenceId?: string, quantity?: number, weight?: number, allowSubstitution?: boolean, note?: string, parentOrderId?: string) -> cart` (camelCased mutation payload).

## Cookie Parsing
- Accepts TSV export (name, value, domain, path, expires, etc.), no header row required.
- Ignores malformed lines and expired cookies; fails fast if none are valid.
- Never logs cookie values.

## Error Handling
- 401/403: surface a clear "unauthorized" error (cookie likely expired).
- 429: surface "rate limited" with `retryAfter` if present.
- 5xx/network: "HEB API unreachable".
- Unexpected response shape: error with short body snippet for debugging.

## Testing
- Unit tests for TSV parsing, deep camelCase conversion, and product-only filtering.
- Optional JSON fixtures captured from search/cart responses to validate mapping.

## Open Items
- Confirm the exact `SearchPageParamsV2` shape for pagination, sorting, and filters.
- Confirm acceptable `HEB_SEARCH_PAGE_LAYOUT` values from the web app (enum value).
