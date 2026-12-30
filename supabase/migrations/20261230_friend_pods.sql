-- JACKED Friend Pods · Supabase PostgreSQL migration
-- Requires Supabase Auth with email OTP enabled. Run ONCE in SQL Editor.
-- These tables are not directly readable/writable via the public Data API.
-- All operations go through authenticated, authorization-checked RPC functions.
create table if not exists public.jacked_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default 'JACKED member'
    check (char_length(display_name) between 1 and 42),
  updated_at timestamptz not null default now()
);
create table if not exists public.jacked_pods (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 64),
  created_at timestamptz not null default now()
);
create table if not exists public.jacked_pod_members (
  pod_id uuid not null references public.jacked_pods(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  status text not null check (status in ('pending','active')),
  joined_at timestamptz not null default now(),
  approved_at timestamptz,
  primary key (pod_id,user_id)
);
create table if not exists public.jacked_pod_invites (
  code text primary key check (code ~ '^[A-F0-9]{16}$'),
  pod_id uuid not null references public.jacked_pods(id) on delete cascade,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  claimed_by uuid references auth.users(id) on delete set null,
  claimed_at timestamptz
);
create table if not exists public.jacked_pod_progress (
  pod_id uuid not null references public.jacked_pods(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  flags jsonb not null default '{}'::jsonb,
  payload jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  primary key (pod_id,user_id),
  foreign key (pod_id,user_id) references public.jacked_pod_members(pod_id,user_id) on delete cascade,
  check (octet_length(payload::text) <= 6000)
);
create index if not exists jacked_members_uid_idx on public.jacked_pod_members(user_id);
create index if not exists jacked_invites_pod_idx on public.jacked_pod_invites(pod_id);

alter table public.jacked_profiles enable row level security;
alter table public.jacked_pods enable row level security;
alter table public.jacked_pod_members enable row level security;
alter table public.jacked_pod_invites enable row level security;
alter table public.jacked_pod_progress enable row level security;

-- Explicitly disallow direct API table access: secure RPC is the ONLY entry point.
revoke all on public.jacked_profiles, public.jacked_pods, public.jacked_pod_members,
  public.jacked_pod_invites, public.jacked_pod_progress from public, anon, authenticated;

-- Each RPC checks auth.uid(), ownership and accepted membership independently.
create or replace function public.jacked_set_display_name(p_name text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  if p_name is null or char_length(btrim(p_name)) not between 1 and 42
    then raise exception 'Enter a name between 1 and 42 characters'; end if;
  insert into public.jacked_profiles(user_id,display_name,updated_at)
  values(auth.uid(),btrim(p_name),now())
  on conflict (user_id) do update set display_name=excluded.display_name,updated_at=now();
end;
$$;

create or replace function public.jacked_create_pod(p_name text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare v_id uuid;
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  if p_name is null or char_length(btrim(p_name)) not between 1 and 64
    then raise exception 'Pod name must have 1 to 64 characters'; end if;
  if (select count(*) from public.jacked_pods where owner_id=auth.uid())>=3
    then raise exception 'Maximum of three Pods per account'; end if;
  insert into public.jacked_pods(owner_id,name) values(auth.uid(),btrim(p_name))
    returning id into v_id;
  insert into public.jacked_pod_members(pod_id,user_id,status,approved_at)
    values(v_id,auth.uid(),'active',now());
  return v_id;
end;
$$;

create or replace function public.jacked_create_invite(p_pod_id uuid)
returns text language plpgsql security definer set search_path = '' as $$
declare v_code text;
begin
  if auth.uid() is null or not exists (
    select 1 from public.jacked_pods where id=p_pod_id and owner_id=auth.uid()
  ) then raise exception 'Only the Pod creator can invite'; end if;

  -- Only one guest per Pod. Generating a new code invalidates the old one.
  if exists (select 1 from public.jacked_pod_members
             where pod_id=p_pod_id and user_id<>auth.uid())
    then raise exception 'Pod already has a pending or active friend'; end if;
  delete from public.jacked_pod_invites where pod_id=p_pod_id;
  -- 64 unpredictable random bits; single use; expires after 48 hours.
  v_code=upper(substr(replace(gen_random_uuid()::text,'-',''),1,16));
  insert into public.jacked_pod_invites(code,pod_id,expires_at)
    values(v_code,p_pod_id,now()+interval '48 hours');
  return v_code;
end;
$$;

create or replace function public.jacked_join_pod(p_code text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare v_id uuid;v_owner uuid;
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  if p_code is null or upper(btrim(p_code)) !~ '^[A-F0-9]{16}$'
    then raise exception 'Enter the 16-character invitation code'; end if;
  select p.id,p.owner_id into v_id,v_owner
    from public.jacked_pod_invites i
    join public.jacked_pods p on p.id=i.pod_id
    where i.code=upper(btrim(p_code)) and i.claimed_at is null and i.expires_at>now()
    for update of i;
  if v_id is null then raise exception 'Invite expired or already used'; end if;
  if v_owner=auth.uid() then raise exception 'You cannot join your own Pod'; end if;
  -- Lock the Pod to prevent simultaneous join races from exceeding 2 members.
  perform 1 from public.jacked_pods where id=v_id for update;
  if exists(select 1 from public.jacked_pod_members where pod_id=v_id and user_id<>v_owner)
    then raise exception 'This Pod already has a friend'; end if;
  insert into public.jacked_pod_members(pod_id,user_id,status)
    values(v_id,auth.uid(),'pending');
  update public.jacked_pod_invites set claimed_by=auth.uid(),claimed_at=now()
    where code=upper(btrim(p_code));
  return v_id;
end;
$$;

create or replace function public.jacked_respond_to_request(p_pod_id uuid,p_friend_id uuid,p_approve boolean)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null or not exists(
    select 1 from public.jacked_pods where id=p_pod_id and owner_id=auth.uid()
  ) then raise exception 'Only the Pod owner may approve requests'; end if;
  -- Serialize approval with in-flight progress publishing.
  perform 1 from public.jacked_pods where id=p_pod_id for update;
  if p_friend_id=auth.uid() or not exists(
    select 1 from public.jacked_pod_members where pod_id=p_pod_id
      and user_id=p_friend_id and status='pending'
  ) then raise exception 'No pending request for this person'; end if;
  if p_approve is true then
    -- New acceptance MUST NOT reveal a prior member's cloud snapshot.
    -- Both people explicitly opt in to sharing again for this exact pairing.
    delete from public.jacked_pod_progress where pod_id=p_pod_id;
    update public.jacked_pod_members set status='active',approved_at=now()
      where pod_id=p_pod_id and user_id=p_friend_id;
  else
    delete from public.jacked_pod_members where pod_id=p_pod_id and user_id=p_friend_id;
  end if;
end;
$$;

create or replace function public.jacked_list_pods()
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare v_output jsonb;
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  select coalesce(jsonb_agg(jsonb_build_object(
    'id',p.id,'name',p.name,'ownerId',p.owner_id,'myStatus',m.status,
    'created',p.created_at
  ) order by p.created_at desc),'[]'::jsonb) into v_output
  from public.jacked_pods p
  join public.jacked_pod_members m on m.pod_id=p.id
  where m.user_id=auth.uid();
  return v_output;
end;
$$;

create or replace function public.jacked_pod_dashboard(p_pod_id uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare v_my_status text;v_members jsonb;v_progress jsonb;v_name text;v_owner uuid;
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  select status into v_my_status from public.jacked_pod_members
    where pod_id=p_pod_id and user_id=auth.uid();
  if v_my_status is null then raise exception 'You are not a member of this Pod'; end if;
  select name,owner_id into v_name,v_owner from public.jacked_pods where id=p_pod_id;
  select coalesce(jsonb_agg(jsonb_build_object(
    'userId',m.user_id,'name',coalesce(pr.display_name,'JACKED member'),
    'status',m.status,'joinedAt',m.joined_at
  ) order by m.joined_at),'[]'::jsonb) into v_members
  from public.jacked_pod_members m
  left join public.jacked_profiles pr on pr.user_id=m.user_id
  where m.pod_id=p_pod_id
    and (v_my_status='active' or m.user_id=auth.uid());
  if v_my_status='active' then
    select coalesce(jsonb_agg(jsonb_build_object(
      'userId',s.user_id,'flags',s.flags,'payload',s.payload,
      'updatedAt',s.updated_at
    )),'[]'::jsonb) into v_progress
    from public.jacked_pod_progress s
    join public.jacked_pod_members m on m.pod_id=s.pod_id
      and m.user_id=s.user_id and m.status='active'
    where s.pod_id=p_pod_id;
  else
    v_progress='[]'::jsonb;
  end if;
  return jsonb_build_object('id',p_pod_id,'name',v_name,'ownerId',v_owner,
    'myUserId',auth.uid(),'myStatus',v_my_status,'members',v_members,'progress',v_progress);
end;
$$;

-- On a project that tested an earlier preview, remove the prior insecure
-- three-argument overload before installing the membership-scoped version.
drop function if exists public.jacked_publish_progress(uuid,jsonb,jsonb);

create or replace function public.jacked_publish_progress(
  p_pod_id uuid,p_flags jsonb,p_payload jsonb,p_scope jsonb
) returns void language plpgsql security definer set search_path = '' as $
declare v_flags jsonb;v_payload jsonb;v_my_joined timestamptz;v_peer_user uuid;v_peer_joined timestamptz;
begin
  if auth.uid() is null or not exists(
    select 1 from public.jacked_pod_members
      where pod_id=p_pod_id and user_id=auth.uid() and status='active'
  ) then raise exception 'Only accepted members may share progress'; end if;
  -- Hold the Pod lock until the snapshot write commits. Approval/removal
  -- uses the same lock so stale snapshots cannot race a membership change.
  perform 1 from public.jacked_pods where id=p_pod_id for update;
  if jsonb_typeof(p_flags) <> 'object' or jsonb_typeof(p_payload) <> 'object' or
    octet_length(p_payload::text)>6000 then raise exception 'Invalid progress payload'; end if;

  -- Require the publisher to use the CURRENT accepted member pairing.
  -- A stale upload racing an approval/removal must never expose old metrics.
  if p_scope is null or jsonb_typeof(p_scope)<>'object'
    then raise exception 'Current membership consent required'; end if;
  select joined_at into v_my_joined from public.jacked_pod_members
    where pod_id=p_pod_id and user_id=auth.uid() and status='active';
  if nullif(p_scope->>'myJoinedAt','')::timestamptz is distinct from v_my_joined
    then raise exception 'Membership changed. Please approve sharing again'; end if;
  select user_id,joined_at into v_peer_user,v_peer_joined
    from public.jacked_pod_members
    where pod_id=p_pod_id and user_id<>auth.uid() and status='active';
  if v_peer_user is null then
    if p_scope->>'peerId' is not null or p_scope->>'peerJoinedAt' is not null
      then raise exception 'Friend changed. Please approve sharing again'; end if;
  else
    if p_scope->>'peerId' is distinct from v_peer_user::text or
       nullif(p_scope->>'peerJoinedAt','')::timestamptz is distinct from v_peer_joined
      then raise exception 'Friend changed. Please approve sharing again'; end if;
  end if;

  -- Server also whitelists five categories. Unapproved keys never reach shared rows.
  v_flags=jsonb_build_object(
    'gym',coalesce(p_flags->>'gym','false')='true',
    'habits',coalesce(p_flags->>'habits','false')='true',
    'weight',coalesce(p_flags->>'weight','false')='true',
    'goals',coalesce(p_flags->>'goals','false')='true',
    'nutrition',coalesce(p_flags->>'nutrition','false')='true'
  );
  v_payload=jsonb_strip_nulls(jsonb_build_object(
    'gym',case when (v_flags->>'gym')='true' then p_payload->'gym' else null end,
    'habits',case when (v_flags->>'habits')='true' then p_payload->'habits' else null end,
    'weight',case when (v_flags->>'weight')='true' then p_payload->'weight' else null end,
    'goals',case when (v_flags->>'goals')='true' then p_payload->'goals' else null end,
    'nutrition',case when (v_flags->>'nutrition')='true' then p_payload->'nutrition' else null end
  ));
  insert into public.jacked_pod_progress(pod_id,user_id,flags,payload,updated_at)
  values(p_pod_id,auth.uid(),v_flags,v_payload,now())
  on conflict(pod_id,user_id) do update
    set flags=excluded.flags,payload=excluded.payload,updated_at=now();
end;
$$;

create or replace function public.jacked_withdraw_progress(p_pod_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  delete from public.jacked_pod_progress where pod_id=p_pod_id and user_id=auth.uid();
end;
$$;

create or replace function public.jacked_leave_or_close_pod(p_pod_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare v_owner uuid;
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  if not exists(select 1 from public.jacked_pod_members where pod_id=p_pod_id and user_id=auth.uid())
    then raise exception 'You are not a member'; end if;
  select owner_id into v_owner from public.jacked_pods where id=p_pod_id;
  if v_owner=auth.uid() then
    -- Closing the Pod removes all cloud copies and access in one transaction.
    delete from public.jacked_pods where id=p_pod_id;
  else
    delete from public.jacked_pod_members where pod_id=p_pod_id and user_id=auth.uid();
  end if;
end;
$$;

create or replace function public.jacked_remove_friend(p_pod_id uuid,p_friend_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null or not exists(
    select 1 from public.jacked_pods where id=p_pod_id and owner_id=auth.uid()
  ) then raise exception 'Only the Pod creator can remove a friend'; end if;
  if p_friend_id=auth.uid() then raise exception 'Cannot remove the owner'; end if;
  perform 1 from public.jacked_pods where id=p_pod_id for update;
  delete from public.jacked_pod_members where pod_id=p_pod_id and user_id=p_friend_id;
  -- Also erase the owner's previous shared snapshot. A replacement friend
  -- should see no previous data before the owner grants new sharing consent.
  delete from public.jacked_pod_progress where pod_id=p_pod_id;
end;
$$;

-- Functions in public are otherwise executable by PUBLIC by default.
revoke all on function public.jacked_set_display_name(text) from public,anon;
revoke all on function public.jacked_create_pod(text) from public,anon;
revoke all on function public.jacked_create_invite(uuid) from public,anon;
revoke all on function public.jacked_join_pod(text) from public,anon;
revoke all on function public.jacked_respond_to_request(uuid,uuid,boolean) from public,anon;
revoke all on function public.jacked_list_pods() from public,anon;
revoke all on function public.jacked_pod_dashboard(uuid) from public,anon;
revoke all on function public.jacked_publish_progress(uuid,jsonb,jsonb,jsonb) from public,anon;
revoke all on function public.jacked_withdraw_progress(uuid) from public,anon;
revoke all on function public.jacked_leave_or_close_pod(uuid) from public,anon;
revoke all on function public.jacked_remove_friend(uuid,uuid) from public,anon;

grant execute on function public.jacked_set_display_name(text) to authenticated;
grant execute on function public.jacked_create_pod(text) to authenticated;
grant execute on function public.jacked_create_invite(uuid) to authenticated;
grant execute on function public.jacked_join_pod(text) to authenticated;
grant execute on function public.jacked_respond_to_request(uuid,uuid,boolean) to authenticated;
grant execute on function public.jacked_list_pods() to authenticated;
grant execute on function public.jacked_pod_dashboard(uuid) to authenticated;
grant execute on function public.jacked_publish_progress(uuid,jsonb,jsonb,jsonb) to authenticated;
grant execute on function public.jacked_withdraw_progress(uuid) to authenticated;
grant execute on function public.jacked_leave_or_close_pod(uuid) to authenticated;
grant execute on function public.jacked_remove_friend(uuid,uuid) to authenticated;

-- OTP requests and invite-code guessing are also limited by Supabase Auth rate
-- limits and by long, single-use codes. For public/multi-user deployment,
-- add an edge-level per-user rate limit and account abuse controls.
