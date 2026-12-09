-- 2026-12-09 독후감 "이달의 책" (밸런스 게임 SQL 먼저: kst_today, is_admin, _award_points 사용)
create table if not exists public.book_months (
  month text primary key check (month ~ '^\d{4}-\d{2}$'),   -- '2026-12'
  title text not null check (char_length(title) between 1 and 60),
  author text,
  intro text check (char_length(intro) <= 120),
  updated_at timestamptz not null default now()
);
alter table public.book_months enable row level security;
drop policy if exists "bm read" on public.book_months;
create policy "bm read" on public.book_months for select to authenticated using (true);
drop policy if exists "bm admin write" on public.book_months;
create policy "bm admin write" on public.book_months for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- 책 제목 비교용: 띄어쓰기·대소문자·기호 무시
create or replace function public.book_key(t text) returns text language sql immutable as $$
  select lower(regexp_replace(coalesce(t, ''), '[^0-9A-Za-z가-힣]', '', 'g'))
$$;

-- 이달의 책으로 독후감을 쓰면 +5P 더 (한 책에 한 번)
create or replace function public.book_month_bonus() returns trigger
language plpgsql security definer set search_path = public as $$
declare m record;
begin
  select * into m from book_months where month = to_char(kst_today(), 'YYYY-MM');
  if found and book_key(new.book_title) = book_key(m.title) then
    perform _award_points(new.author_id, 'book_month_' || m.month, 5);
  end if;
  return new;
end $$;
drop trigger if exists book_month_bonus on public.book_reviews;
create trigger book_month_bonus after insert on public.book_reviews for each row execute function public.book_month_bonus();

-- 예시: 12월 이달의 책 (이미 있으면 건너뜀)
insert into public.book_months (month, title, author, intro) values
('2026-12', '어린 왕자', '앙투안 드 생텍쥐페리', '어른이 되면 잊어버리는 것들에 대한 이야기. 짧아서 하루면 읽어요.')
on conflict (month) do nothing;
