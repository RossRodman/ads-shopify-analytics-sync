import { shopifyGraphql } from "./client.js";

const ORDERS_QUERY = `
  query Orders($query: String!, $after: String) {
    orders(first: 250, after: $after, query: $query, sortKey: CREATED_AT) {
      pageInfo {
        hasNextPage
        endCursor
      }
      nodes {
        legacyResourceId
        name
        createdAt
        updatedAt
        processedAt
        cancelledAt
        currencyCode
        test
        displayFinancialStatus
        displayFulfillmentStatus
        customer {
          legacyResourceId
        }
        subtotalPriceSet {
          shopMoney {
            amount
          }
        }
        totalDiscountsSet {
          shopMoney {
            amount
          }
        }
        totalTaxSet {
          shopMoney {
            amount
          }
        }
        totalPriceSet {
          shopMoney {
            amount
          }
        }
        totalRefundedSet {
          shopMoney {
            amount
          }
        }
        customerJourneySummary {
          lastVisit {
            landingPage
            utmParameters {
              source
              medium
              campaign
            }
          }
        }
      }
    }
  }
`;

type Money = { shopMoney: { amount: string } } | null;

export type ShopifyOrder = {
  legacyResourceId: string;
  name: string;
  createdAt: string;
  updatedAt: string;
  processedAt: string | null;
  cancelledAt: string | null;
  currencyCode: string;
  test: boolean;
  displayFinancialStatus: string | null;
  displayFulfillmentStatus: string | null;
  customer: { legacyResourceId: string } | null;
  subtotalPriceSet: Money;
  totalDiscountsSet: Money;
  totalTaxSet: Money;
  totalPriceSet: Money;
  totalRefundedSet: Money;
  customerJourneySummary: {
    lastVisit: {
      landingPage: string | null;
      utmParameters: {
        source: string | null;
        medium: string | null;
        campaign: string | null;
      } | null;
    } | null;
  } | null;
};

type OrdersPage = {
  orders: {
    pageInfo: { hasNextPage: boolean; endCursor: string | null };
    nodes: ShopifyOrder[];
  };
};

export async function* fetchOrders(since: Date) {
  const search = `created_at:>='${since.toISOString()}'`;
  let after: string | null = null;

  do {
    const { orders }: OrdersPage = await shopifyGraphql<OrdersPage>(ORDERS_QUERY, {
      query: search,
      after,
    });
    yield orders.nodes;
    after = orders.pageInfo.hasNextPage ? orders.pageInfo.endCursor : null;
  } while (after);
}

const amount = (money: Money) => money?.shopMoney.amount ?? "0";

export function toOrderRow(shop: string, order: ShopifyOrder) {
  const visit = order.customerJourneySummary?.lastVisit;
  return {
    shop,
    order_id: order.legacyResourceId,
    order_name: order.name,
    created_at: order.createdAt,
    updated_at: order.updatedAt,
    processed_at: order.processedAt,
    cancelled_at: order.cancelledAt,
    currency: order.currencyCode,
    subtotal_price: amount(order.subtotalPriceSet),
    total_discounts: amount(order.totalDiscountsSet),
    total_tax: amount(order.totalTaxSet),
    total_price: amount(order.totalPriceSet),
    total_refunded: amount(order.totalRefundedSet),
    financial_status: order.displayFinancialStatus,
    fulfillment_status: order.displayFulfillmentStatus,
    customer_id: order.customer?.legacyResourceId ?? null,
    is_test: order.test,
    utm_source: visit?.utmParameters?.source ?? null,
    utm_medium: visit?.utmParameters?.medium ?? null,
    utm_campaign: visit?.utmParameters?.campaign ?? null,
    landing_site: visit?.landingPage ?? null,
    raw: order,
  };
}

export type OrderRow = ReturnType<typeof toOrderRow>;
