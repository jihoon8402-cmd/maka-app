-- 2026-12-03 마카 리뉴얼: 프로필 캐릭터 + 배지
-- Supabase 대시보드 → SQL Editor 에 붙여넣고 Run 하세요. (한 번만)

-- 1) 프로필에 캐릭터·대표 배지 칸 추가
alter table public.profiles add column if not exists avatar text not null default 'cat';
alter table public.profiles add column if not exists rep_badge text;

-- 캐릭터는 정해진 6마리만
alter table public.profiles drop constraint if exists profiles_avatar_check;
alter table public.profiles add constraint profiles_avatar_check
  check (avatar in ('cat','dog','bear','rabbit','penguin','fox'));

-- 2) 받은 배지 표
create table if not exists public.user_badges (
  user_id   uuid not null references public.profiles(id) on delete cascade,
  badge_key text not null,
  tier      text not null check (tier in ('bronze','silver','gold')),
  earned_at timestamptz not null default now(),
  primary key (user_id, badge_key)
);
alter table public.user_badges enable row level security;

-- 누구나 배지를 볼 수 있음(확장 프로필에 표시). 지급은 서버(관리자/함수)만.
drop policy if exists "badges readable" on public.user_badges;
create policy "badges readable" on public.user_badges for select using (true);

-- 3) 대표 배지는 "내가 받은 배지"만 고를 수 있게 (가짜 배지 방지)
create or replace function public.check_rep_badge() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.rep_badge is not null and not exists (
    select 1 from public.user_badges where user_id = new.id and badge_key = new.rep_badge
  ) then
    raise exception '받지 않은 배지는 대표로 고를 수 없어요';
  end if;
  return new;
end $$;

drop trigger if exists trg_check_rep_badge on public.profiles;
create trigger trg_check_rep_badge before update of rep_badge on public.profiles
  for each row execute function public.check_rep_badge();
