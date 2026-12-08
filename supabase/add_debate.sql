-- 2026-12-08 토론 (밸런스 게임 SQL을 먼저 실행해야 해요: kst_today, is_admin, _award_points 사용)
-- Supabase → SQL Editor 에 전체 붙여넣고 Run (여러 번 실행해도 안전)

-- 1) 토론 주제 (수·목 / 토·일, 이틀)
create table if not exists public.debate_topics (
  id uuid primary key default gen_random_uuid(),
  start_date date not null unique,
  end_date date not null,
  topic text not null check (char_length(topic) between 4 and 80),
  description text check (char_length(description) <= 200),
  status text not null default 'draft' check (status in ('draft', 'approved')),
  created_at timestamptz not null default now(),
  check (end_date >= start_date)
);
alter table public.debate_topics enable row level security;
drop policy if exists "dt read" on public.debate_topics;
create policy "dt read" on public.debate_topics for select to authenticated
  using ((status = 'approved' and start_date <= public.kst_today()) or public.is_admin());
drop policy if exists "dt admin write" on public.debate_topics;
create policy "dt admin write" on public.debate_topics for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- 2) 토론 글 (한 주제에 1인 1글, 마감 전 수정 가능 — 함수로만)
create table if not exists public.debate_posts (
  id uuid primary key default gen_random_uuid(),
  topic_id uuid not null references public.debate_topics(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  stance text not null check (stance in ('pro', 'con', 'mid')),
  title text not null check (char_length(title) between 2 and 60),
  content text not null check (char_length(content) between 100 and 1000),
  likes int not null default 0,
  views int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (topic_id, user_id)
);
create index if not exists debate_posts_t on public.debate_posts (topic_id, likes desc, created_at desc);
alter table public.debate_posts enable row level security;
drop policy if exists "dp select own or admin" on public.debate_posts;
create policy "dp select own or admin" on public.debate_posts for select to authenticated
  using (user_id = auth.uid() or public.is_admin());
drop policy if exists "dp delete own or admin" on public.debate_posts;
create policy "dp delete own or admin" on public.debate_posts for delete to authenticated
  using (user_id = auth.uid() or public.is_admin());

create table if not exists public.debate_post_likes (
  post_id uuid not null references public.debate_posts(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  primary key (post_id, user_id)
);
alter table public.debate_post_likes enable row level security;

create table if not exists public.debate_comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.debate_posts(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  content text not null check (char_length(content) between 1 and 300),
  created_at timestamptz not null default now()
);
create index if not exists debate_comments_p on public.debate_comments (post_id, created_at);
alter table public.debate_comments enable row level security;
drop policy if exists "dc delete own or admin" on public.debate_comments;
create policy "dc delete own or admin" on public.debate_comments for delete to authenticated
  using (user_id = auth.uid() or public.is_admin());

-- 3) 함수들
-- 입장별 글 수 + 내 글 id
create or replace function public.debate_summary(p_topic uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'pro', (select count(*) from debate_posts where topic_id = p_topic and stance = 'pro'),
    'con', (select count(*) from debate_posts where topic_id = p_topic and stance = 'con'),
    'mid', (select count(*) from debate_posts where topic_id = p_topic and stance = 'mid'),
    'mine', (select id from debate_posts where topic_id = p_topic and user_id = auth.uid())
  )
$$;

-- 글 쓰기/고치기: 기간 안에서만. 처음 쓸 때 +5P
create or replace function public.save_debate_post(p_topic uuid, p_stance text, p_title text, p_content text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid(); t record; v_id uuid;
begin
  if v_uid is null then raise exception '로그인이 필요해요'; end if;
  select * into t from debate_topics where id = p_topic and status = 'approved';
  if not found then raise exception '없는 토론이에요'; end if;
  if kst_today() < t.start_date or kst_today() > t.end_date then raise exception '토론이 마감됐어요'; end if;
  insert into debate_posts (topic_id, user_id, stance, title, content)
    values (p_topic, v_uid, p_stance, btrim(p_title), btrim(p_content))
  on conflict (topic_id, user_id) do update
    set stance = excluded.stance, title = excluded.title, content = excluded.content, updated_at = now()
  returning id into v_id;
  perform _award_points(v_uid, 'debate_post_' || p_topic, 5);
  return jsonb_build_object('success', true, 'id', v_id);
end $$;

-- 글 목록: p_stance null = 전체, p_order 'likes' | 'new'
create or replace function public.debate_posts_list(p_topic uuid, p_stance text default null, p_order text default 'likes', p_limit int default 20, p_offset int default 0)
returns table (id uuid, stance text, title text, preview text, likes int, comments int, created_at timestamptz, nickname text, mine boolean)
language sql stable security definer set search_path = public as $$
  select d.id, d.stance, d.title, left(d.content, 120), d.likes,
    (select count(*)::int from debate_comments c where c.post_id = d.id), d.created_at,
    coalesce(p.nickname, '알수없음'), d.user_id = auth.uid()
  from debate_posts d left join profiles p on p.id = d.user_id
  where d.topic_id = p_topic and (p_stance is null or d.stance = p_stance)
  order by case when p_order = 'likes' then d.likes end desc nulls last, d.created_at desc
  limit p_limit offset p_offset
$$;

-- 글 하나 (조회수 +1)
create or replace function public.debate_post_get(p_post uuid)
returns table (id uuid, topic_id uuid, topic text, end_date date, stance text, title text, content text, likes int, views int,
  created_at timestamptz, nickname text, liked boolean, mine boolean)
language plpgsql security definer set search_path = public as $$
#variable_conflict use_column
begin
  update debate_posts dp set views = dp.views + 1 where dp.id = p_post and dp.user_id <> auth.uid();
  return query
  select d.id, d.topic_id, t.topic, t.end_date, d.stance, d.title, d.content, d.likes, d.views, d.created_at,
    coalesce(p.nickname, '알수없음'),
    exists (select 1 from debate_post_likes l where l.post_id = d.id and l.user_id = auth.uid()),
    d.user_id = auth.uid()
  from debate_posts d join debate_topics t on t.id = d.topic_id left join profiles p on p.id = d.user_id
  where d.id = p_post;
end $$;

-- 공감: 1인 1번, 내 글엔 못 누름
create or replace function public.like_debate_post(p_post uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid(); v_owner uuid;
begin
  if v_uid is null then raise exception '로그인이 필요해요'; end if;
  select user_id into v_owner from debate_posts where id = p_post;
  if v_owner is null then raise exception '없는 글이에요'; end if;
  if v_owner = v_uid then return jsonb_build_object('success', false, 'reason', 'own'); end if;
  insert into debate_post_likes (post_id, user_id) values (p_post, v_uid) on conflict do nothing;
  if not found then return jsonb_build_object('success', false, 'reason', 'already'); end if;
  update debate_posts set likes = likes + 1 where id = p_post;
  return jsonb_build_object('success', true);
end $$;

-- 댓글 (마감 후에도 가능)
create or replace function public.add_debate_comment(p_post uuid, p_content text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception '로그인이 필요해요'; end if;
  insert into debate_comments (post_id, user_id, content) values (p_post, v_uid, btrim(p_content));
  return jsonb_build_object('success', true);
end $$;

-- 댓글 목록: 댓글 쓴 사람이 이 토론에 쓴 글의 입장도 같이
create or replace function public.debate_comments_list(p_post uuid)
returns table (id uuid, content text, created_at timestamptz, nickname text, stance text, mine boolean)
language sql stable security definer set search_path = public as $$
  select c.id, c.content, c.created_at, coalesce(p.nickname, '알수없음'),
    (select d2.stance from debate_posts d2 where d2.topic_id = d.topic_id and d2.user_id = c.user_id),
    c.user_id = auth.uid()
  from debate_comments c join debate_posts d on d.id = c.post_id left join profiles p on p.id = c.user_id
  where c.post_id = p_post
  order by c.created_at asc
$$;

-- 지난 토론
create or replace function public.debate_past(p_limit int default 20)
returns table (id uuid, start_date date, end_date date, topic text, posts int)
language sql stable security definer set search_path = public as $$
  select t.id, t.start_date, t.end_date, t.topic, (select count(*)::int from debate_posts d where d.topic_id = t.id)
  from debate_topics t
  where t.status = 'approved' and t.end_date < kst_today()
  order by t.start_date desc limit p_limit
$$;

grant execute on function public.debate_summary(uuid), public.save_debate_post(uuid, text, text, text),
  public.debate_posts_list(uuid, text, text, int, int), public.debate_post_get(uuid), public.like_debate_post(uuid),
  public.add_debate_comment(uuid, text), public.debate_comments_list(uuid), public.debate_past(int) to authenticated;

-- 4) 신고 종류에 토론 글·댓글 추가
alter table public.reports drop constraint if exists reports_target_type_check;
alter table public.reports add constraint reports_target_type_check check (target_type in (
  'worry', 'worry_comment', 'tmi', 'book_review', 'game_friend', 'game_tip', 'fashion_post', 'tip',
  'post_comment', 'hotplace', 'manga', 'balance_comment', 'debate_post', 'debate_comment'));
