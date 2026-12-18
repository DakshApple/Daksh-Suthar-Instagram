-- Frame One v1 schema. Server-only access via service role; RLS on, no public policies.
create table if not exists posts (
  id uuid primary key default gen_random_uuid(),
  date date not null unique,
  slot text not null,
  status text not null default 'planned' check (status in ('planned','scripted','shot','edited','posted','missed','light')),
  candidates jsonb not null default '[]',
  topic jsonb,
  script jsonb,
  steps jsonb not null default '{}',
  created_at timestamptz not null default now()
);
create table if not exists angles (
  id uuid primary key default gen_random_uuid(),
  text text not null,
  source text not null default 'manual',
  used_on date,
  created_at timestamptz not null default now()
);
create table if not exists facts (
  id uuid primary key default gen_random_uuid(),
  text text not null,
  venture text,
  created_at timestamptz not null default now()
);
create table if not exists ideas (
  id uuid primary key default gen_random_uuid(),
  raw_text text not null,
  slot text,
  status text not null default 'raw' check (status in ('raw','scheduled','used','killed')),
  created_at timestamptz not null default now()
);
alter table posts enable row level security;
alter table angles enable row level security;
alter table facts enable row level security;
alter table ideas enable row level security;
