-- 2026-12-04 배지 자동 지급 + 보안 구멍 막기
-- Supabase → SQL Editor 에 전체 붙여넣고 Run (여러 번 실행해도 안전)

-- 1) [보안] 사용자가 자기 프로필을 고칠 때 관리자 권한·생년월일은 못 바꾸게
--    (지금까지는 앱 밖에서 요청을 보내면 스스로 관리자가 될 수 있었음)
create or replace function public.guard_profile_fields() returns trigger
language plpgsql as $$
begin
  if current_user in ('authenticated', 'anon') then
    new.is_admin   := old.is_admin;
    new.birth_date := old.birth_date;
  end if;
  return new;
end $$;

drop trigger if exists trg_guard_profile_fields on public.profiles;
create trigger trg_guard_profile_fields before update on public.profiles
  for each row execute function public.guard_profile_fields();

-- 2) 배지 자동 지급: 앱이 마이 화면을 열 때마다 호출해요
--    출석왕: 출석 7 / 30 / 100일
--    이야기꾼: 자유 이야기 글 5 / 20 / 50개
--    댓글천재: 댓글 10 / 50 / 200개
--    책벌레: 독후감 3 / 10 / 30개
create or replace function public.refresh_my_badges() returns void
language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_n int;
begin
  if v_uid is null then return; end if;

  -- 출석
  select count(*) into v_n from point_history where user_id = v_uid and action like 'attendance_%';
  perform public._give_badge(v_uid, 'attend', v_n, 7, 30, 100);

  -- 자유 이야기 글
  select count(*) into v_n from worries where author_id = v_uid;
  perform public._give_badge(v_uid, 'talk', v_n, 5, 20, 50);

  -- 댓글 (자유 이야기 + 다른 게시판)
  select (select count(*) from worry_comments where author_id = v_uid)
       + (select count(*) from post_comments  where author_id = v_uid) into v_n;
  perform public._give_badge(v_uid, 'comment', v_n, 10, 50, 200);

  -- 독후감
  select count(*) into v_n from book_reviews where author_id = v_uid;
  perform public._give_badge(v_uid, 'book', v_n, 3, 10, 30);
end $$;

-- 단계 계산 + 저장 (올라가기만 하고 내려가지 않음)
create or replace function public._give_badge(p_uid uuid, p_key text, p_n int, p_b int, p_s int, p_g int)
returns void language plpgsql security definer set search_path = public as $$
declare v_tier text;
begin
  v_tier := case when p_n >= p_g then 'gold' when p_n >= p_s then 'silver' when p_n >= p_b then 'bronze' else null end;
  if v_tier is null then return; end if;
  insert into user_badges (user_id, badge_key, tier) values (p_uid, p_key, v_tier)
  on conflict (user_id, badge_key) do update
    set tier = excluded.tier, earned_at = now()
    where (case user_badges.tier when 'gold' then 3 when 'silver' then 2 else 1 end)
        < (case excluded.tier    when 'gold' then 3 when 'silver' then 2 else 1 end);
end $$;

revoke all on function public._give_badge(uuid, text, int, int, int, int) from public, anon, authenticated;
grant execute on function public.refresh_my_badges() to authenticated;
