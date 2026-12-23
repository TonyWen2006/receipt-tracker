-- =============================================================================
-- AI Receipt Tracker (V1) - Supabase PostgreSQL & Storage Schema + RLS
-- Run this script once in Supabase Dashboard -> SQL Editor
-- =============================================================================

-- 1. Expenses table (V1 uses jsonb for items; V2-ready with updated_at index)
create table if not exists public.expenses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  merchant_name text not null,
  transaction_date date not null default current_date,
  total_amount numeric(12, 2) not null check (total_amount >= 0),
  currency text not null default 'HKD',
  category text not null default 'other',
  items jsonb not null default '[]'::jsonb,
  notes text not null default '',
  tags text[] not null default '{}',
  receipt_image_path text,
  status text not null default 'confirmed' check (status in ('draft', 'confirmed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Indexes for fast dashboard queries, filtering, and V2 incremental sync
create index if not exists idx_expenses_user_date
  on public.expenses (user_id, transaction_date desc);

create index if not exists idx_expenses_user_category
  on public.expenses (user_id, category);

create index if not exists idx_expenses_user_updated
  on public.expenses (user_id, updated_at desc);

-- Auto-update updated_at timestamp on UPDATE
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_expenses_updated_at on public.expenses;
create trigger trg_expenses_updated_at
  before update on public.expenses
  for each row
  execute function public.set_updated_at();

-- 2. Enable Row Level Security (RLS) on expenses
alter table public.expenses enable row level security;

drop policy if exists "Users can view their own expenses" on public.expenses;
create policy "Users can view their own expenses"
  on public.expenses
  for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert their own expenses" on public.expenses;
create policy "Users can insert their own expenses"
  on public.expenses
  for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update their own expenses" on public.expenses;
create policy "Users can update their own expenses"
  on public.expenses
  for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete their own expenses" on public.expenses;
create policy "Users can delete their own expenses"
  on public.expenses
  for delete
  using (auth.uid() = user_id);

-- 3. Private Storage Bucket: receipts
-- Path convention: {user_id}/{YYYY-MM}/{expense_id}.webp
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'receipts',
  'receipts',
  false,
  5242880, -- 5 MB
  array['image/webp', 'image/jpeg', 'image/png']
)
on conflict (id) do update
set public = false,
    file_size_limit = 5242880,
    allowed_mime_types = array['image/webp', 'image/jpeg', 'image/png'];

-- Storage RLS policies: users can only access files inside their own {user_id}/ folder
drop policy if exists "Users can view their own receipt images" on storage.objects;
create policy "Users can view their own receipt images"
  on storage.objects
  for select
  using (
    bucket_id = 'receipts'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Users can upload their own receipt images" on storage.objects;
create policy "Users can upload their own receipt images"
  on storage.objects
  for insert
  with check (
    bucket_id = 'receipts'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Users can update their own receipt images" on storage.objects;
create policy "Users can update their own receipt images"
  on storage.objects
  for update
  using (
    bucket_id = 'receipts'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Users can delete their own receipt images" on storage.objects;
create policy "Users can delete their own receipt images"
  on storage.objects
  for delete
  using (
    bucket_id = 'receipts'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
