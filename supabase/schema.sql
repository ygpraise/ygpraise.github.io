-- 유치부 찬양반 스키마. Supabase SQL Editor에 통째로 붙여 실행한다. 여러 번 실행해도 안전하다.

create table if not exists public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade
);
create table if not exists public.families (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code ~ '^[A-HJKMNP-Z2-9]{8}$'),
  label text not null check (length(label) between 1 and 40),
  revoked boolean not null default false,
  created_at timestamptz not null default now()
);
create table if not exists public.memberships (
  user_id uuid primary key references auth.users (id) on delete cascade,
  family_id uuid not null references public.families (id) on delete cascade,
  created_at timestamptz not null default now()
);
create table if not exists public.redeem_attempts (
  user_id uuid not null,
  ip text not null,
  at timestamptz not null default now()
);
create table if not exists public.weeks (
  sunday date primary key check (extract(dow from sunday) = 0),
  title text not null check (length(title) between 1 and 100),
  youtube_id text check (youtube_id ~ '^[A-Za-z0-9_-]{11}$'),
  video_path text,
  created_at timestamptz not null default now()
);
create table if not exists public.songs (
  id uuid primary key default gen_random_uuid(),
  sunday date not null check (extract(dow from sunday) = 0),
  title text not null check (length(title) between 1 and 100),
  position int not null default 1,
  path text not null,
  duration real not null default 0,
  created_at timestamptz not null default now()
);
create table if not exists public.photos (
  id uuid primary key default gen_random_uuid(),
  sunday date not null check (extract(dow from sunday) = 0),
  path text not null,
  created_at timestamptz not null default now()
);
create table if not exists public.notices (
  id uuid primary key default gen_random_uuid(),
  day date not null,
  title text not null check (length(title) between 1 and 100),
  body text not null default '' check (length(body) <= 5000),
  created_at timestamptz not null default now()
);
create table if not exists public.intro_photos (
  id uuid primary key default gen_random_uuid(),
  path text not null,
  created_at timestamptz not null default now()
);

-- 첸트 영상: 한 주에 여러 개. 유튜브 링크나 올린 파일 중 하나는 있어야 한다.
create table if not exists public.chants (
  id uuid primary key default gen_random_uuid(),
  sunday date not null check (extract(dow from sunday) = 0),
  title text not null check (length(title) between 1 and 100),
  youtube_id text check (youtube_id ~ '^[A-Za-z0-9_-]{11}$'),
  video_path text,
  created_at timestamptz not null default now(),
  check (youtube_id is not null or video_path is not null)
);

-- 공지 이미지: 비공개 저장소(media)의 notice/ 폴더. 사진 한 장이 한 행이라 수정이 서로 덮어쓰지 않는다.
create table if not exists public.notice_photos (
  id uuid primary key default gen_random_uuid(),
  notice_id uuid not null references public.notices (id) on delete cascade,
  path text not null check (path like 'notice/%'),
  created_at timestamptz not null default now()
);

-- 권한 확인 함수 ------------------------------------------------------------
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.admins where user_id = auth.uid())
     and not coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false);
$$;

create or replace function public.is_member() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.memberships m
    join public.families f on f.id = m.family_id
    where m.user_id = auth.uid() and not f.revoked
  );
$$;

-- 익명 계정은 SQL Editor에서도 관리자로 등록할 수 없다
create or replace function public.reject_anonymous_admin() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from auth.users where id = new.user_id and is_anonymous) then
    raise exception 'anonymous user cannot be an admin';
  end if;
  return new;
end $$;
drop trigger if exists admins_no_anonymous on public.admins;
create trigger admins_no_anonymous before insert or update on public.admins
  for each row execute function public.reject_anonymous_admin();

-- 가정 코드 등록. 실패 기록이 남아야 하므로 예외 대신 상태 문자열을 돌려준다.
-- 15분 기준 계정당 실패 5회, 1시간 기준 IP당 20회 제한. 남의 로그인을 막을 수 있는 전체 제한은 두지 않는다.
-- (8자리, 31종 문자라 추측으로 맞히는 것은 현실적으로 불가능하다)
create or replace function public.redeem_code(p_code text) returns text
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_headers json := nullif(current_setting('request.headers', true), '')::json;
  v_ip text := coalesce(v_headers ->> 'cf-connecting-ip', 'unknown');
  v_family uuid;
  v_code text := upper(regexp_replace(coalesce(p_code, ''), '[[:space:]-]', '', 'g'));
begin
  if v_uid is null then
    raise exception 'not authenticated';
  end if;
  -- 같은 계정의 동시 요청으로 제한을 우회하지 못하게 한 번에 하나씩 처리
  perform pg_advisory_xact_lock(hashtext(v_uid::text));
  delete from public.redeem_attempts where at < now() - interval '1 day';

  if (select count(*) from public.redeem_attempts where user_id = v_uid and at > now() - interval '15 minutes') >= 5
     or (select count(*) from public.redeem_attempts where ip = v_ip and ip <> 'unknown' and at > now() - interval '1 hour') >= 20
  then
    return 'rate_limited';
  end if;

  select id into v_family from public.families where code = v_code and not revoked;
  if v_family is null then
    insert into public.redeem_attempts (user_id, ip) values (v_uid, v_ip);
    return 'invalid';
  end if;

  insert into public.memberships (user_id, family_id) values (v_uid, v_family)
  on conflict (user_id) do update set family_id = excluded.family_id;
  return 'ok';
end $$;

-- 무료 프로젝트 일시정지 방지용 (GitHub Actions가 호출)
create or replace function public.ping() returns text
language sql stable set search_path = '' as $$ select 'ok'::text $$;

revoke all on function public.redeem_code(text) from public, anon;
revoke all on function public.reject_anonymous_admin() from public, anon, authenticated;
grant execute on function public.redeem_code(text) to authenticated;
grant execute on function public.is_admin(), public.is_member() to anon, authenticated;
grant execute on function public.ping() to anon, authenticated;

-- RLS -----------------------------------------------------------------------
alter table public.admins enable row level security;
alter table public.families enable row level security;
alter table public.memberships enable row level security;
alter table public.redeem_attempts enable row level security;

revoke all on public.admins, public.memberships, public.redeem_attempts from anon, authenticated;
revoke all on public.families from anon, authenticated;
grant select, insert, update, delete on public.families to authenticated;
drop policy if exists families_admin on public.families;
create policy families_admin on public.families for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

do $$
declare t text;
begin
  foreach t in array array['weeks', 'songs', 'photos', 'notices', 'intro_photos', 'chants', 'notice_photos'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('drop policy if exists %I on public.%I', t || '_read', t);
    execute format('create policy %I on public.%I for select to authenticated using (public.is_member() or public.is_admin())', t || '_read', t);
    execute format('drop policy if exists %I on public.%I', t || '_write', t);
    execute format('create policy %I on public.%I for all to authenticated using (public.is_admin()) with check (public.is_admin())', t || '_write', t);
  end loop;
end $$;

-- 비공개 저장소 --------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('media', 'media', false, 52428800,
        array['image/jpeg', 'image/png', 'image/webp', 'audio/*', 'video/mp4', 'video/quicktime', 'video/webm'])
on conflict (id) do update
  set public = false,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists media_read on storage.objects;
create policy media_read on storage.objects for select to authenticated
  using (bucket_id = 'media' and (public.is_member() or public.is_admin()));
drop policy if exists media_write on storage.objects;
create policy media_write on storage.objects for all to authenticated
  using (bucket_id = 'media' and public.is_admin())
  with check (bucket_id = 'media' and public.is_admin());

-- 공개 인트로 사진 ------------------------------------------------------------
-- 로그인 전 첫 화면에 보이는 사진만 따로 둔다. 주소를 아는 누구나 볼 수 있고, 올리기·삭제는 선생님만 한다.
-- 예전의 비공개 인트로 사진(intro_photos)은 옮기지 않는다.
create table if not exists public.intro_public (
  id uuid primary key default gen_random_uuid(),
  path text not null check (path ~ '^public/[0-9a-f-]+\.jpg$'),
  position int not null default 1,
  created_at timestamptz not null default now()
);
alter table public.intro_public enable row level security;
revoke all on public.intro_public from anon, authenticated;
grant select on public.intro_public to anon, authenticated;
grant insert, update, delete on public.intro_public to authenticated;
drop policy if exists intro_public_read on public.intro_public;
create policy intro_public_read on public.intro_public for select to anon, authenticated using (true);
drop policy if exists intro_public_write on public.intro_public;
create policy intro_public_write on public.intro_public for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- 공개 버킷은 파일 주소로만 열린다. 목록 조회는 선생님만 가능하다.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('intro-public', 'intro-public', true, 5242880, array['image/jpeg'])
on conflict (id) do update
  set public = true,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists intro_public_files on storage.objects;
create policy intro_public_files on storage.objects for all to authenticated
  using (bucket_id = 'intro-public' and public.is_admin())
  with check (bucket_id = 'intro-public' and public.is_admin());
