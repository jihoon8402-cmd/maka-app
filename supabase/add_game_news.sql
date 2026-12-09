-- 2026-12-09 게임 소식 개편: 종류(알림/업데이트/이벤트·보상/꿀팁·공략) + 한눈에 요약 3줄
-- Supabase → SQL Editor 에 전체 붙여넣고 Run (여러 번 실행해도 안전)
alter table public.game_tips add column if not exists category text not null default 'tip';
alter table public.game_tips drop constraint if exists game_tips_category_check;
alter table public.game_tips add constraint game_tips_category_check check (category in ('notice', 'update', 'event', 'tip'));
alter table public.game_tips add column if not exists summary jsonb not null default '[]';   -- ["언제까지: …", "어떻게: …", "받는 것: …"]
create index if not exists game_tips_list on public.game_tips (is_pinned desc, created_at desc);

-- 종류별 최근 3일 새 글 수 (큰 버튼의 '새 글 N' 표시)
create or replace function public.game_news_new_counts(p_game text default null) returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_object_agg(category, n), '{}'::jsonb) from (
    select category, count(*) n from game_tips
    where created_at > now() - interval '3 days' and (p_game is null or game_name = p_game)
    group by category
  ) t
$$;
grant execute on function public.game_news_new_counts(text) to authenticated;
