export const PRODUCT_SEARCH_ITEMS_QUERY = `
  query productSearchItems(
    $params: SearchPageParamsV2!
    $searchMode: SearchMode
    $searchContextToken: String
    $searchPageLayout: SearchPageLayout!
    $amount: Float = 0.00
    $includeUnitPriceDiff: Boolean! = false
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
            ... on Product @skip(if: $includeUnitPriceDiff) {
              ...ProductSearchFragment
            }
            ... on Product @include(if: $includeUnitPriceDiff) {
              ...ProductSearchWithPriceDiffFragment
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

  fragment TrackingUrlsFragment on SponsoredTrackingUrl {
    eventType
    url
  }

  fragment PriceFieldsFragment on DisplayPrice {
    unit
    formattedAmount
    amount
  }

  fragment PricingContextFragment on ItemPrice {
    context
    isOnSale
    isPriceCut
    priceType
    listPrice {
      ...PriceFieldsFragment
    }
    salePrice {
      ...PriceFieldsFragment
    }
    unitListPrice {
      ...PriceFieldsFragment
    }
    unitSalePrice {
      ...PriceFieldsFragment
    }
  }

  fragment ProductAvailabilityFragment on Product {
    availability {
      schedule
      unavailabilityReasons {
        ... on ScheduledBlackout {
          title
          message
        }
        ... on Outage {
          title
          message
        }
        ... on AlcoholDeliveryUnavailableAtAddress {
          title
          message
        }
        ... on LeadTime {
          title
          message
        }
      }
    }
  }

  fragment ProductCardFragment on Product {
    id
    storeId
    shoppingContext
    displayName
    decodedDisplayName
    fullDisplayName
    fullCategoryHierarchy
    minimumOrderQuantity
    maximumOrderQuantity
    bestAvailable
    onAd
    isNew
    pricedByWeight
    showCouponFlag
    inAssortment
    productLocation {
      location
    }
    pastPurchaseInfo {
      lastPurchaseDate
      inStoreLastPurchaseDate
      onlineLastPurchaseDate
    }
    purchasePreferenceList {
      label
      purchasePreferences {
        preferenceId
        text
        subtext
      }
    }
    inventory {
      inventoryState
    }
    brand {
      name
      isOwnBrand
    }
    productCategory {
      id
      name
    }
    productImageUrls {
      url
      size
    }
    productPageURL
    SKUs {
      id
      weightSelectionIncrements
      contextPrices {
        ...PricingContextFragment
      }
      productAvailability
      customerFriendlySize
      twelveDigitUPC
    }
    productPlacementContext {
      ... on SponsoredEntityContext {
        adId
        adRequestId
        adServerLineItemId
        source
        trackingUrls {
          ...TrackingUrlsFragment
        }
      }
      ... on CrossSellProductContext {
        description
      }
    }
    analyticsProductProperties {
      isCrossSell
      isEveryDayLowPrice
      isLimitedTimeOffer
      isOwnBrandUpsell
    }
  }

  fragment ProductSearchFragment on Product {
    ...ProductCardFragment
    ...ProductAvailabilityFragment
    carouselImageUrls
  }

  fragment ProductSearchWithPriceDiffFragment on Product {
    ...ProductSearchFragment
    SKUs {
      id
      twelveDigitUPC
      contextPrices {
        unitPriceDifference(amount: $amount) {
          unit
          formattedAmount
          amount
        }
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
