-- 2026-12-08 오늘의 한 줄 + 퀴즈 (밸런스 게임 SQL을 먼저 실행해야 해요: kst_today, is_admin, _award_points 사용)
-- Supabase → SQL Editor 에 전체 붙여넣고 Run (여러 번 실행해도 안전)

-- 1) 오늘의 한 줄 (영어 1문장 + 사자성어 1개)
create table if not exists public.daily_lines (
  id uuid primary key default gen_random_uuid(),
  publish_date date not null unique,
  en_sentence text not null check (char_length(en_sentence) between 2 and 120),
  en_meaning text not null check (char_length(en_meaning) between 1 and 120),
  en_words jsonb not null default '[]',      -- [{"w":"practice","m":"연습"}]
  en_example text,                            -- 이럴 때 써요 (줄바꿈 \n)
  idiom_hanja text not null,                  -- 有備無患
  idiom_reading text not null,                -- 유비무환
  idiom_chars jsonb not null default '[]',    -- [{"c":"有","r":"있을 유"}]
  idiom_meaning text not null,
  idiom_example text,
  status text not null default 'draft' check (status in ('draft', 'approved')),
  created_at timestamptz not null default now()
);
alter table public.daily_lines enable row level security;
drop policy if exists "dl read" on public.daily_lines;
create policy "dl read" on public.daily_lines for select to authenticated
  using ((status = 'approved' and publish_date <= public.kst_today()) or public.is_admin());
drop policy if exists "dl admin write" on public.daily_lines;
create policy "dl admin write" on public.daily_lines for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- 2) 퀴즈 문제 (하루 5문제). 정답이 새지 않게 사용자는 함수로만 봐요
create table if not exists public.quiz_questions (
  id uuid primary key default gen_random_uuid(),
  publish_date date not null,
  seq int not null check (seq between 1 and 5),
  category text not null check (category in ('line_en', 'line_idiom', 'common', 'history', 'nonsense')),
  question text not null check (char_length(question) between 2 and 200),
  options jsonb not null,                     -- ["보기1","보기2","보기3","보기4"]
  answer int not null check (answer between 0 and 3),
  explanation text,
  status text not null default 'draft' check (status in ('draft', 'approved')),
  created_at timestamptz not null default now(),
  unique (publish_date, seq)
);
alter table public.quiz_questions enable row level security;
drop policy if exists "qq admin all" on public.quiz_questions;
create policy "qq admin all" on public.quiz_questions for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create table if not exists public.quiz_answers (
  user_id uuid not null references public.profiles(id) on delete cascade,
  question_id uuid not null references public.quiz_questions(id) on delete cascade,
  quiz_date date not null,
  choice int not null,
  correct boolean not null,
  created_at timestamptz not null default now(),
  primary key (user_id, question_id)
);
create index if not exists quiz_answers_date on public.quiz_answers (quiz_date, user_id);
alter table public.quiz_answers enable row level security;

-- 3) 함수들
-- 연속 기록: 퀴즈를 푼 날이 오늘(또는 어제)부터 며칠 이어졌는지
create or replace function public.quiz_streak(p_uid uuid) returns int
language plpgsql stable security definer set search_path = public as $$
declare v date := kst_today(); n int := 0;
begin
  if not exists (select 1 from quiz_answers where user_id = p_uid and quiz_date = v) then v := v - 1; end if;
  while exists (select 1 from quiz_answers where user_id = p_uid and quiz_date = v) loop
    n := n + 1; v := v - 1;
  end loop;
  return n;
end $$;

-- 오늘 퀴즈: 푼 문제만 정답·해설을 같이 줘요
create or replace function public.quiz_today() returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'date', kst_today(),
    'streak', quiz_streak(auth.uid()),
    'questions', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', q.id, 'seq', q.seq, 'category', q.category, 'question', q.question, 'options', q.options,
        'my_choice', a.choice, 'correct', a.correct,
        'answer', case when a.choice is not null then q.answer end,
        'explanation', case when a.choice is not null then q.explanation end
      ) order by q.seq)
      from quiz_questions q
      left join quiz_answers a on a.question_id = q.id and a.user_id = auth.uid()
      where q.publish_date = kst_today() and q.status = 'approved'
    ), '[]'::jsonb)
  )
$$;

-- 답 고르기: 한 문제에 한 번만. 한 줄 문제 2P, 나머지 1P, 오늘 5문제 다 맞히면 +3P
create or replace function public.answer_quiz(p_question uuid, p_choice int) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid(); q record; v_ok boolean; v_pts int := 0; v_bonus int := 0; v_total int; v_right int;
begin
  if v_uid is null then raise exception '로그인이 필요해요'; end if;
  select * into q from quiz_questions where id = p_question and status = 'approved';
  if not found or q.publish_date <> kst_today() then raise exception '오늘 문제가 아니에요'; end if;
  if p_choice not between 0 and 3 then raise exception '보기를 골라줘'; end if;
  v_ok := (p_choice = q.answer);
  insert into quiz_answers (user_id, question_id, quiz_date, choice, correct)
    values (v_uid, q.id, q.publish_date, p_choice, v_ok)
  on conflict do nothing;
  if not found then
    select correct into v_ok from quiz_answers where user_id = v_uid and question_id = q.id;
    return jsonb_build_object('correct', v_ok, 'answer', q.answer, 'explanation', q.explanation, 'points', 0, 'bonus', 0, 'already', true);
  end if;
  if v_ok then
    v_pts := case when q.category in ('line_en', 'line_idiom') then 2 else 1 end;
    perform _award_points(v_uid, 'quiz_' || q.id, v_pts);
    select count(*) into v_total from quiz_questions where publish_date = q.publish_date and status = 'approved';
    select count(*) into v_right from quiz_answers where user_id = v_uid and quiz_date = q.publish_date and correct;
    if v_total > 0 and v_right = v_total then
      v_bonus := 3;
      perform _award_points(v_uid, 'quiz_perfect_' || q.publish_date, 3);
    end if;
  end if;
  return jsonb_build_object('correct', v_ok, 'answer', q.answer, 'explanation', q.explanation, 'points', v_pts, 'bonus', v_bonus);
end $$;

-- 이번 주(월요일부터) 랭킹 TOP 10 + 내 순위
create or replace function public.quiz_weekly_rank() returns jsonb
language sql stable security definer set search_path = public as $$
  with s as (
    select a.user_id, count(*) filter (where a.correct) as score, max(a.created_at) as last_at
    from quiz_answers a
    where a.quiz_date >= date_trunc('week', kst_today())::date
    group by a.user_id
  ), r as (
    select s.*, rank() over (order by score desc, last_at asc) as rk from s
  )
  select jsonb_build_object(
    'top', coalesce((select jsonb_agg(jsonb_build_object('rank', r.rk, 'nickname', coalesce(p.nickname, '알수없음'), 'score', r.score, 'me', r.user_id = auth.uid()) order by r.rk)
      from (select * from r order by rk limit 10) r left join profiles p on p.id = r.user_id), '[]'::jsonb),
    'me', (select jsonb_build_object('rank', rk, 'score', score) from r where user_id = auth.uid())
  )
$$;

grant execute on function public.quiz_today(), public.answer_quiz(uuid, int), public.quiz_weekly_rank() to authenticated;
revoke all on function public.quiz_streak(uuid) from public, anon, authenticated;
