-- Run the whole file in the pilot SQL Editor as the project operator.
-- Synthetic auth IDs, memberships, workouts and results exist only in this transaction.
begin;
do $test$
declare
    team uuid := gen_random_uuid();
    other_team uuid := gen_random_uuid();
    coach uuid := gen_random_uuid();
    first_user uuid := gen_random_uuid();
    second_user uuid := gen_random_uuid();
    other_coach uuid := gen_random_uuid();
    first_athlete uuid := gen_random_uuid();
    second_athlete uuid := gen_random_uuid();
    workout uuid := gen_random_uuid();
    exercise uuid := gen_random_uuid();
    repetition uuid := gen_random_uuid();
    visible integer;
    changed integer;
begin
    insert into auth.users(id) values (coach),(first_user),(second_user),(other_coach);
    insert into public.teams(id,name) values (team,'Privacy test'),(other_team,'Other test team');
    insert into public.memberships(team_id,user_id,role) values
        (team,coach,'coach'),(team,first_user,'athlete'),(team,second_user,'athlete'),(other_team,other_coach,'coach');
    insert into public.athletes(id,team_id,name,discipline,user_id) values
        (first_athlete,team,'Fixture A','Sprint',first_user),(second_athlete,team,'Fixture B','Sprint',second_user);
    insert into public.sessions(id,team_id,title,day,start_time,location,objective,status,group_name)
        values (workout,team,'Privacy test',current_date,'09:00','','','Planned','Test');
    insert into public.blocks(id,position,team_id,session_id,name,category,distance,reps,sets,recovery,set_recovery,target,intensity,weight,instructions)
        values (exercise,0,team,workout,'60 m','Sprinting',60,1,1,'','','','','','');
    insert into public.reps(id,team_id,session_id,block_id,ordinal)
        values (repetition,team,workout,exercise,1);
    insert into public.participants(id,team_id,session_id,athlete_id,attendance,note) values
        (gen_random_uuid(),team,workout,first_athlete,'Present',''),(gen_random_uuid(),team,workout,second_athlete,'Present','');
    perform set_config('request.jwt.claim.sub',coach::text,true);
    set local role authenticated;
    insert into public.results(id,team_id,session_id,athlete_id,rep_id,value,note,wind,method) values
        (gen_random_uuid(),team,workout,first_athlete,repetition,'7.21','','','Hand'),
        (gen_random_uuid(),team,workout,second_athlete,repetition,'7.32','','','Hand');
    select count(*) into visible from public.results where session_id=workout;
    if visible<>2 then raise exception 'Coach visibility failed'; end if;
    perform set_config('request.jwt.claim.sub',first_user::text,true);
    select count(*) into visible from public.results where session_id=workout and athlete_id=first_athlete;
    if visible<>1 then raise exception 'Own-result visibility failed'; end if;
    if exists(select from public.results where session_id=workout and athlete_id=second_athlete) then
        raise exception 'Peer result visible';
    end if;
    update public.results set value='8.00' where session_id=workout;
    get diagnostics changed = row_count;
    if changed<>0 then raise exception 'Athlete could edit official results'; end if;
    begin
        perform public.save_changes(team,'[]'::jsonb);
        raise exception 'Athlete save RPC accepted';
    exception when raise_exception then
        if sqlerrm<>'Coach access required' then raise; end if;
    end;
    perform set_config('request.jwt.claim.sub',other_coach::text,true);
    if exists(select from public.results where session_id=workout) then raise exception 'Cross-team read allowed'; end if;
    reset role;
    set local role anon;
    begin
        perform 1 from public.results where session_id=workout;
        raise exception 'Anonymous table access allowed';
    exception when insufficient_privilege then null;
    end;
    reset role;
end $test$;
rollback;
select 'Passed: coach writes, athlete reads, peer privacy, official-result protection, team isolation and anonymous denial.' as pilot_privacy_check;
