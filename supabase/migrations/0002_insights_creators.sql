-- Frame One: settings, insights, creators, road to 1,000.
alter table posts add column if not exists ig_media_id text;
alter table posts add column if not exists format text check (format in ('face','broll','face_screen','screen','text')) ;
alter table posts add column if not exists hook_type text check (hook_type in ('statement','question','number','story','list'));
alter table posts add column if not exists length_s int check (length_s between 1 and 600);

create table if not exists settings (key text primary key, value jsonb not null, updated_at timestamptz not null default now());

create table if not exists metrics (
  post_id uuid primary key references posts(id) on delete cascade,
  views int, reach int, likes int, comments int, saves int, shares int, reposts int,
  avg_watch_s numeric, skip_rate numeric, follows int,
  source text not null default 'manual' check (source in ('manual','instagram')),
  pulled_at timestamptz not null default now()
);

create table if not exists creators (
  id uuid primary key default gen_random_uuid(),
  handle text not null unique,
  note text,
  created_at timestamptz not null default now()
);

create table if not exists creator_reels (
  id uuid primary key default gen_random_uuid(),
  creator_id uuid not null references creators(id) on delete cascade,
  permalink text,
  caption text,
  hook_text text,
  hook_type text,
  format text,
  length_s int,
  views int, likes int, comments int,
  posted_on date,
  source text not null default 'manual' check (source in ('manual','instagram')),
  note text,
  created_at timestamptz not null default now(),
  unique (creator_id, permalink)
);

create table if not exists road_log (
  id uuid primary key default gen_random_uuid(),
  week_of date not null unique,
  students int not null check (students >= 0),
  note text,
  created_at timestamptz not null default now()
);

alter table settings enable row level security;
alter table metrics enable row level security;
alter table creators enable row level security;
alter table creator_reels enable row level security;
alter table road_log enable row level security;
