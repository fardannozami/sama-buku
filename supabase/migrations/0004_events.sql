-- Tabel event
create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text default '',
  date date not null,
  time text default '',
  location text default '',
  price text default '',
  link text default '',
  status text default 'Draft' check (status in ('Published','Draft')),
  created_at timestamptz default now()
);

alter table public.events enable row level security;

-- Public read
create policy "events_public_read" on public.events for select using (true);

-- Authenticated (admin) write
create policy "events_auth_write" on public.events for all
  using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');
