import { camelizeKeysDeep } from "./mappers";
import { ADD_ITEM_TO_CART_MUTATION } from "./queries";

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

type HebClient = {
  request: (body: {
    operationName: string;
    query: string;
    variables: Record<string, unknown>;
  }) => Promise<{ data?: unknown }>;
};

export async function addToCart(client: HebClient, args: AddToCartArgs) {
  const response = await client.request({
    operationName: "cartItemV2",
    query: ADD_ITEM_TO_CART_MUTATION,
    variables: args
  });
  const data = camelizeKeysDeep(response.data ?? {});
  return (data as any).addItemToCartV2;
}
