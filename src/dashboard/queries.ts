import { query } from "../db.js";

const ORDERS = `
  select created_at::date as date, total_price - total_refunded as revenue
  from shopify_orders
  where not is_test and cancelled_at is null and created_at >= current_date - ($1::int - 1)
`;

export async function getSummary(days: number) {
  const { rows } = await query(
    `
    with ads as (
      select
        coalesce(sum(spend), 0)::float8 as spend,
        coalesce(sum(conversion_value), 0)::float8 as ad_revenue,
        coalesce(sum(conversions), 0)::float8 as conversions
      from ad_daily_metrics
      where date >= current_date - ($1::int - 1)
    ),
    shop as (
      select count(*)::int as orders, coalesce(sum(revenue), 0)::float8 as revenue from (${ORDERS}) o
    )
    select
      ads.*,
      shop.*,
      (ad_revenue / nullif(spend, 0))::float8 as roas,
      (revenue / nullif(spend, 0))::float8 as mer,
      (spend / nullif(conversions, 0))::float8 as cpa
    from ads, shop
    `,
    [days],
  );
  return rows[0];
}

export async function getDaily(days: number) {
  const { rows } = await query(
    `
    with dates as (
      select generate_series(current_date - ($1::int - 1), current_date, interval '1 day')::date as date
    ),
    ads as (
      select
        date,
        sum(spend) filter (where platform = 'meta') as meta_spend,
        sum(spend) filter (where platform = 'google') as google_spend,
        sum(conversion_value) filter (where platform = 'meta') as meta_revenue,
        sum(conversion_value) filter (where platform = 'google') as google_revenue
      from ad_daily_metrics
      where date >= current_date - ($1::int - 1)
      group by date
    ),
    shop as (
      select date, sum(revenue) as revenue from (${ORDERS}) o group by date
    )
    select
      to_char(dates.date, 'YYYY-MM-DD') as date,
      coalesce(meta_spend, 0)::float8 as meta_spend,
      coalesce(google_spend, 0)::float8 as google_spend,
      (meta_revenue / nullif(meta_spend, 0))::float8 as meta_roas,
      (google_revenue / nullif(google_spend, 0))::float8 as google_roas,
      coalesce(revenue, 0)::float8 as shop_revenue
    from dates
    left join ads using (date)
    left join shop using (date)
    order by dates.date
    `,
    [days],
  );
  return rows;
}

export async function getCampaigns(days: number) {
  const { rows } = await query(
    `
    select
      m.platform,
      m.campaign_id,
      c.name,
      sum(m.spend)::float8 as spend,
      sum(m.conversions)::float8 as conversions,
      sum(m.conversion_value)::float8 as revenue,
      (sum(m.conversion_value) / nullif(sum(m.spend), 0))::float8 as roas,
      (sum(m.clicks)::numeric / nullif(sum(m.impressions), 0))::float8 as ctr,
      (sum(m.spend) / nullif(sum(m.conversions), 0))::float8 as cpa
    from ad_daily_metrics m
    join ad_campaigns c using (platform, account_id, campaign_id)
    where m.date >= current_date - ($1::int - 1)
    group by m.platform, m.campaign_id, c.name
    order by spend desc, c.name
    `,
    [days],
  );
  return rows;
}
