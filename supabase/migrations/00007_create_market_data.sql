-- Market data cache table
create table public.market_data_cache (
  symbol text primary key,
  name text,
  asset_type text not null check (asset_type in ('stock', 'etf', 'crypto', 'option', 'forex', 'commodity')),
  price numeric(15,6) not null,
  bid numeric(15,6),
  ask numeric(15,6),
  volume bigint,
  change numeric(15,6),
  change_percent numeric(8,4),
  high numeric(15,6),
  low numeric(15,6),
  open numeric(15,6),
  previous_close numeric(15,6),
  market_cap bigint,
  source text not null check (source in ('alpaca', 'binance', 'yahoo', 'seed')),
  updated_at timestamptz not null default now()
);

create index idx_market_data_asset_type on public.market_data_cache(asset_type);
create index idx_market_data_updated_at on public.market_data_cache(updated_at);

-- Market data is publicly readable (no auth needed to see prices)
alter table public.market_data_cache enable row level security;

create policy "Anyone can read market data"
  on public.market_data_cache for select
  to authenticated
  using (true);

-- Enable realtime for market data changes
alter publication supabase_realtime add table public.market_data_cache;
