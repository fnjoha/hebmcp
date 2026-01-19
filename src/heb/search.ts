import { camelizeKeysDeep, filterProducts } from "./mappers";
import { PRODUCT_SEARCH_ITEMS_QUERY } from "./queries";

type SearchArgs = {
  query: string;
  page: number;
  pageSize: number;
  storeId: number;
  shoppingContext: string;
  searchPageLayout?: string;
  searchMode?: string;
  searchContextToken?: string;
};

type HebClient = {
  request: (body: {
    operationName: string;
    query: string;
    variables: Record<string, unknown>;
  }) => Promise<{ data?: unknown }>;
};

export async function searchItems(client: HebClient, args: SearchArgs) {
  const searchPageLayout = args.searchPageLayout ?? "WEB_SEARCH_PAGE_LAYOUT";
  const pageSize = args.pageSize === 48 ? 48 : 24;
  const variables: Record<string, unknown> = {
    params: {
      query: args.query,
      storeId: args.storeId,
      shoppingContext: args.shoppingContext,
      pageIndex: args.page,
      pageSize
    },
    searchPageLayout,
    includeUnitPriceDiff: false
  };

  if (args.searchMode) {
    variables.searchMode = args.searchMode;
  }
  if (args.searchContextToken) {
    variables.searchContextToken = args.searchContextToken;
  }

  const response = await client.request({
    operationName: "productSearchItems",
    query: PRODUCT_SEARCH_ITEMS_QUERY,
    variables
  });

  const data = camelizeKeysDeep(response.data ?? {});
  const items = Array.isArray((data as any).productSearchItems?.searchGrid?.items)
    ? (data as any).productSearchItems.searchGrid.items
    : [];
  return filterProducts(items);
}
