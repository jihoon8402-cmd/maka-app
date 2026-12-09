-- 2026-12-08 4컷 만화 예약 올리기 (밸런스 게임 SQL을 먼저 실행해야 해요: is_admin 사용)
-- Supabase → SQL Editor 에 전체 붙여넣고 Run (여러 번 실행해도 안전)

-- 1) 연재 목록
create table if not exists public.manga_series (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 40),
  weekday int not null default 1 check (weekday between 0 and 6),   -- 0=일 1=월 … 6=토 (연재 요일)
  created_at timestamptz not null default now()
);
alter table public.manga_series enable row level security;
drop policy if exists "ms read" on public.manga_series;
create policy "ms read" on public.manga_series for select to authenticated using (true);
drop policy if exists "ms admin write" on public.manga_series;
create policy "ms admin write" on public.manga_series for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- 2) 만화에 종류·연재·화수·공개 시간 추가
alter table public.mangas add column if not exists kind text not null default 'short';
alter table public.mangas add column if not exists series_id uuid references public.manga_series(id) on delete set null;
alter table public.mangas add column if not exists episode int;
alter table public.mangas add column if not exists publish_at timestamptz not null default now();
update public.mangas set publish_at = created_at where publish_at > created_at;
alter table public.mangas drop constraint if exists mangas_kind_check;
alter table public.mangas add constraint mangas_kind_check check (kind in ('series', 'short', 'horror'));
create index if not exists mangas_publish on public.mangas (publish_at desc);

-- 3) 공개 시간이 된 만화만 보여요 (관리자는 예약된 것도 보임). 쓰기는 관리자만
alter table public.mangas enable row level security;
do $$ declare p record; begin
  for p in select policyname from pg_policies where schemaname = 'public' and tablename = 'mangas' loop
    execute format('drop policy %I on public.mangas', p.policyname);
  end loop;
end $$;
create policy "mangas read published" on public.mangas for select to authenticated
  using (publish_at <= now() or public.is_admin());
create policy "mangas admin write" on public.mangas for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- 4) 다음 화 예고 (예약된 화는 내용은 숨기고 화수·날짜만 알려줘요)
create or replace function public.manga_next_episode(p_series uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('episode', episode, 'publish_at', publish_at)
  from mangas where series_id = p_series and publish_at > now()
  order by publish_at asc limit 1
$$;
grant execute on function public.manga_next_episode(uuid) to authenticated;

-- 5) 만화 그림 저장소 (누구나 보기, 관리자만 올리기·지우기)
insert into storage.buckets (id, name, public) values ('mangas', 'mangas', true) on conflict (id) do nothing;
drop policy if exists "만화 그림 공개 조회" on storage.objects;
create policy "만화 그림 공개 조회" on storage.objects for select to public using (bucket_id = 'mangas');
drop policy if exists "만화 그림 관리자 업로드" on storage.objects;
create policy "만화 그림 관리자 업로드" on storage.objects for insert to authenticated
  with check (bucket_id = 'mangas' and public.is_admin());
drop policy if exists "만화 그림 관리자 삭제" on storage.objects;
create policy "만화 그림 관리자 삭제" on storage.objects for delete to authenticated
  using (bucket_id = 'mangas' and public.is_admin());

-- 6) 만화 댓글: 공용 댓글 표(post_comments)에 'manga' 종류를 쓸 수 있게 종류 제한을 풀어요
do $$ declare c text; begin
  for c in select conname from pg_constraint
    where conrelid = 'public.post_comments'::regclass and contype = 'c' and pg_get_constraintdef(oid) ilike '%post_type%' loop
    execute format('alter table public.post_comments drop constraint %I', c);
  end loop;
end $$;
