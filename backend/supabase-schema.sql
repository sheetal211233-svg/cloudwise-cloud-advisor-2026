-- Run this SQL in Supabase SQL Editor
create table if not exists public.scenarios (
  id uuid primary key,
  name text not null,
  input jsonb not null,
  estimate jsonb not null,
  created_at timestamptz not null default now()
);
alter table public.scenarios enable row level security;
-- This demo backend uses the service-role key on the server only.
-- NEVER put SUPABASE_SERVICE_ROLE_KEY in frontend/browser code.
