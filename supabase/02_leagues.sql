-- FantaBike · leghe private (da eseguire DOPO schema.sql)
-- Supabase → SQL Editor → New query → incolla tutto → Run

-- ============ TABELLE ============
create table if not exists public.leagues (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) between 2 and 40),
  race text not null check (race in ('vuelta','tour')),
  owner uuid not null references public.profiles(id) on delete cascade,
  invite_code text not null unique default upper(substr(md5(random()::text || clock_timestamp()::text), 1, 8)),
  created_at timestamptz not null default now()
);

create table if not exists public.members (
  league_id uuid not null references public.leagues(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  team_name text not null check (length(trim(team_name)) between 2 and 30),
  kit jsonb not null default '{"b":"#1f6feb","a":"#ffffff","p":"sash"}'::jsonb,
  joined_at timestamptz not null default now(),
  primary key (league_id, user_id)
);
create unique index if not exists members_team_unique on public.members (league_id, lower(trim(team_name)));

-- le scelte ora appartengono a una lega (la vecchia tabella senza lega viene sostituita)
drop table if exists public.picks cascade;
create table public.picks (
  league_id uuid not null,
  user_id uuid not null,
  stage int not null,
  rider text not null check (length(trim(rider)) between 2 and 60),
  rider_key text generated always as (lower(regexp_replace(trim(rider), '\s+', ' ', 'g'))) stored,
  updated_at timestamptz not null default now(),
  primary key (league_id, user_id, stage),
  foreign key (league_id, user_id) references public.members(league_id, user_id) on delete cascade
);
-- lo stesso corridore non si può scegliere due volte nella stessa lega
create unique index picks_no_repeat on public.picks (league_id, user_id, rider_key);

-- ============ FUNZIONI DI SUPPORTO ============
create or replace function public.is_member(p_league uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.members where league_id = p_league and user_id = auth.uid())
$$;
create or replace function public.league_race(p_league uuid) returns text
language sql stable security definer set search_path = public as $$
  select race from public.leagues where id = p_league
$$;
create or replace function public.stage_open(p_league uuid, p_stage int) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.stages s join public.leagues l on l.race = s.race
                 where l.id = p_league and s.stage = p_stage and now() < s.lock_at)
     and not exists (select 1 from public.results r join public.leagues l on l.race = r.race
                 where l.id = p_league and r.stage = p_stage)
$$;
create or replace function public.stage_locked(p_league uuid, p_stage int) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.stages s join public.leagues l on l.race = s.race
                 where l.id = p_league and s.stage = p_stage and now() >= s.lock_at)
$$;

-- crea una lega ed entra come primo partecipante
create or replace function public.create_league(p_name text, p_race text, p_team text, p_kit jsonb)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_id uuid;
begin
  if auth.uid() is null then raise exception 'not_authenticated'; end if;
  insert into public.leagues (name, race, owner) values (trim(p_name), p_race, auth.uid()) returning id into v_id;
  insert into public.members (league_id, user_id, team_name, kit) values (v_id, auth.uid(), trim(p_team), coalesce(p_kit, '{}'::jsonb));
  return v_id;
end $$;

-- anteprima di una lega dal codice d'invito (prima di entrare)
create or replace function public.league_preview(p_code text)
returns table(id uuid, name text, race text, owner_name text, members int, already boolean)
language sql stable security definer set search_path = public as $$
  select l.id, l.name, l.race, p.display_name,
         (select count(*)::int from public.members m where m.league_id = l.id),
         exists (select 1 from public.members m where m.league_id = l.id and m.user_id = auth.uid())
  from public.leagues l join public.profiles p on p.id = l.owner
  where l.invite_code = upper(trim(p_code))
$$;

-- entra in una lega con il codice d'invito
create or replace function public.join_league(p_code text, p_team text, p_kit jsonb)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_id uuid;
begin
  if auth.uid() is null then raise exception 'not_authenticated'; end if;
  select id into v_id from public.leagues where invite_code = upper(trim(p_code));
  if v_id is null then raise exception 'bad_code'; end if;
  if (select count(*) from public.members where league_id = v_id) >= 50 then raise exception 'league_full'; end if;
  insert into public.members (league_id, user_id, team_name, kit) values (v_id, auth.uid(), trim(p_team), coalesce(p_kit, '{}'::jsonb))
    on conflict (league_id, user_id) do nothing;
  return v_id;
end $$;

-- quante scelte per tappa nella lega (senza rivelare chi ha scelto cosa)
drop function if exists public.pick_counts(text);
create or replace function public.pick_counts(p_league uuid)
returns table(stage int, n int)
language sql stable security definer set search_path = public as $$
  select stage, count(*)::int from public.picks where league_id = p_league and public.is_member(p_league) group by stage
$$;

-- per l'organizzatore: tutti i corridori scelti in una tappa, in tutte le leghe
create or replace function public.riders_picked(p_race text, p_stage int)
returns table(rider text)
language sql stable security definer set search_path = public as $$
  select min(p.rider) from public.picks p join public.leagues l on l.id = p.league_id
  where public.is_admin() and l.race = p_race and p.stage = p_stage
  group by p.rider_key order by 1
$$;

-- la corsa di una lega si può cambiare solo finché nessuno ha fatto scelte
create or replace function public.guard_league() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.owner is distinct from old.owner and auth.uid() is not null and not public.is_admin() then raise exception 'not allowed'; end if;
  if new.race is distinct from old.race and exists (select 1 from public.picks where league_id = old.id) then
    raise exception 'race_locked';
  end if;
  return new;
end $$;
drop trigger if exists guard_league on public.leagues;
create trigger guard_league before update on public.leagues for each row execute function public.guard_league();

grant execute on function public.create_league(text,text,text,jsonb), public.league_preview(text), public.join_league(text,text,jsonb),
  public.pick_counts(uuid), public.riders_picked(text,int) to authenticated;

-- ============ SICUREZZA (RLS) ============
alter table public.leagues enable row level security;
alter table public.members enable row level security;
alter table public.picks   enable row level security;

drop policy if exists "leagues read"   on public.leagues;
drop policy if exists "leagues update" on public.leagues;
drop policy if exists "leagues delete" on public.leagues;
create policy "leagues read"   on public.leagues for select to authenticated using (public.is_member(id) or public.is_admin());
create policy "leagues update" on public.leagues for update to authenticated using (owner = auth.uid()) with check (owner = auth.uid());
create policy "leagues delete" on public.leagues for delete to authenticated using (owner = auth.uid());

drop policy if exists "members read"   on public.members;
drop policy if exists "members update" on public.members;
drop policy if exists "members delete" on public.members;
create policy "members read"   on public.members for select to authenticated using (public.is_member(league_id) or public.is_admin());
create policy "members update" on public.members for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
-- esci tu (tranne il creatore) oppure il creatore espelle qualcun altro
create policy "members delete" on public.members for delete to authenticated using (
  (user_id = auth.uid() and not exists (select 1 from public.leagues l where l.id = league_id and l.owner = auth.uid()))
  or (user_id <> auth.uid() and exists (select 1 from public.leagues l where l.id = league_id and l.owner = auth.uid())));

-- scelte: le tue sempre; quelle degli altri membri solo dopo la chiusura della tappa
create policy "picks read" on public.picks for select to authenticated using (
  user_id = auth.uid() or public.is_admin() or (public.is_member(league_id) and public.stage_locked(league_id, stage)));
create policy "picks insert" on public.picks for insert to authenticated with check (
  user_id = auth.uid() and public.is_member(league_id) and public.stage_open(league_id, stage));
create policy "picks update" on public.picks for update to authenticated
  using (user_id = auth.uid() and public.stage_open(league_id, stage))
  with check (user_id = auth.uid() and public.stage_open(league_id, stage));
create policy "picks delete" on public.picks for delete to authenticated
  using (user_id = auth.uid() and public.stage_open(league_id, stage));

revoke insert on public.leagues, public.members from authenticated;   -- si entra solo con create_league / join_league
revoke update on public.leagues from authenticated;
grant update (name, race) on public.leagues to authenticated;
revoke update on public.members from authenticated;
grant update (team_name, kit) on public.members to authenticated;

-- ============ TEMPO REALE ============
do $$ begin
  begin alter publication supabase_realtime add table public.picks;   exception when others then null; end;
  begin alter publication supabase_realtime add table public.members; exception when others then null; end;
  begin alter publication supabase_realtime add table public.leagues; exception when others then null; end;
end $$;
