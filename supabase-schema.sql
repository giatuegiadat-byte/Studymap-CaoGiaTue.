-- StudyMap Supabase schema. Run this once in Supabase SQL Editor.
-- Server API access uses SUPABASE_SECRET_KEY; never expose that key to browsers.

create table if not exists public.study_poll_stats (
  lesson_id text primary key,
  votes bigint not null default 0 check (votes >= 0),
  satisfaction_total bigint not null default 0 check (satisfaction_total >= 0),
  satisfaction_counts jsonb not null default '{"1":0,"2":0,"3":0,"4":0,"5":0}'::jsonb,
  options jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists public.study_poll_votes (
  vote_id uuid primary key,
  firebase_uid text not null,
  lesson_id text not null,
  choices text[] not null,
  satisfaction smallint not null check (satisfaction between 1 and 5),
  created_at timestamptz not null default now()
);
create index if not exists study_poll_votes_user_time_idx
  on public.study_poll_votes (firebase_uid, created_at desc);
create index if not exists study_poll_votes_lesson_idx
  on public.study_poll_votes (lesson_id, created_at desc);

create table if not exists public.study_feedback (
  id uuid primary key,
  firebase_uid text not null,
  text varchar(500) not null check (length(btrim(text)) between 1 and 500),
  display_name varchar(80) not null default 'Học sinh StudyMap',
  created_at timestamptz not null default now()
);
create index if not exists study_feedback_created_idx
  on public.study_feedback (created_at desc);
create table if not exists public.study_feedback_rate_limits (
  id bigint generated always as identity primary key,
  firebase_uid text not null,
  created_at timestamptz not null default now()
);
create index if not exists study_feedback_rate_limits_user_time_idx
  on public.study_feedback_rate_limits (firebase_uid, created_at desc);

create table if not exists public.study_leaderboard_entries (
  week_start date not null,
  scope text not null check (scope in ('all', '6', '7', '8', '9')),
  firebase_uid text not null,
  display_name text not null default 'Học sinh StudyMap',
  grade text not null default '',
  avatar text not null default 'default',
  pet text not null default '',
  frame text not null default '',
  points bigint not null default 0 check (points >= 0),
  updated_at timestamptz not null default now(),
  primary key (week_start, scope, firebase_uid)
);
create index if not exists study_leaderboard_rank_idx
  on public.study_leaderboard_entries (week_start, scope, points desc, updated_at asc);

create table if not exists public.study_profiles (
  firebase_uid text primary key,
  profile jsonb not null default '{}'::jsonb,
  revision bigint not null default 0 check (revision >= 0),
  source_revision bigint not null default 0 check (source_revision >= 0),
  updated_at timestamptz not null default now()
);
alter table public.study_profiles
  add column if not exists revision bigint not null default 0;
alter table public.study_profiles
  add column if not exists source_revision bigint not null default 0;

create table if not exists public.study_farms (
  firebase_uid text primary key,
  farm jsonb not null default '{}'::jsonb,
  revision bigint not null default 0 check (revision >= 0),
  source_revision bigint not null default 0 check (source_revision >= 0),
  updated_at timestamptz not null default now()
);
alter table public.study_farms
  add column if not exists revision bigint not null default 0;
alter table public.study_farms
  add column if not exists source_revision bigint not null default 0;

create table if not exists public.study_transactions (
  request_id uuid primary key,
  firebase_uid text not null,
  action text not null,
  request_payload jsonb,
  status text not null check (status in ('pending', 'completed', 'failed')),
  result jsonb,
  created_at timestamptz not null default now(),
  completed_at timestamptz
);
alter table public.study_transactions
  add column if not exists request_payload jsonb;
create index if not exists study_transactions_user_time_idx
  on public.study_transactions (firebase_uid, created_at desc);

create or replace function public.studymap_commit_account_state(
  p_firebase_uid text,
  p_request_id uuid,
  p_action text,
  p_expected_profile_revision bigint,
  p_profile jsonb,
  p_expected_farm_revision bigint,
  p_farm jsonb,
  p_result jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_existing public.study_transactions%rowtype;
  v_profile_revision bigint;
  v_farm_revision bigint;
  v_inserted integer;
  v_request_payload jsonb;
begin
  if p_firebase_uid is null or p_firebase_uid = ''
    or p_request_id is null
    or p_action is null or p_action !~ '^[a-z][a-z0-9-]{0,63}$'
    or p_expected_profile_revision is null or p_expected_profile_revision < -1
    or p_expected_farm_revision is null or p_expected_farm_revision < -1
    or (p_profile is not null and jsonb_typeof(p_profile) <> 'object')
    or (p_farm is not null and jsonb_typeof(p_farm) <> 'object')
    or (p_result is not null and jsonb_typeof(p_result) <> 'object') then
    raise exception 'invalid_account_transaction' using errcode = '22023';
  end if;

  v_request_payload := jsonb_build_object(
    'profile', p_profile,
    'farm', p_farm,
    'expectedProfileRevision', p_expected_profile_revision,
    'expectedFarmRevision', p_expected_farm_revision,
    'result', p_result
  );

  perform pg_advisory_xact_lock(hashtextextended('account:' || p_firebase_uid, 0));

  insert into public.study_transactions
    (request_id, firebase_uid, action, request_payload, status, result)
  values
    (p_request_id, p_firebase_uid, p_action, v_request_payload, 'pending', null)
  on conflict (request_id) do nothing;
  get diagnostics v_inserted = row_count;

  if v_inserted = 0 then
    select * into v_existing
    from public.study_transactions
    where request_id = p_request_id
    for update;
    if v_existing.firebase_uid <> p_firebase_uid
      or v_existing.action <> p_action
      or v_existing.request_payload is null
      or v_existing.request_payload <> v_request_payload then
      raise exception 'account_transaction_id_conflict' using errcode = '22023';
    end if;
    if v_existing.status = 'completed' then
      return jsonb_build_object('ok', true, 'duplicate', true, 'result', v_existing.result);
    end if;
    raise exception 'account_transaction_incomplete' using errcode = '40001';
  end if;

  if p_profile is not null then
    select revision into v_profile_revision
    from public.study_profiles
    where firebase_uid = p_firebase_uid
    for update;
    if coalesce(v_profile_revision, -1) <> p_expected_profile_revision then
      raise exception 'profile_revision_conflict' using errcode = '40001';
    end if;
    insert into public.study_profiles (firebase_uid, profile, revision, updated_at)
    values (p_firebase_uid, p_profile, 0, now())
    on conflict (firebase_uid) do update set
      profile = excluded.profile,
      revision = public.study_profiles.revision + 1,
      updated_at = now();
  end if;

  if p_farm is not null then
    select revision into v_farm_revision
    from public.study_farms
    where firebase_uid = p_firebase_uid
    for update;
    if coalesce(v_farm_revision, -1) <> p_expected_farm_revision then
      raise exception 'farm_revision_conflict' using errcode = '40001';
    end if;
    insert into public.study_farms (firebase_uid, farm, revision, updated_at)
    values (p_firebase_uid, p_farm, 0, now())
    on conflict (firebase_uid) do update set
      farm = excluded.farm,
      revision = public.study_farms.revision + 1,
      updated_at = now();
  end if;

  update public.study_transactions
  set status = 'completed',
      result = coalesce(p_result, '{}'::jsonb),
      completed_at = now()
  where request_id = p_request_id;

  return jsonb_build_object('ok', true, 'duplicate', false, 'result', coalesce(p_result, '{}'::jsonb));
end;
$$;

create or replace function public.studymap_mirror_account_snapshot(
  p_firebase_uid text,
  p_profile_revision bigint,
  p_profile jsonb,
  p_farm_revision bigint,
  p_farm jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_profiles integer := 0;
  v_farms integer := 0;
begin
  if p_firebase_uid is null or p_firebase_uid = ''
    or (p_profile is null) <> (p_profile_revision is null)
    or (p_farm is null) <> (p_farm_revision is null)
    or (p_profile_revision is not null and p_profile_revision < 0)
    or (p_farm_revision is not null and p_farm_revision < 0)
    or (p_profile is not null and jsonb_typeof(p_profile) <> 'object')
    or (p_farm is not null and jsonb_typeof(p_farm) <> 'object')
    or (p_profile is null and p_farm is null) then
    raise exception 'invalid_account_snapshot' using errcode = '22023';
  end if;

  perform pg_advisory_xact_lock(hashtextextended('account:' || p_firebase_uid, 0));

  if p_profile is not null then
    insert into public.study_profiles
      (firebase_uid, profile, source_revision, revision, updated_at)
    values
      (p_firebase_uid, p_profile, p_profile_revision, 0, now())
    on conflict (firebase_uid) do update set
      profile = excluded.profile,
      source_revision = excluded.source_revision,
      revision = public.study_profiles.revision + 1,
      updated_at = now()
    where public.study_profiles.source_revision <= excluded.source_revision;
    get diagnostics v_profiles = row_count;
  end if;

  if p_farm is not null then
    insert into public.study_farms
      (firebase_uid, farm, source_revision, revision, updated_at)
    values
      (p_firebase_uid, p_farm, p_farm_revision, 0, now())
    on conflict (firebase_uid) do update set
      farm = excluded.farm,
      source_revision = excluded.source_revision,
      revision = public.study_farms.revision + 1,
      updated_at = now()
    where public.study_farms.source_revision <= excluded.source_revision;
    get diagnostics v_farms = row_count;
  end if;

  return jsonb_build_object('ok', true, 'profiles', v_profiles, 'farms', v_farms);
end;
$$;

alter table public.study_poll_stats enable row level security;
alter table public.study_poll_votes enable row level security;
alter table public.study_feedback enable row level security;
alter table public.study_feedback_rate_limits enable row level security;
alter table public.study_leaderboard_entries enable row level security;
alter table public.study_profiles enable row level security;
alter table public.study_farms enable row level security;
alter table public.study_transactions enable row level security;

grant select on public.study_poll_stats, public.study_feedback, public.study_leaderboard_entries
  to anon, authenticated;
grant all on public.study_poll_stats, public.study_poll_votes, public.study_feedback,
  public.study_feedback_rate_limits, public.study_leaderboard_entries, public.study_profiles,
  public.study_farms, public.study_transactions to service_role;
drop policy if exists "public read poll totals" on public.study_poll_stats;
create policy "public read poll totals" on public.study_poll_stats
  for select to anon, authenticated using (true);
drop policy if exists "public read feedback" on public.study_feedback;
create policy "public read feedback" on public.study_feedback
  for select to anon, authenticated using (true);
drop policy if exists "public read leaderboard" on public.study_leaderboard_entries;
create policy "public read leaderboard" on public.study_leaderboard_entries
  for select to anon, authenticated using (true);

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'study_poll_stats'
  ) then
    alter publication supabase_realtime add table public.study_poll_stats;
  end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'study_feedback'
  ) then
    alter publication supabase_realtime add table public.study_feedback;
  end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'study_leaderboard_entries'
  ) then
    alter publication supabase_realtime add table public.study_leaderboard_entries;
  end if;
end
$$;

create or replace function public.studymap_submit_poll_vote(
  p_firebase_uid text,
  p_lesson_id text,
  p_vote_id uuid,
  p_choices text[],
  p_satisfaction smallint
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_votes integer;
  v_choices text[];
  v_allowed text[] := array['design','motion','lessons','practice','farm','companion','achievements'];
begin
  if p_firebase_uid is null or p_firebase_uid = ''
    or p_lesson_id is null or p_lesson_id !~ '^[A-Za-z0-9_-]{1,100}$'
    or p_satisfaction not between 1 and 5
    or coalesce(cardinality(p_choices), 0) < 1
    or exists (select 1 from unnest(p_choices) as c where not (c = any(v_allowed))) then
    raise exception 'invalid_poll_vote' using errcode = '22023';
  end if;
  select array_agg(choice order by choice) into v_choices
  from (select distinct choice from unnest(p_choices) as input(choice)) choices;

  perform pg_advisory_xact_lock(hashtextextended(p_firebase_uid, 0));
  if exists (
    select 1 from public.study_poll_votes
    where vote_id = p_vote_id
      and firebase_uid = p_firebase_uid
      and lesson_id = p_lesson_id
      and choices = v_choices
      and satisfaction = p_satisfaction
  ) then
    return jsonb_build_object('ok', true, 'duplicate', true);
  elsif exists (select 1 from public.study_poll_votes where vote_id = p_vote_id) then
    raise exception 'poll_vote_id_conflict' using errcode = '22023';
  end if;

  select count(*) into v_votes
  from public.study_poll_votes
  where firebase_uid = p_firebase_uid
    and created_at > now() - interval '24 hours';
  if v_votes >= 50 then
    return jsonb_build_object('ok', false, 'rateLimited', true);
  end if;

  insert into public.study_poll_votes (vote_id, firebase_uid, lesson_id, choices, satisfaction)
  values (p_vote_id, p_firebase_uid, p_lesson_id, v_choices, p_satisfaction);

  insert into public.study_poll_stats (lesson_id, votes, satisfaction_total, satisfaction_counts, options)
  values (
    p_lesson_id,
    1,
    p_satisfaction,
    jsonb_build_object('1', (p_satisfaction = 1)::integer, '2', (p_satisfaction = 2)::integer,
      '3', (p_satisfaction = 3)::integer, '4', (p_satisfaction = 4)::integer, '5', (p_satisfaction = 5)::integer),
    (select jsonb_object_agg(option_key, case when option_key = any(p_choices) then 1 else 0 end)
      from unnest(v_allowed) as options(option_key))
  )
  on conflict (lesson_id) do update set
    votes = public.study_poll_stats.votes + 1,
    satisfaction_total = public.study_poll_stats.satisfaction_total + excluded.satisfaction_total,
    satisfaction_counts = (
      select jsonb_object_agg(k, coalesce((public.study_poll_stats.satisfaction_counts ->> k)::integer, 0)
        + coalesce((excluded.satisfaction_counts ->> k)::integer, 0))
      from unnest(array['1','2','3','4','5']) as ratings(k)
    ),
    options = (
      select jsonb_object_agg(k, coalesce((public.study_poll_stats.options ->> k)::integer, 0)
        + coalesce((excluded.options ->> k)::integer, 0))
      from unnest(v_allowed) as option_keys(k)
    ),
    updated_at = now();

  return jsonb_build_object('ok', true, 'duplicate', false);
end;
$$;

create or replace function public.studymap_submit_feedback(
  p_firebase_uid text,
  p_id uuid,
  p_text text,
  p_display_name text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_count integer;
  v_inserted integer;
begin
  if p_firebase_uid is null or p_firebase_uid = ''
    or p_text is null or length(btrim(p_text)) < 1 or length(p_text) > 500 then
    raise exception 'invalid_feedback' using errcode = '22023';
  end if;
  if exists (
    select 1 from public.study_feedback
    where id = p_id and firebase_uid = p_firebase_uid and text = btrim(p_text)
  ) then
    return jsonb_build_object('ok', true, 'duplicate', true);
  elsif exists (select 1 from public.study_feedback where id = p_id) then
    raise exception 'feedback_id_conflict' using errcode = '22023';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('feedback:' || p_firebase_uid, 0));
  select count(*) into v_count from public.study_feedback_rate_limits
    where firebase_uid = p_firebase_uid and created_at > now() - interval '1 minute';
  if v_count >= 5 then
    return jsonb_build_object('ok', false, 'rateLimited', true);
  end if;

  insert into public.study_feedback_rate_limits (firebase_uid) values (p_firebase_uid);
  insert into public.study_feedback (id, firebase_uid, text, display_name)
  values (p_id, p_firebase_uid, btrim(p_text), coalesce(nullif(btrim(p_display_name), ''), 'Học sinh StudyMap'))
  on conflict (id) do nothing;
  get diagnostics v_inserted = row_count;
  return jsonb_build_object('ok', true, 'duplicate', v_inserted = 0);
end;
$$;

create or replace function public.studymap_upsert_leaderboard_entry(
  p_week_start date,
  p_scope text,
  p_firebase_uid text,
  p_display_name text,
  p_grade text,
  p_avatar text,
  p_pet text,
  p_frame text,
  p_points bigint,
  p_updated_at timestamptz
)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.study_leaderboard_entries
    (week_start, scope, firebase_uid, display_name, grade, avatar, pet, frame, points, updated_at)
  values
    (p_week_start, p_scope, p_firebase_uid, p_display_name, p_grade, p_avatar, p_pet, p_frame, p_points, p_updated_at)
  on conflict (week_start, scope, firebase_uid) do update set
    display_name = excluded.display_name,
    grade = excluded.grade,
    avatar = excluded.avatar,
    pet = excluded.pet,
    frame = excluded.frame,
    points = excluded.points,
    updated_at = excluded.updated_at;
$$;

revoke all on function public.studymap_submit_poll_vote(text,text,uuid,text[],smallint) from public, anon, authenticated;
revoke all on function public.studymap_submit_feedback(text,uuid,text,text) from public, anon, authenticated;
revoke all on function public.studymap_upsert_leaderboard_entry(date,text,text,text,text,text,text,text,bigint,timestamptz) from public, anon, authenticated;
revoke all on function public.studymap_commit_account_state(text,uuid,text,bigint,jsonb,bigint,jsonb,jsonb) from public, anon, authenticated;
grant execute on function public.studymap_submit_poll_vote(text,text,uuid,text[],smallint) to service_role;
grant execute on function public.studymap_submit_feedback(text,uuid,text,text) to service_role;
grant execute on function public.studymap_upsert_leaderboard_entry(date,text,text,text,text,text,text,text,bigint,timestamptz) to service_role;
grant execute on function public.studymap_commit_account_state(text,uuid,text,bigint,jsonb,bigint,jsonb,jsonb) to service_role;
revoke all on function public.studymap_mirror_account_snapshot(text,bigint,jsonb,bigint,jsonb) from public, anon, authenticated;
grant execute on function public.studymap_mirror_account_snapshot(text,bigint,jsonb,bigint,jsonb) to service_role;
