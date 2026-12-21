-- ADDITIVE ONLY GUARANTEE: this script never drops, truncates, alters or deletes anything that belongs to other projects
-- sharing this Supabase database. It only creates (if not exists / create or replace) objects in schema `stats`, and
-- drops/recreates only OUR OWN policies on OUR OWN tables. The only deletes are retention deletes on our own tables.
--
-- Stats data model, in schema `stats` of the shared Supabase project.
-- Needs the platform schema first (infra: supabase/ciam.sql): access comes from the token claim `app_access`
-- (public.has_app / public.app_role).
-- Privacy: no IP address, no cookie, no user id is stored. `visitor` is sha256(daily salt + ip + user agent + site),
-- computed by the Edge Function; the salt is replaced every day, so a visitor cannot be followed from one day to the next.
-- Writes only go through stats.record_hit, callable by the service role (the Edge Function). Reads need the `stats` app.
-- Safe to run several times. Do not add begin/commit here.

do $$
begin
  if to_regprocedure('public.has_app(text)') is null or to_regprocedure('public.app_role(text)') is null then
    raise exception 'apply the platform schema first (infra supabase/ciam.sql): public.has_app(text) does not exist';
  end if;
end $$;

create schema if not exists stats;

create or replace function stats.can_read() returns boolean
language sql stable set search_path = '' as $$
  select coalesce(public.has_app('stats'), false)
$$;

create or replace function stats.is_admin() returns boolean
language sql stable set search_path = '' as $$
  select coalesce(public.app_role('stats') = 'admin', false)
$$;

-- ---------------------------------------------------------------------------------------------------------------
-- Tables

-- A tracked site: its id (the `data-site` of the snippet) and the origins allowed to send hits for it.
create table if not exists stats.sites (
  id text primary key check (id ~ '^[a-z0-9][a-z0-9_-]{0,39}$'),
  name text not null default '',
  origins text[] not null default '{}',
  created_at timestamptz not null default now()
);

create table if not exists stats.hits (
  id bigint generated always as identity primary key,
  site text not null references stats.sites (id) on delete cascade,
  ts timestamptz not null default now(),
  path text not null default '/' check (length(path) <= 300),
  referrer text not null default '' check (length(referrer) <= 200),
  visitor text not null check (length(visitor) = 64),
  browser text not null default '' check (length(browser) <= 30),
  os text not null default '' check (length(os) <= 30),
  device text not null default '' check (device in ('', 'phone', 'tablet', 'desktop')),
  lang text not null default '' check (length(lang) <= 10),
  tz text not null default '' check (length(tz) <= 50)
);
create index if not exists stats_hits_site_ts_idx on stats.hits (site, ts);
create index if not exists stats_hits_visitor_ts_idx on stats.hits (visitor, ts);

-- One random salt per UTC day. Never readable through the API.
create table if not exists stats.salts (
  day date primary key,
  salt text not null
);

alter table stats.sites enable row level security;
alter table stats.hits enable row level security;
alter table stats.salts enable row level security;

drop policy if exists stats_sites_read on stats.sites;
create policy stats_sites_read on stats.sites for select to authenticated using (stats.can_read());
drop policy if exists stats_sites_admin on stats.sites;
create policy stats_sites_admin on stats.sites for all to authenticated
  using (stats.can_read() and stats.is_admin()) with check (stats.can_read() and stats.is_admin());

drop policy if exists stats_hits_read on stats.hits;
create policy stats_hits_read on stats.hits for select to authenticated using (stats.can_read());
-- No insert/update/delete policy on hits and no policy at all on salts: only security definer functions write them.

grant usage on schema stats to authenticated, service_role;
grant select, insert, update, delete on stats.sites to authenticated;
grant select on stats.hits to authenticated;
revoke all on stats.salts from anon, authenticated;

-- ---------------------------------------------------------------------------------------------------------------
-- Write path (service role only)

-- Today's salt, created on first use; salts older than yesterday are deleted.
create or replace function stats.daily_salt() returns text
language plpgsql security definer set search_path = '' as $$
declare
  today date := (now() at time zone 'utc')::date;
  value text;
begin
  insert into stats.salts (day, salt)
  values (today, replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''))
  on conflict (day) do nothing;
  delete from stats.salts where day < today - 1;
  select s.salt into value from stats.salts s where s.day = today;
  return value;
end $$;

-- Records one page view. Refuses an unknown site, an origin the site does not allow, and more than
-- `max_per_minute` hits from the same visitor in the last minute. Returns true when the hit was stored.
create or replace function stats.record_hit(
  p_site text, p_origin text, p_path text, p_referrer text, p_visitor text,
  p_browser text, p_os text, p_device text, p_lang text, p_tz text, max_per_minute integer default 30
) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from stats.sites s where s.id = p_site and p_origin = any (s.origins)) then
    return false;
  end if;
  if (select count(*) from stats.hits h where h.visitor = p_visitor and h.ts > now() - interval '1 minute')
     >= max_per_minute then
    return false;
  end if;
  insert into stats.hits (site, path, referrer, visitor, browser, os, device, lang, tz)
  values (p_site, left(coalesce(p_path, '/'), 300), left(coalesce(p_referrer, ''), 200), p_visitor,
          left(coalesce(p_browser, ''), 30), left(coalesce(p_os, ''), 30), coalesce(p_device, ''),
          left(coalesce(p_lang, ''), 10), left(coalesce(p_tz, ''), 50));
  return true;
end $$;

revoke all on function stats.daily_salt() from public, anon, authenticated;
revoke all on function stats.record_hit(text, text, text, text, text, text, text, text, text, text, integer)
  from public, anon, authenticated;
grant execute on function stats.daily_salt() to service_role;
grant execute on function stats.record_hit(text, text, text, text, text, text, text, text, text, text, integer)
  to service_role;

-- ---------------------------------------------------------------------------------------------------------------
-- Read path (dashboard)

-- Top `n` values of one column over the selected hits, as [{ "key": …, "count": … }].
create or replace function stats.top(p_site text, p_from timestamptz, p_to timestamptz, p_column text, n integer)
returns jsonb
language plpgsql stable security invoker set search_path = '' as $$
declare
  result jsonb;
begin
  if p_column not in ('path', 'referrer', 'browser', 'os', 'device', 'lang', 'tz') then
    raise exception 'unknown column %', p_column;
  end if;
  execute format(
    'select coalesce(jsonb_agg(jsonb_build_object(''key'', k, ''count'', c) order by c desc, k), ''[]''::jsonb)
       from (select %1$I as k, count(*) as c from stats.hits
              where site = $1 and ts >= $2 and ts < $3 group by %1$I order by count(*) desc, %1$I limit $4) t',
    p_column)
  into result using p_site, p_from, p_to, n;
  return result;
end $$;

-- Everything the dashboard shows for one site and period. `p_bucket` is 'hour' or 'day' (in `p_tz`).
-- "visitors" counts distinct daily hashes, so over several days it is the sum of the daily unique visitors.
create or replace function stats.summary(
  p_site text, p_from timestamptz, p_to timestamptz, p_bucket text default 'day', p_tz text default 'UTC',
  p_top integer default 10
) returns jsonb
language plpgsql stable security invoker set search_path = '' as $$
declare
  result jsonb;
begin
  if p_bucket not in ('hour', 'day') then
    raise exception 'unknown bucket %', p_bucket;
  end if;
  select jsonb_build_object(
    'views', (select count(*) from stats.hits h where h.site = p_site and h.ts >= p_from and h.ts < p_to),
    'visitors', (select count(distinct h.visitor) from stats.hits h
                  where h.site = p_site and h.ts >= p_from and h.ts < p_to),
    'series', (select coalesce(jsonb_agg(jsonb_build_object('t', b, 'views', v, 'visitors', u) order by b), '[]'::jsonb)
                 from (select date_trunc(p_bucket, h.ts at time zone p_tz) as b, count(*) as v,
                              count(distinct h.visitor) as u
                         from stats.hits h where h.site = p_site and h.ts >= p_from and h.ts < p_to
                        group by 1) s),
    'pages', stats.top(p_site, p_from, p_to, 'path', p_top),
    'referrers', stats.top(p_site, p_from, p_to, 'referrer', p_top),
    'browsers', stats.top(p_site, p_from, p_to, 'browser', p_top),
    'os', stats.top(p_site, p_from, p_to, 'os', p_top),
    'devices', stats.top(p_site, p_from, p_to, 'device', p_top),
    'langs', stats.top(p_site, p_from, p_to, 'lang', p_top),
    'timezones', stats.top(p_site, p_from, p_to, 'tz', p_top)
  ) into result;
  return result;
end $$;

grant execute on function stats.can_read(), stats.is_admin() to authenticated;
grant execute on function stats.top(text, timestamptz, timestamptz, text, integer) to authenticated;
grant execute on function stats.summary(text, timestamptz, timestamptz, text, text, integer) to authenticated;

-- ---------------------------------------------------------------------------------------------------------------
-- Retention: hits older than 13 months are deleted (CNIL guidance for consent-free audience measurement).

create or replace function stats.prune(months integer default 13) returns bigint
language plpgsql security definer set search_path = '' as $$
declare
  removed bigint;
begin
  delete from stats.hits where ts < now() - make_interval(months => months);
  get diagnostics removed = row_count;
  return removed;
end $$;
revoke all on function stats.prune(integer) from public, anon, authenticated;

do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.schedule('stats-prune', '17 3 * * *', 'select stats.prune()');
  else
    raise notice 'pg_cron is not enabled: run select stats.prune() yourself, or enable pg_cron and re-run this file';
  end if;
end $$;
