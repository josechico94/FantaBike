-- FantaBike · elenco corridori per corsa (da eseguire DOPO 02_leagues.sql)
-- Supabase → SQL Editor → New query → incolla tutto → Run

create table if not exists public.riders (
  race text not null check (race in ('vuelta','tour')),
  name text not null check (length(trim(name)) between 2 and 60),
  team text not null default '',
  bib int,
  rider_key text generated always as (lower(regexp_replace(trim(name), '\s+', ' ', 'g'))) stored,
  updated_at timestamptz not null default now(),
  primary key (race, rider_key)
);

alter table public.riders enable row level security;
drop policy if exists "riders read"  on public.riders;
drop policy if exists "riders write" on public.riders;
create policy "riders read"  on public.riders for select to authenticated using (true);
create policy "riders write" on public.riders for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- se per la corsa esiste un elenco, si può scegliere solo un corridore dell'elenco
create or replace function public.check_rider() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_race text;
begin
  select race into v_race from public.leagues where id = new.league_id;
  if exists (select 1 from public.riders where race = v_race)
     and not exists (select 1 from public.riders where race = v_race and rider_key = lower(regexp_replace(trim(new.rider), '\s+', ' ', 'g'))) then
    raise exception 'rider_not_in_list';
  end if;
  return new;
end $$;
drop trigger if exists check_rider on public.picks;
create trigger check_rider before insert or update on public.picks
  for each row execute function public.check_rider();

do $$ begin
  begin alter publication supabase_realtime add table public.riders; exception when others then null; end;
end $$;
