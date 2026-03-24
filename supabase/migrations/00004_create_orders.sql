-- Orders table
create table public.orders (
  id uuid primary key default gen_random_uuid(),
  portfolio_id uuid not null references public.portfolios(id) on delete cascade,
  user_id uuid not null references public.profiles(id),
  symbol text not null,
  asset_type text not null check (asset_type in ('stock', 'etf', 'crypto', 'option', 'forex', 'commodity')),
  side text not null check (side in ('buy', 'sell')),
  order_type text not null check (order_type in ('market', 'limit', 'stop', 'stop_limit')),
  quantity numeric(15,6) not null check (quantity > 0),
  limit_price numeric(15,6),
  stop_price numeric(15,6),
  filled_quantity numeric(15,6) not null default 0,
  filled_price numeric(15,6),
  status text not null default 'pending' check (status in ('pending', 'open', 'partially_filled', 'filled', 'cancelled', 'expired')),
  created_at timestamptz not null default now(),
  filled_at timestamptz,
  expires_at timestamptz
);

create index idx_orders_portfolio_id on public.orders(portfolio_id);
create index idx_orders_user_status on public.orders(user_id, status);
create index idx_orders_symbol_status on public.orders(symbol, status);

alter table public.orders enable row level security;

create policy "Users can read own orders"
  on public.orders for select
  using (auth.uid() = user_id);

create policy "Users can create own orders"
  on public.orders for insert
  with check (auth.uid() = user_id);

create policy "Users can update own orders"
  on public.orders for update
  using (auth.uid() = user_id);
