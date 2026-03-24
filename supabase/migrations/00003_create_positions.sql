-- Positions table (open holdings)
create table public.positions (
  id uuid primary key default gen_random_uuid(),
  portfolio_id uuid not null references public.portfolios(id) on delete cascade,
  symbol text not null,
  asset_type text not null check (asset_type in ('stock', 'etf', 'crypto', 'option', 'forex', 'commodity')),
  quantity numeric(15,6) not null, -- negative for short positions
  avg_cost_basis numeric(15,6) not null,
  current_price numeric(15,6),
  -- Options-specific fields
  strike_price numeric(15,2),
  expiration_date date,
  option_type text check (option_type in ('call', 'put')),
  opened_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(portfolio_id, symbol, asset_type, strike_price, expiration_date)
);

create index idx_positions_portfolio_id on public.positions(portfolio_id);
create index idx_positions_symbol on public.positions(symbol);

alter table public.positions enable row level security;

create policy "Users can read own positions"
  on public.positions for select
  using (
    exists (
      select 1 from public.portfolios
      where portfolios.id = positions.portfolio_id
      and portfolios.user_id = auth.uid()
    )
  );

create policy "Users can manage own positions"
  on public.positions for all
  using (
    exists (
      select 1 from public.portfolios
      where portfolios.id = positions.portfolio_id
      and portfolios.user_id = auth.uid()
    )
  );

create trigger positions_updated_at
  before update on public.positions
  for each row execute function public.set_updated_at();
