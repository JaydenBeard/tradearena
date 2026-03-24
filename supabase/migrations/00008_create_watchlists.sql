-- Watchlists table
create table public.watchlists (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  name text not null default 'My Watchlist',
  symbols text[] not null default '{}',
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_watchlists_user_id on public.watchlists(user_id);

alter table public.watchlists enable row level security;

create policy "Users can read own watchlists"
  on public.watchlists for select
  using (auth.uid() = user_id);

create policy "Users can create own watchlists"
  on public.watchlists for insert
  with check (auth.uid() = user_id);

create policy "Users can update own watchlists"
  on public.watchlists for update
  using (auth.uid() = user_id);

create policy "Users can delete own watchlists"
  on public.watchlists for delete
  using (auth.uid() = user_id);

create trigger watchlists_updated_at
  before update on public.watchlists
  for each row execute function public.set_updated_at();
