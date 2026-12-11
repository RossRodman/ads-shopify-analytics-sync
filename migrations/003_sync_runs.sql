create table sync_runs (
  id bigserial primary key,
  source text not null check (source in ('shopify', 'meta', 'google', 'demo')),
  status text not null default 'running' check (status in ('running', 'success', 'failed')),
  range_from date,
  range_to date,
  rows_upserted integer not null default 0,
  error text,
  started_at timestamptz not null default now(),
  finished_at timestamptz
);

create index sync_runs_source_started_at_idx on sync_runs (source, started_at desc);
