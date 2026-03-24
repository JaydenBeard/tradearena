-- Transactions table (full activity ledger)
create table public.transactions (
  id uuid primary key default gen_random_uuid(),
  portfolio_id uuid not null references public.portfolios(id) on delete cascade,
  type text not null check (type in ('trade', 'deposit', 'withdrawal', 'dividend', 'split', 'fee', 'interest', 'reset')),
  description text not null,
  amount numeric(15,2) not null, -- positive = credit, negative = debit
  balance_after numeric(15,2) not null,
  reference_id uuid, -- FK to trades.id or orders.id
  created_at timestamptz not null default now()
);

create index idx_transactions_portfolio_id on public.transactions(portfolio_id);
create index idx_transactions_created_at on public.transactions(created_at desc);

alter table public.transactions enable row level security;

create policy "Users can read own transactions"
  on public.transactions for select
  using (
    exists (
      select 1 from public.portfolios
      where portfolios.id = transactions.portfolio_id
      and portfolios.user_id = auth.uid()
    )
  );
