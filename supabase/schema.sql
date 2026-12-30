-- REJA — Oylik va byudjet rejasi boti uchun Supabase SQL sxemasi
-- Supabase SQL Editor'ga joylashtirib Run bosing.

create extension if not exists pgcrypto;

-- 1. Foydalanuvchi sozlamalari va bot holati
create table if not exists budget_profiles (
  id uuid primary key default gen_random_uuid(),
  telegram_id bigint unique not null,
  first_name text,
  username text,
  oylik_day smallint not null default 10 check (oylik_day between 1 and 28),
  avans_day smallint not null default 25 check (avans_day between 1 and 28),
  save_percent smallint not null default 10 check (save_percent between 0 and 70),
  savings_goal bigint not null default 0 check (savings_goal >= 0),
  savings_goal_name text not null default '',
  reminders_enabled boolean not null default true,
  onboarded boolean not null default false,
  bot_state jsonb,
  last_reminded_date text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Kredit va majburiy oylik to'lovlar
create table if not exists budget_bills (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references budget_profiles(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 80),
  amount bigint not null check (amount > 0),
  due_day smallint not null check (due_day between 1 and 31),
  kind text not null default 'credit' check (kind in ('credit', 'bill')),
  reserve_mode text not null default 'cycle' check (reserve_mode in ('cycle', 'split', 'always')),
  is_active boolean not null default true,
  last_paid_month text,
  created_at timestamptz not null default now()
);

create index if not exists idx_budget_bills_profile on budget_bills(profile_id);

-- 3. Barcha kirim, xarajat, kredit to'lovi va jamg'arma amallari
create table if not exists budget_tx (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references budget_profiles(id) on delete cascade,
  tx_type text not null check (
    tx_type in ('income', 'expense', 'credit_payment', 'saving_add', 'saving_withdraw', 'adjust')
  ),
  amount bigint not null check (
    (tx_type = 'adjust' and amount <> 0) or (tx_type <> 'adjust' and amount > 0)
  ),
  category text not null default 'other',
  note text not null default '',
  meta jsonb not null default '{}'::jsonb,
  tx_date text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_budget_tx_profile_created on budget_tx(profile_id, created_at desc);
create index if not exists idx_budget_tx_profile_date on budget_tx(profile_id, tx_date);

-- 4. Maqsadli jamg'arma (masalan: 6 oyda 3 000 000 so'm)
create table if not exists budget_goals (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references budget_profiles(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 60),
  target_amount bigint not null check (target_amount > 0),
  start_date text not null,
  deadline_date text not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create index if not exists idx_budget_goals_profile on budget_goals(profile_id);

-- Xavfsizlik: RLS yoqiladi (server SUPABASE_SERVICE_KEY orqali ishlaydi)
alter table budget_profiles enable row level security;
alter table budget_bills enable row level security;
alter table budget_tx enable row level security;
alter table budget_goals enable row level security;

-- IXTIYORIY: eski ONEUC jadvallarini tozalash (kerak bo'lmasa kommentni olib tashlab run qiling):
-- drop table if exists disputes, messages, escrow_deals, listings, blacklist, case_openings, token_ledger, orders, uc_packages, banners, news, audit_log, users cascade;
