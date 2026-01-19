export const PRODUCT_SEARCH_ITEMS_QUERY = `
  query productSearchItems(
    $params: SearchPageParamsV2!
    $searchMode: SearchMode
    $searchContextToken: String
    $searchPageLayout: SearchPageLayout!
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
            ... on Product {
              id
              displayName
              decodedDisplayName
              inventory {
                inventoryState
              }
              brand {
                name
                isOwnBrand
              }
              SKUs {
                id
                customerFriendlySize
                contextPrices {
                  context
                  isOnSale
                  isPriceCut
                  salePrice {
                    formattedAmount
                    amount
                  }
                }
              }
            }
          }
        }
      }
      ... on SearchPageError {
        code
        message
      }
    }
  }
`;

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
      ... on Cart {
        id
        itemCount {
          total
        }
        price {
          total {
            amount
            formattedAmount
          }
        }
      }
      ... on AddOnsCart {
        id
        remainingAddOnItems
        cart {
          id
          itemCount {
            total
          }
        }
      }
      ... on AddItemToCartV2Error {
        message
        title
        code
      }
      ... on AddItemToCartV2TimeslotError {
        message
        title
        errorCode: code
      }
    }
  }
`;
