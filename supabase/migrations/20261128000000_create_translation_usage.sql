-- Delicious 5 Ingredients Recipes
-- 
--
-- Persistent character limits across all users
-- and all server instances.
--
-- Daily limit:   10,000 characters
-- Monthly limit: 350,000 characters
--
-- All usage periods use UTC.

create table public.translation_usage (
  period_type text not null,
  period_start date not null,

  characters_used bigint not null default 0,
  request_count bigint not null default 0,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  primary key (period_type, period_start),

  check (period_type in ('daily', 'monthly')),
  check (characters_used >= 0),
  check (request_count >= 0)
);

-- Protect usage records from browser access.

alter table public.translation_usage
  enable row level security;

revoke all on public.translation_usage
  from public, anon, authenticated;

grant select, insert, update
  on public.translation_usage
  to service_role;

-- Atomically reserve characters before sending
-- a request to Google Translation.
--
-- The transaction lock prevents concurrent
-- requests from exceeding the usage limits.

create function public.reserve_translation_usage(
  p_characters integer
)
returns boolean
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_today date :=
    (now() at time zone 'UTC')::date;

  v_month date :=
    date_trunc(
      'month',
      now() at time zone 'UTC'
    )::date;

  v_daily_limit constant bigint := 10000;
  v_monthly_limit constant bigint := 350000;

  v_daily_used bigint;
  v_monthly_used bigint;

begin

  -- Reject invalid or oversized requests.

  if p_characters is null
    or p_characters <= 0
    or p_characters > 5000
  then
    return false;
  end if;

  -- Serialize all translation reservations.

  perform pg_catalog.pg_advisory_xact_lock(
    611280001::bigint
  );

  -- Create usage records when a new period begins.

  insert into public.translation_usage (
    period_type,
    period_start
  )
  values
    ('daily', v_today),
    ('monthly', v_month)
  on conflict (
    period_type,
    period_start
  ) do nothing;

  -- Read current daily usage.

  select characters_used
  into v_daily_used
  from public.translation_usage
  where period_type = 'daily'
    and period_start = v_today;

  -- Read current monthly usage.

  select characters_used
  into v_monthly_used
  from public.translation_usage
  where period_type = 'monthly'
    and period_start = v_month;

  -- Reject requests that exceed either limit.

  if v_daily_used + p_characters > v_daily_limit
    or v_monthly_used + p_characters > v_monthly_limit
  then
    return false;
  end if;

  -- Reserve daily and monthly usage together.

  update public.translation_usage
  set
    characters_used =
      characters_used + p_characters,

    request_count = request_count + 1,

    updated_at = now()

  where
    (
      period_type = 'daily'
      and period_start = v_today
    )
    or
    (
      period_type = 'monthly'
      and period_start = v_month
    );

  return true;

end;
$$;

-- Only the server-side service role can
-- reserve translation usage.

revoke execute
  on function public.reserve_translation_usage(integer)
  from public, anon, authenticated;

grant execute
  on function public.reserve_translation_usage(integer)
  to service_role;