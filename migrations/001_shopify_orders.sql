create table shopify_orders (
  shop text not null,
  order_id bigint not null,
  order_name text not null,
  created_at timestamptz not null,
  updated_at timestamptz not null,
  processed_at timestamptz,
  cancelled_at timestamptz,
  currency char(3) not null,
  subtotal_price numeric(14, 2) not null default 0,
  total_discounts numeric(14, 2) not null default 0,
  total_tax numeric(14, 2) not null default 0,
  total_price numeric(14, 2) not null default 0,
  total_refunded numeric(14, 2) not null default 0,
  financial_status text,
  fulfillment_status text,
  customer_id bigint,
  is_test boolean not null default false,
  utm_source text,
  utm_medium text,
  utm_campaign text,
  landing_site text,
  raw jsonb not null,
  synced_at timestamptz not null default now(),
  primary key (shop, order_id)
);

create index shopify_orders_created_at_idx on shopify_orders (created_at);
create index shopify_orders_utm_campaign_idx on shopify_orders (utm_source, utm_campaign);
