-- Trades table (immutable execution records)
create table public.trades (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id),
  portfolio_id uuid not null references public.portfolios(id),
  symbol text not null,
  side text not null check (side in ('buy', 'sell')),
  quantity numeric(15,6) not null,
  price numeric(15,6) not null,
  total_value numeric(15,2) not null,
  commission numeric(10,2) not null default 0,
  executed_at timestamptz not null default now()
);

create index idx_trades_portfolio_id on public.trades(portfolio_id);
create index idx_trades_order_id on public.trades(order_id);
create index idx_trades_executed_at on public.trades(executed_at desc);

alter table public.trades enable row level security;

create policy "Users can read own trades"
  on public.trades for select
  using (
    exists (
      select 1 from public.portfolios
      where portfolios.id = trades.portfolio_id
      and portfolios.user_id = auth.uid()
    )
  );
