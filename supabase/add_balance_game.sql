-- 2026-12-07 밸런스 게임
-- Supabase → SQL Editor 에 전체 붙여넣고 Run (여러 번 실행해도 안전)

-- 0) 공용 도우미: 오늘 날짜(한국 시간), 관리자인지
create or replace function public.kst_today() returns date
language sql stable as $$ select (now() at time zone 'Asia/Seoul')::date $$;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select is_admin from profiles where id = auth.uid()), false)
$$;

-- 서버 안에서만 쓰는 포인트 지급 (사용자가 직접 부를 수 없음). 같은 action은 한 번만.
create or replace function public._award_points(p_uid uuid, p_action text, p_amount int)
returns void language plpgsql security definer set search_path = public as $$
declare v_points int;
begin
  insert into point_history (user_id, action, points) values (p_uid, p_action, p_amount)
    on conflict (user_id, action) do nothing;
  if not found then return; end if;
  perform set_config('app.rpc_caller', 'add_points', true);
  update profiles set points = points + p_amount where id = p_uid returning points into v_points;
  update profiles set level = greatest(1, v_points / 100 + 1) where id = p_uid;
end $$;
revoke all on function public._award_points(uuid, text, int) from public, anon, authenticated;

-- 1) 질문
create table if not exists public.balance_questions (
  id uuid primary key default gen_random_uuid(),
  publish_date date not null unique,
  question text not null check (char_length(question) between 2 and 80),
  option_a text not null check (char_length(option_a) between 1 and 40),
  option_b text not null check (char_length(option_b) between 1 and 40),
  status text not null default 'draft' check (status in ('draft', 'approved')),
  created_at timestamptz not null default now()
);
alter table public.balance_questions enable row level security;
drop policy if exists "bq read" on public.balance_questions;
create policy "bq read" on public.balance_questions for select to authenticated
  using ((status = 'approved' and publish_date <= public.kst_today()) or public.is_admin());
drop policy if exists "bq admin write" on public.balance_questions;
create policy "bq admin write" on public.balance_questions for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- 2) 투표 (1인 1표, 바꾸기 불가 — 함수로만 넣을 수 있음)
create table if not exists public.balance_votes (
  question_id uuid not null references public.balance_questions(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  choice text not null check (choice in ('A', 'B')),
  created_at timestamptz not null default now(),
  primary key (question_id, user_id)
);
alter table public.balance_votes enable row level security;
drop policy if exists "bv own read" on public.balance_votes;
create policy "bv own read" on public.balance_votes for select to authenticated using (user_id = auth.uid());

-- 3) 이유 댓글 + 공감
create table if not exists public.balance_comments (
  id uuid primary key default gen_random_uuid(),
  question_id uuid not null references public.balance_questions(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  side text not null check (side in ('A', 'B')),
  content text not null check (char_length(content) between 2 and 200),
  likes int not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists balance_comments_q on public.balance_comments (question_id, likes desc, created_at desc);
alter table public.balance_comments enable row level security;
drop policy if exists "bc delete own or admin" on public.balance_comments;
create policy "bc delete own or admin" on public.balance_comments for delete to authenticated
  using (user_id = auth.uid() or public.is_admin());

create table if not exists public.balance_comment_likes (
  comment_id uuid not null references public.balance_comments(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  primary key (comment_id, user_id)
);
alter table public.balance_comment_likes enable row level security;

-- 4) 함수들 (앱은 이것만 불러요)
-- 투표: 오늘 질문만, 한 번만, +2P
create or replace function public.vote_balance(p_question uuid, p_choice text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid(); q record;
begin
  if v_uid is null then raise exception '로그인이 필요해요'; end if;
  if p_choice not in ('A', 'B') then raise exception '잘못된 선택'; end if;
  select * into q from balance_questions where id = p_question and status = 'approved';
  if not found then raise exception '없는 질문이에요'; end if;
  if q.publish_date <> kst_today() then raise exception '투표가 마감됐어요'; end if;
  insert into balance_votes (question_id, user_id, choice) values (p_question, v_uid, p_choice)
    on conflict do nothing;
  if not found then return jsonb_build_object('success', false, 'reason', 'already_voted'); end if;
  perform _award_points(v_uid, 'balance_vote_' || p_question, 2);
  return jsonb_build_object('success', true);
end $$;

-- 결과: A/B 수 + 내 선택 (누가 뭘 골랐는지는 안 보여줌)
create or replace function public.balance_summary(p_question uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'a', (select count(*) from balance_votes where question_id = p_question and choice = 'A'),
    'b', (select count(*) from balance_votes where question_id = p_question and choice = 'B'),
    'mine', (select choice from balance_votes where question_id = p_question and user_id = auth.uid())
  )
$$;

-- 지난 질문들의 결과 비율 (목록용)
create or replace function public.balance_past(p_limit int default 20) returns table (
  id uuid, publish_date date, question text, option_a text, option_b text, a int, b int)
language sql stable security definer set search_path = public as $$
  select q.id, q.publish_date, q.question, q.option_a, q.option_b,
    (select count(*)::int from balance_votes v where v.question_id = q.id and v.choice = 'A'),
    (select count(*)::int from balance_votes v where v.question_id = q.id and v.choice = 'B')
  from balance_questions q
  where q.status = 'approved' and q.publish_date < kst_today()
  order by q.publish_date desc limit p_limit
$$;

-- 이유 쓰기: 투표한 사람만, 마감 후에도 가능. 10자 이상이면 질문당 1번 +3P
create or replace function public.add_balance_comment(p_question uuid, p_content text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid(); v_side text; v_text text := btrim(p_content); v_id uuid;
begin
  if v_uid is null then raise exception '로그인이 필요해요'; end if;
  select choice into v_side from balance_votes where question_id = p_question and user_id = v_uid;
  if v_side is null then raise exception '먼저 골라야 이유를 쓸 수 있어요'; end if;
  insert into balance_comments (question_id, user_id, side, content) values (p_question, v_uid, v_side, v_text)
    returning id into v_id;
  if char_length(v_text) >= 10 then perform _award_points(v_uid, 'balance_cmt_' || p_question, 3); end if;
  return jsonb_build_object('success', true, 'id', v_id);
end $$;

-- 이유 목록: 닉네임·내가 공감했는지 포함. p_order = 'likes' | 'new'
create or replace function public.balance_comments_list(p_question uuid, p_order text default 'likes', p_limit int default 20, p_offset int default 0)
returns table (id uuid, side text, content text, likes int, created_at timestamptz, nickname text, liked boolean, mine boolean)
language sql stable security definer set search_path = public as $$
  select c.id, c.side, c.content, c.likes, c.created_at,
    coalesce(p.nickname, '알수없음'),
    exists (select 1 from balance_comment_likes l where l.comment_id = c.id and l.user_id = auth.uid()),
    c.user_id = auth.uid()
  from balance_comments c left join profiles p on p.id = c.user_id
  where c.question_id = p_question
  order by case when p_order = 'likes' then c.likes end desc nulls last, c.created_at desc
  limit p_limit offset p_offset
$$;

-- 공감: 1인 1번, 내 글엔 못 누름
create or replace function public.like_balance_comment(p_comment uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid(); v_owner uuid;
begin
  if v_uid is null then raise exception '로그인이 필요해요'; end if;
  select user_id into v_owner from balance_comments where id = p_comment;
  if v_owner is null then raise exception '없는 글이에요'; end if;
  if v_owner = v_uid then return jsonb_build_object('success', false, 'reason', 'own'); end if;
  insert into balance_comment_likes (comment_id, user_id) values (p_comment, v_uid) on conflict do nothing;
  if not found then return jsonb_build_object('success', false, 'reason', 'already'); end if;
  update balance_comments set likes = likes + 1 where id = p_comment;
  return jsonb_build_object('success', true);
end $$;

grant execute on function public.vote_balance(uuid, text), public.balance_summary(uuid), public.balance_past(int),
  public.add_balance_comment(uuid, text), public.balance_comments_list(uuid, text, int, int),
  public.like_balance_comment(uuid) to authenticated;

-- 5) 신고에 '밸런스 이유'와 '만화' 추가 (만화 신고는 지금까지 서버에서 막혀 있었음)
alter table public.reports drop constraint if exists reports_target_type_check;
alter table public.reports add constraint reports_target_type_check check (target_type in (
  'worry', 'worry_comment', 'tmi', 'book_review', 'game_friend', 'game_tip', 'fashion_post', 'tip',
  'post_comment', 'hotplace', 'manga', 'balance_comment'));
