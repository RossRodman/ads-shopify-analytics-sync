create table ad_campaigns (
  platform text not null check (platform in ('meta', 'google')),
  account_id text not null,
  campaign_id text not null,
  name text not null,
  status text,
  objective text,
  currency char(3),
  raw jsonb,
  synced_at timestamptz not null default now(),
  primary key (platform, account_id, campaign_id)
);

create table ad_daily_metrics (
  platform text not null,
  account_id text not null,
  campaign_id text not null,
  date date not null,
  spend numeric(14, 2) not null default 0,
  impressions bigint not null default 0,
  clicks bigint not null default 0,
  conversions numeric(14, 2) not null default 0,
  conversion_value numeric(14, 2) not null default 0,
  currency char(3) not null,
  source text not null default 'api' check (source in ('api', 'demo')),
  synced_at timestamptz not null default now(),
  primary key (platform, account_id, campaign_id, date),
  foreign key (platform, account_id, campaign_id)
    references ad_campaigns (platform, account_id, campaign_id) on delete cascade
);

create index ad_daily_metrics_date_idx on ad_daily_metrics (date);
