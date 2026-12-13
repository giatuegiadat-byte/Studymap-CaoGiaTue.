-- StudyMap Supabase schema. Run this once in Supabase SQL Editor.
-- Server API access uses SUPABASE_SECRET_KEY; never expose that key to browsers.

create table if not exists public.study_documents (
  path text primary key,
  collection_path text not null,
  data jsonb not null default '{}'::jsonb check (jsonb_typeof(data) = 'object'),
  version bigint not null default 1 check (version > 0),
  updated_at timestamptz not null default now()
);
create index if not exists study_documents_collection_path_idx
  on public.study_documents (collection_path, path);
alter table public.study_documents enable row level security;
revoke all on public.study_documents from public, anon, authenticated;
grant all on public.study_documents to service_role;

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
  public_id uuid not null default gen_random_uuid(),
  profile jsonb not null default '{}'::jsonb,
  revision bigint not null default 0 check (revision >= 0),
  source_revision bigint not null default 0 check (source_revision >= 0),
  updated_at timestamptz not null default now()
);
alter table public.study_profiles
  add column if not exists public_id uuid default gen_random_uuid();
update public.study_profiles set public_id = gen_random_uuid() where public_id is null;
alter table public.study_profiles
  alter column public_id set not null;
create unique index if not exists study_profiles_public_id_idx
  on public.study_profiles (public_id);
create index if not exists study_profiles_display_name_idx
  on public.study_profiles ((profile ->> 'displayName'));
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

create table if not exists public.study_friend_requests (
  id uuid primary key default gen_random_uuid(),
  requester_uid text not null references public.study_profiles(firebase_uid) on delete cascade,
  recipient_uid text not null references public.study_profiles(firebase_uid) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'rejected')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (requester_uid <> recipient_uid),
  unique (requester_uid, recipient_uid)
);
create index if not exists study_friend_requests_recipient_idx
  on public.study_friend_requests (recipient_uid, status, created_at desc);
create index if not exists study_friend_requests_requester_idx
  on public.study_friend_requests (requester_uid, status, created_at desc);

create table if not exists public.study_friendships (
  user_a text not null references public.study_profiles(firebase_uid) on delete cascade,
  user_b text not null references public.study_profiles(firebase_uid) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_a, user_b),
  check (user_a < user_b)
);
create index if not exists study_friendships_user_b_idx
  on public.study_friendships (user_b, user_a);

create table if not exists public.study_user_blocks (
  blocker_uid text not null references public.study_profiles(firebase_uid) on delete cascade,
  blocked_uid text not null references public.study_profiles(firebase_uid) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_uid, blocked_uid),
  check (blocker_uid <> blocked_uid)
);

create table if not exists public.study_messages (
  id uuid primary key,
  sender_uid text not null references public.study_profiles(firebase_uid) on delete cascade,
  recipient_uid text not null references public.study_profiles(firebase_uid) on delete cascade,
  body varchar(500) not null check (length(btrim(body)) between 1 and 500),
  created_at timestamptz not null default now(),
  check (sender_uid <> recipient_uid)
);
create index if not exists study_messages_pair_time_idx
  on public.study_messages (sender_uid, recipient_uid, created_at desc);
create index if not exists study_messages_recipient_time_idx
  on public.study_messages (recipient_uid, sender_uid, created_at desc);

create table if not exists public.study_message_reports (
  id uuid primary key default gen_random_uuid(),
  message_id uuid not null references public.study_messages(id) on delete cascade,
  reporter_uid text not null references public.study_profiles(firebase_uid) on delete cascade,
  created_at timestamptz not null default now(),
  unique (message_id, reporter_uid)
);

create table if not exists public.study_social_rate_limits (
  id uuid primary key default gen_random_uuid(),
  firebase_uid text not null,
  action text not null,
  created_at timestamptz not null default now()
);
create index if not exists study_social_rate_limits_user_action_time_idx
  on public.study_social_rate_limits (firebase_uid, action, created_at desc);

alter table public.study_friend_requests enable row level security;
alter table public.study_friendships enable row level security;
alter table public.study_user_blocks enable row level security;
alter table public.study_messages enable row level security;
alter table public.study_message_reports enable row level security;
alter table public.study_social_rate_limits enable row level security;
revoke all on public.study_friend_requests, public.study_friendships, public.study_user_blocks,
  public.study_messages, public.study_message_reports, public.study_social_rate_limits
  from anon, authenticated;
grant all on public.study_friend_requests, public.study_friendships, public.study_user_blocks,
  public.study_messages, public.study_message_reports, public.study_social_rate_limits to service_role;

create or replace function public.studymap_social_action(
  p_firebase_uid text,
  p_action text,
  p_target_public_id uuid default null,
  p_request_id uuid default null,
  p_message_id uuid default null,
  p_text text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_target_uid text;
  v_request public.study_friend_requests%rowtype;
  v_count integer;
  v_inserted integer;
  v_payload jsonb;
begin
  if p_firebase_uid is null or not exists (
    select 1 from public.study_profiles where firebase_uid = p_firebase_uid
  ) then
    return jsonb_build_object('ok', false, 'status', 409, 'error', 'Hãy tải lại hồ sơ rồi thử lại nhé.');
  end if;

  if p_action = 'limit-search' then
    perform pg_advisory_xact_lock(hashtext(p_firebase_uid || ':social-search'));
    select count(*) into v_count from public.study_social_rate_limits
      where firebase_uid = p_firebase_uid and action = 'search'
        and created_at > now() - interval '1 minute';
    if v_count >= 10 then
      return jsonb_build_object('ok', false, 'rateLimited', true);
    end if;
    insert into public.study_social_rate_limits (firebase_uid, action) values (p_firebase_uid, 'search');
    return jsonb_build_object('ok', true);
  end if;

  if p_action = 'limit-chat-send' then
    select firebase_uid into v_target_uid from public.study_profiles
      where public_id = p_target_public_id;
    if v_target_uid is null or v_target_uid = p_firebase_uid
      or not exists (
        select 1 from public.study_friendships
        where user_a = least(p_firebase_uid, v_target_uid)
          and user_b = greatest(p_firebase_uid, v_target_uid)
      )
      or exists (
        select 1 from public.study_user_blocks
        where (blocker_uid = p_firebase_uid and blocked_uid = v_target_uid)
          or (blocker_uid = v_target_uid and blocked_uid = p_firebase_uid)
      ) then
      return jsonb_build_object('ok', false, 'status', 403, 'error', 'Chỉ bạn bè mới có thể trò chuyện.');
    end if;
    perform pg_advisory_xact_lock(hashtext(p_firebase_uid || ':chat-attempt'));
    select count(*) into v_count from public.study_social_rate_limits
      where firebase_uid = p_firebase_uid and action = 'chat-attempt'
        and created_at > now() - interval '1 minute';
    if v_count >= 10 then
      return jsonb_build_object('ok', false, 'rateLimited', true);
    end if;
    insert into public.study_social_rate_limits (firebase_uid, action) values (p_firebase_uid, 'chat-attempt');
    return jsonb_build_object('ok', true);
  end if;

  if p_action = 'list' then
    perform pg_advisory_xact_lock(hashtext(p_firebase_uid || ':social-list'));
    select count(*) into v_count from public.study_social_rate_limits
      where firebase_uid = p_firebase_uid and action = 'list'
        and created_at > now() - interval '1 minute';
    if v_count >= 30 then
      return jsonb_build_object('ok', false, 'rateLimited', true);
    end if;
    insert into public.study_social_rate_limits (firebase_uid, action) values (p_firebase_uid, 'list');
    select jsonb_build_object(
      'friends', coalesce((
        select jsonb_agg(jsonb_build_object(
          'id', other.public_id,
          'displayName', other.profile ->> 'displayName',
          'grade', other.profile ->> 'grade',
          'avatar', other.profile ->> 'avatar'
        ) order by other.profile ->> 'displayName')
        from public.study_friendships f
        join public.study_profiles other
          on other.firebase_uid = case when f.user_a = p_firebase_uid then f.user_b else f.user_a end
        where p_firebase_uid in (f.user_a, f.user_b)
      ), '[]'::jsonb),
      'incoming', coalesce((
        select jsonb_agg(jsonb_build_object(
          'requestId', r.id,
          'id', other.public_id,
          'displayName', other.profile ->> 'displayName',
          'grade', other.profile ->> 'grade'
        ) order by r.created_at desc)
        from public.study_friend_requests r
        join public.study_profiles other on other.firebase_uid = r.requester_uid
        where r.recipient_uid = p_firebase_uid and r.status = 'pending'
      ), '[]'::jsonb),
      'outgoing', coalesce((
        select jsonb_agg(jsonb_build_object(
          'id', other.public_id,
          'displayName', other.profile ->> 'displayName',
          'grade', other.profile ->> 'grade'
        ) order by r.created_at desc)
        from public.study_friend_requests r
        join public.study_profiles other on other.firebase_uid = r.recipient_uid
        where r.requester_uid = p_firebase_uid and r.status = 'pending'
      ), '[]'::jsonb)
    ) into v_payload;
    return coalesce(v_payload, '{}'::jsonb);
  end if;

  if p_action in ('send-request', 'block', 'get-messages', 'send-message') then
    select firebase_uid into v_target_uid from public.study_profiles
      where public_id = p_target_public_id;
    if v_target_uid is null or v_target_uid = p_firebase_uid then
      return jsonb_build_object('ok', false, 'status', 404, 'error', 'Không tìm thấy người dùng này.');
    end if;
  end if;

  if p_action = 'send-request' then
    if exists (
      select 1 from public.study_user_blocks
      where (blocker_uid = p_firebase_uid and blocked_uid = v_target_uid)
        or (blocker_uid = v_target_uid and blocked_uid = p_firebase_uid)
    ) then
      return jsonb_build_object('ok', false, 'status', 409, 'error', 'Không thể gửi lời mời đến tài khoản này.');
    end if;
    if exists (
      select 1 from public.study_friendships
      where user_a = least(p_firebase_uid, v_target_uid)
        and user_b = greatest(p_firebase_uid, v_target_uid)
    ) then
      return jsonb_build_object('ok', false, 'status', 409, 'error', 'Hai bạn đã là bạn bè rồi.');
    end if;
    perform pg_advisory_xact_lock(hashtext(p_firebase_uid || ':friend-request'));
    select count(*) into v_count from public.study_friend_requests
      where requester_uid = p_firebase_uid and created_at > now() - interval '1 hour';
    if v_count >= 10 then
      return jsonb_build_object('ok', false, 'rateLimited', true);
    end if;
    insert into public.study_friend_requests (requester_uid, recipient_uid)
      values (p_firebase_uid, v_target_uid)
      on conflict (requester_uid, recipient_uid) do update
        set status = 'pending', created_at = now(), updated_at = now()
        where public.study_friend_requests.status = 'rejected';
    get diagnostics v_inserted = row_count;
    if v_inserted = 0 then
      return jsonb_build_object('ok', false, 'status', 409, 'error', 'Lời mời này đã được gửi hoặc đang chờ bạn xác nhận.');
    end if;
    return jsonb_build_object('ok', true);
  end if;

  if p_action in ('accept-request', 'reject-request') then
    select * into v_request from public.study_friend_requests
      where id = p_request_id and recipient_uid = p_firebase_uid and status = 'pending'
      for update;
    if not found then
      return jsonb_build_object('ok', false, 'status', 404, 'error', 'Lời mời không còn hiệu lực.');
    end if;
    if p_action = 'accept-request' then
      if exists (
        select 1 from public.study_user_blocks
        where (blocker_uid = p_firebase_uid and blocked_uid = v_request.requester_uid)
          or (blocker_uid = v_request.requester_uid and blocked_uid = p_firebase_uid)
      ) then
        return jsonb_build_object('ok', false, 'status', 409, 'error', 'Không thể chấp nhận lời mời này.');
      end if;
      insert into public.study_friendships (user_a, user_b)
        values (least(p_firebase_uid, v_request.requester_uid), greatest(p_firebase_uid, v_request.requester_uid))
        on conflict do nothing;
      update public.study_friend_requests set status = 'accepted', updated_at = now()
        where id = p_request_id;
      update public.study_friend_requests set status = 'accepted', updated_at = now()
        where requester_uid = p_firebase_uid and recipient_uid = v_request.requester_uid and status = 'pending';
    else
      update public.study_friend_requests set status = 'rejected', updated_at = now()
        where id = p_request_id;
    end if;
    return jsonb_build_object('ok', true);
  end if;

  if p_action = 'block' then
    insert into public.study_user_blocks (blocker_uid, blocked_uid)
      values (p_firebase_uid, v_target_uid) on conflict do nothing;
    delete from public.study_friendships
      where user_a = least(p_firebase_uid, v_target_uid)
        and user_b = greatest(p_firebase_uid, v_target_uid);
    update public.study_friend_requests set status = 'rejected', updated_at = now()
      where status = 'pending'
        and ((requester_uid = p_firebase_uid and recipient_uid = v_target_uid)
          or (requester_uid = v_target_uid and recipient_uid = p_firebase_uid));
    return jsonb_build_object('ok', true);
  end if;

  if p_action in ('get-messages', 'send-message') then
    if not exists (
      select 1 from public.study_friendships
      where user_a = least(p_firebase_uid, v_target_uid)
        and user_b = greatest(p_firebase_uid, v_target_uid)
    ) or exists (
      select 1 from public.study_user_blocks
      where (blocker_uid = p_firebase_uid and blocked_uid = v_target_uid)
        or (blocker_uid = v_target_uid and blocked_uid = p_firebase_uid)
    ) then
      return jsonb_build_object('ok', false, 'status', 403, 'error', 'Chỉ bạn bè mới có thể trò chuyện.');
    end if;
    if p_action = 'get-messages' then
      perform pg_advisory_xact_lock(hashtext(p_firebase_uid || ':chat-read'));
      select count(*) into v_count from public.study_social_rate_limits
        where firebase_uid = p_firebase_uid and action = 'chat-read'
          and created_at > now() - interval '1 minute';
      if v_count >= 60 then
        return jsonb_build_object('ok', false, 'rateLimited', true);
      end if;
      insert into public.study_social_rate_limits (firebase_uid, action) values (p_firebase_uid, 'chat-read');
      select coalesce(jsonb_agg(jsonb_build_object(
        'id', recent.id,
        'mine', recent.sender_uid = p_firebase_uid,
        'body', recent.body,
        'createdAt', recent.created_at
      ) order by recent.created_at), '[]'::jsonb)
        into v_payload
        from (
          select id, sender_uid, body, created_at from public.study_messages
          where (sender_uid = p_firebase_uid and recipient_uid = v_target_uid)
            or (sender_uid = v_target_uid and recipient_uid = p_firebase_uid)
          order by created_at desc limit 100
        ) recent;
      return jsonb_build_object('ok', true, 'messages', coalesce(v_payload, '[]'::jsonb));
    end if;
    if p_text is null or length(btrim(p_text)) < 1 or length(p_text) > 500 then
      return jsonb_build_object('ok', false, 'status', 400, 'error', 'Tin nhắn cần có từ 1 đến 500 ký tự.');
    end if;
    if exists (select 1 from public.study_messages where id = p_message_id and sender_uid = p_firebase_uid) then
      return jsonb_build_object('ok', true, 'duplicate', true);
    end if;
    perform pg_advisory_xact_lock(hashtext(p_firebase_uid || ':chat-message'));
    select count(*) into v_count from public.study_messages
      where sender_uid = p_firebase_uid and created_at > now() - interval '1 minute';
    if v_count >= 20 then
      return jsonb_build_object('ok', false, 'rateLimited', true);
    end if;
    insert into public.study_messages (id, sender_uid, recipient_uid, body)
      values (p_message_id, p_firebase_uid, v_target_uid, btrim(p_text));
    return jsonb_build_object('ok', true);
  end if;

  if p_action = 'report-message' then
    if not exists (
      select 1 from public.study_messages m
      where m.id = p_message_id
        and m.sender_uid <> p_firebase_uid
        and m.recipient_uid = p_firebase_uid
    ) then
      return jsonb_build_object('ok', false, 'status', 404, 'error', 'Không tìm thấy tin nhắn cần báo cáo.');
    end if;
    perform pg_advisory_xact_lock(hashtext(p_firebase_uid || ':chat-report'));
    select count(*) into v_count from public.study_message_reports
      where reporter_uid = p_firebase_uid and created_at > now() - interval '1 day';
    if v_count >= 5 then
      return jsonb_build_object('ok', false, 'rateLimited', true);
    end if;
    insert into public.study_message_reports (message_id, reporter_uid)
      values (p_message_id, p_firebase_uid) on conflict do nothing;
    return jsonb_build_object('ok', true);
  end if;

  return jsonb_build_object('ok', false, 'status', 400, 'error', 'Thao tác kết bạn không hợp lệ.');
end;
$$;

revoke all on function public.studymap_social_action(text,text,uuid,uuid,uuid,text) from public, anon, authenticated;
grant execute on function public.studymap_social_action(text,text,uuid,uuid,uuid,text) to service_role;

create or replace function public.studymap_resolve_document_timestamps(p_value jsonb, p_now timestamptz)
returns jsonb
language plpgsql
set search_path = ''
as $$
declare
  v_result jsonb;
begin
  if p_value = '{"__studymapServerTimestamp": true}'::jsonb then
    return to_jsonb(p_now);
  end if;
  if jsonb_typeof(p_value) = 'object' then
    select coalesce(jsonb_object_agg(key, public.studymap_resolve_document_timestamps(value, p_now)), '{}'::jsonb)
      into v_result from jsonb_each(p_value);
    return v_result;
  end if;
  if jsonb_typeof(p_value) = 'array' then
    select coalesce(jsonb_agg(public.studymap_resolve_document_timestamps(value, p_now)), '[]'::jsonb)
      into v_result from jsonb_array_elements(p_value);
    return v_result;
  end if;
  return p_value;
end;
$$;

create or replace function public.studymap_commit_documents(p_reads jsonb, p_writes jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_item jsonb;
  v_path text;
  v_collection_path text;
  v_current_version bigint;
  v_exists boolean;
  v_data jsonb;
  v_now timestamptz := clock_timestamp();
begin
  if auth.role() is distinct from 'service_role' then
    raise exception 'service_role_required' using errcode = '42501';
  end if;
  if jsonb_typeof(p_reads) is distinct from 'array'
    or jsonb_typeof(p_writes) is distinct from 'array'
    or jsonb_array_length(p_reads) + jsonb_array_length(p_writes) > 500 then
    raise exception 'invalid_document_transaction' using errcode = '22023';
  end if;

  for v_item in select value from jsonb_array_elements(p_reads) loop
    v_path := v_item ->> 'path';
    if v_path is null or v_path !~ '^[A-Za-z0-9_-]+(/[A-Za-z0-9_-]+)*$'
      or array_length(string_to_array(v_path, '/'), 1) % 2 <> 0
      or jsonb_typeof(v_item -> 'exists') is distinct from 'boolean'
      or coalesce((v_item ->> 'version')::bigint, -1) < 0 then
      raise exception 'invalid_document_read' using errcode = '22023';
    end if;
  end loop;
  for v_item in select value from jsonb_array_elements(p_writes) loop
    v_path := v_item ->> 'path';
    if v_path is null or v_path !~ '^[A-Za-z0-9_-]+(/[A-Za-z0-9_-]+)*$'
      or array_length(string_to_array(v_path, '/'), 1) % 2 <> 0
      or (v_item ->> 'type') not in ('set', 'create', 'delete')
      or (v_item ->> 'type') <> 'delete' and jsonb_typeof(v_item -> 'data') is distinct from 'object' then
      raise exception 'invalid_document_write' using errcode = '22023';
    end if;
  end loop;

  for v_path in
    select distinct path from (
      select value ->> 'path' as path from jsonb_array_elements(p_reads)
      union all
      select value ->> 'path' as path from jsonb_array_elements(p_writes)
    ) paths order by path
  loop
    perform pg_advisory_xact_lock(hashtextextended('document:' || v_path, 0));
  end loop;

  for v_item in select value from jsonb_array_elements(p_reads) loop
    v_path := v_item ->> 'path';
    select version into v_current_version from public.study_documents where path = v_path;
    v_exists := found;
    if v_exists <> (v_item ->> 'exists')::boolean
      or v_exists and v_current_version <> (v_item ->> 'version')::bigint then
      return jsonb_build_object('committed', false, 'conflict', true);
    end if;
  end loop;

  for v_item in select value from jsonb_array_elements(p_writes) loop
    if v_item ->> 'type' = 'create'
      and exists (select 1 from public.study_documents where path = v_item ->> 'path') then
      return jsonb_build_object('committed', false, 'conflict', true);
    end if;
  end loop;

  for v_item in select value from jsonb_array_elements(p_writes) loop
    v_path := v_item ->> 'path';
    if v_item ->> 'type' = 'delete' then
      delete from public.study_documents where path = v_path;
      continue;
    end if;
    v_collection_path := regexp_replace(v_path, '/[^/]+$', '');
    v_data := public.studymap_resolve_document_timestamps(v_item -> 'data', v_now);
    if v_item ->> 'type' = 'set' and coalesce((v_item ->> 'merge')::boolean, false) then
      insert into public.study_documents (path, collection_path, data, version, updated_at)
      values (v_path, v_collection_path, v_data, 1, v_now)
      on conflict (path) do update set
        data = public.study_documents.data || excluded.data,
        version = public.study_documents.version + 1,
        updated_at = v_now;
    else
      insert into public.study_documents (path, collection_path, data, version, updated_at)
      values (v_path, v_collection_path, v_data, 1, v_now)
      on conflict (path) do update set
        data = excluded.data,
        version = public.study_documents.version + 1,
        updated_at = v_now;
    end if;
  end loop;

  return jsonb_build_object('committed', true);
end;
$$;

revoke all on function public.studymap_resolve_document_timestamps(jsonb,timestamptz) from public, anon, authenticated;
revoke all on function public.studymap_commit_documents(jsonb,jsonb) from public, anon, authenticated;
grant execute on function public.studymap_commit_documents(jsonb,jsonb) to service_role;
