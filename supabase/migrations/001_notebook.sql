begin;
create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated;
create table public.teams(id uuid primary key default gen_random_uuid(),name text not null);
create table public.memberships(team_id uuid references public.teams on delete cascade,user_id uuid references auth.users on delete cascade,role text not null check(role in ('coach','athlete')),primary key(team_id,user_id));
create table public.athletes(id uuid primary key,team_id uuid not null references public.teams,name text not null,discipline text not null,archived boolean not null default false,user_id uuid,unique(team_id,id),unique(team_id,user_id),foreign key(team_id,user_id) references public.memberships);
create table public.groups(id uuid primary key,team_id uuid not null references public.teams,name text not null,unique(team_id,id));
create table public.group_members(id uuid primary key,team_id uuid not null,athlete_id uuid not null,group_id uuid not null,unique(athlete_id,group_id),foreign key(team_id,athlete_id) references public.athletes(team_id,id),foreign key(team_id,group_id) references public.groups(team_id,id));
create table public.sessions(id uuid primary key,team_id uuid not null references public.teams,title text not null,day date not null,start_time time not null,location text not null,objective text not null,status text not null check(status in ('Planned','Ongoing','Completed')),group_name text not null,unique(team_id,id));
create table public.blocks(id uuid primary key,position integer not null check(position>=0),team_id uuid not null,session_id uuid not null,name text not null,category text not null,distance numeric not null check(distance>=0),reps integer not null check(reps between 1 and 100),sets integer not null check(sets between 1 and 20),recovery text not null,set_recovery text not null,target text not null,intensity text not null,weight text not null,instructions text not null,unique(team_id,session_id,id),foreign key(team_id,session_id) references public.sessions(team_id,id));
create table public.reps(id uuid primary key,team_id uuid not null,session_id uuid not null,block_id uuid not null,ordinal integer not null check(ordinal>0),unique(block_id,ordinal),unique(team_id,session_id,id),foreign key(team_id,session_id,block_id) references public.blocks(team_id,session_id,id));
create table public.participants(id uuid primary key,team_id uuid not null,session_id uuid not null,athlete_id uuid not null,attendance text not null check(attendance in ('Unmarked','Present','Absent','Late')),note text not null,unique(team_id,session_id,athlete_id),foreign key(team_id,session_id) references public.sessions(team_id,id),foreign key(team_id,athlete_id) references public.athletes(team_id,id));
create table public.modifications(id uuid primary key,team_id uuid not null,session_id uuid not null,athlete_id uuid not null,block_id uuid not null,count integer not null check(count between 0 and 2000),target text not null,unique(athlete_id,block_id),foreign key(team_id,session_id,block_id) references public.blocks(team_id,session_id,id),foreign key(team_id,session_id,athlete_id) references public.participants(team_id,session_id,athlete_id));
create table public.results(id uuid primary key,team_id uuid not null,session_id uuid not null,athlete_id uuid not null,rep_id uuid not null,value text not null check(value in ('','DNS','DNF','Skipped') or case when value ~ '^(\d+:[0-5]\d|\d+)([.,]\d{1,3})?$' then replace(replace(value,':',''),',','.')::numeric>0 else false end),note text not null,wind text not null,method text not null check(method in ('Hand','FAT','Electronic gates','Unspecified')),unique(athlete_id,rep_id),foreign key(team_id,session_id,rep_id) references public.reps(team_id,session_id,id),foreign key(team_id,session_id,athlete_id) references public.participants(team_id,session_id,athlete_id));
create table public.competitions(id uuid primary key,team_id uuid not null references public.teams,name text not null,day date not null,location text not null,unique(team_id,id));
create table public.competition_results(id uuid primary key,team_id uuid not null,competition_id uuid not null,athlete_id uuid not null,event text not null,target numeric,official_mark numeric,placement integer,wind numeric,method text,indoors boolean,foreign key(team_id,competition_id) references public.competitions(team_id,id),foreign key(team_id,athlete_id) references public.athletes(team_id,id));
create table public.workout_templates(id uuid primary key,team_id uuid not null references public.teams,name text not null,blocks jsonb not null);
create function private.member(t uuid) returns boolean language sql stable security definer set search_path='' as $$select exists(select from public.memberships where team_id=t and user_id=(select auth.uid()))$$;
create function private.coach(t uuid) returns boolean language sql stable security definer set search_path='' as $$select exists(select from public.memberships where team_id=t and user_id=(select auth.uid()) and role='coach')$$;
create function private.own(t uuid,a uuid) returns boolean language sql stable security definer set search_path='' as $$select private.member(t) and exists(select from public.athletes where team_id=t and id=a and user_id=(select auth.uid()))$$;
create function private.assigned(t uuid,s uuid) returns boolean language sql stable security definer set search_path='' as $$select exists(select from public.participants where team_id=t and session_id=s and private.own(t,athlete_id))$$;
revoke all on all functions in schema private from public;
grant execute on all functions in schema private to authenticated;
do $$
declare tab text;
begin
foreach tab in array array['teams','memberships','athletes','groups','group_members','sessions','blocks','reps','participants','modifications','results','competitions','competition_results','workout_templates'] loop
 execute format('alter table public.%I enable row level security',tab);
 execute format('revoke all on public.%I from anon, authenticated',tab);
 execute format('grant select on public.%I to authenticated',tab);
 if tab not in ('teams','memberships') then
 execute format('grant insert,update,delete on public.%I to authenticated',tab);
 execute format('create policy coach_access on public.%I for all to authenticated using(private.coach(team_id)) with check(private.coach(team_id))',tab);
 end if;
end loop;
foreach tab in array array['participants','modifications','results','group_members','competition_results'] loop
 execute format('create policy own_read on public.%I for select to authenticated using(private.own(team_id,athlete_id))',tab);
end loop;
end $$;
create policy team_read on public.teams for select to authenticated using(private.member(id));
create policy membership_read on public.memberships for select to authenticated using(user_id=auth.uid() or private.coach(team_id));
create policy athlete_read on public.athletes for select to authenticated using(private.own(team_id,id));
create policy session_read on public.sessions for select to authenticated using(private.assigned(team_id,id));
create policy block_read on public.blocks for select to authenticated using(private.assigned(team_id,session_id));
create policy rep_read on public.reps for select to authenticated using(private.assigned(team_id,session_id));
create policy group_read on public.groups for select to authenticated using(exists(select from public.group_members m where m.group_id=groups.id and private.own(m.team_id,m.athlete_id)));
create policy competition_read on public.competitions for select to authenticated using(private.member(team_id));

-- One transaction per user action. Compare the previous row to detect stale edits.
create function public.save_changes(team uuid,changes jsonb) returns void language plpgsql security invoker set search_path='' as $$
declare c jsonb; tab text; prior jsonb; incoming jsonb; stored jsonb; rid uuid; cols text;
begin
if not private.coach(team) then raise exception 'Coach access required'; end if;
for c in select * from jsonb_array_elements(changes) loop
 tab:=c->>'table';
 if tab is null or tab not in ('athletes','groups','group_members','sessions','blocks','reps','participants','modifications','results','competitions') then raise exception 'Unexpected table';end if;
 prior:=nullif(c->'before','null'::jsonb); incoming:=nullif(c->'after','null'::jsonb);
 rid:=coalesce(incoming->>'id',prior->>'id')::uuid;
 execute format('select to_jsonb(x) from public.%I x where id=$1 and team_id=$2 for update',tab) into stored using rid,team;
 if (stored-'team_id') is distinct from prior then raise exception 'Record changed. Reload before editing.';end if;
 if incoming is null then execute format('delete from public.%I where id=$1 and team_id=$2',tab) using rid,team;
 else
 incoming:=incoming||jsonb_build_object('team_id',team);
 if prior is null then execute format('insert into public.%I select * from jsonb_populate_record(null::public.%I,$1)',tab,tab) using incoming;
 else
 select string_agg(format('%I',column_name),',') into cols from information_schema.columns where table_schema='public' and table_name=tab and column_name not in ('id','team_id');
 execute format('update public.%I set (%s)=(select %s from jsonb_populate_record(null::public.%I,$1)) where id=$2 and team_id=$3',tab,cols,cols,tab) using incoming,rid,team;
 end if;
 end if;
end loop;
end $$;
revoke all on function public.save_changes(uuid,jsonb) from public,anon;
grant execute on function public.save_changes(uuid,jsonb) to authenticated;
create index participants_by_athlete on public.participants(team_id,athlete_id,session_id);
create index sessions_by_date on public.sessions(team_id,day);
commit;
