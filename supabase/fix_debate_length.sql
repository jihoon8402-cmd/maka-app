-- 2026-12-08 토론 글자 수 기준 변경
-- 글은 10자부터 · +5P와 베스트 3는 50자 이상 · ㅋㅋ ㅜㅜ 같은 자음/모음과 띄어쓰기는 글자 수에서 빼요

-- 1) 실제 글자 수 세기 (자음·모음 낱자와 띄어쓰기 제외)
create or replace function public.debate_eff_len(t text) returns int
language sql immutable as $$
  select char_length(regexp_replace(coalesce(t, ''), '[ㄱ-ㅎㅏ-ㅣ[:space:]]', '', 'g'))
$$;

-- 2) 본문 길이 제한 100자 → 10자
alter table public.debate_posts drop constraint if exists debate_posts_content_check;
alter table public.debate_posts add constraint debate_posts_content_check check (char_length(content) between 10 and 1000);

-- 3) 50자 이상 글 표시 (베스트 후보)
alter table public.debate_posts add column if not exists is_long boolean not null default false;
update public.debate_posts set is_long = debate_eff_len(content) >= 50;

-- 4) 글 쓰기/고치기: 10자 미만 막기, 50자 이상일 때만 +5P (고쳐서 50자를 넘겨도 지급, 두 번은 안 줌)
create or replace function public.save_debate_post(p_topic uuid, p_stance text, p_title text, p_content text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid(); t record; v_id uuid; v_len int := debate_eff_len(p_content);
begin
  if v_uid is null then raise exception '로그인이 필요해요'; end if;
  select * into t from debate_topics where id = p_topic and status = 'approved';
  if not found then raise exception '없는 토론이에요'; end if;
  if kst_today() < t.start_date or kst_today() > t.end_date then raise exception '토론이 마감됐어요'; end if;
  if v_len < 10 then raise exception 'too_short'; end if;
  insert into debate_posts (topic_id, user_id, stance, title, content, is_long)
    values (p_topic, v_uid, p_stance, btrim(p_title), btrim(p_content), v_len >= 50)
  on conflict (topic_id, user_id) do update
    set stance = excluded.stance, title = excluded.title, content = excluded.content, is_long = excluded.is_long, updated_at = now()
  returning id into v_id;
  if v_len >= 50 then perform _award_points(v_uid, 'debate_post_' || p_topic, 5); end if;
  return jsonb_build_object('success', true, 'id', v_id, 'long', v_len >= 50);
end $$;

-- 5) 글 목록에 is_long 추가 (결과 모양이 바뀌어서 지우고 다시 만들어요)
drop function if exists public.debate_posts_list(uuid, text, text, int, int);
create function public.debate_posts_list(p_topic uuid, p_stance text default null, p_order text default 'likes', p_limit int default 20, p_offset int default 0)
returns table (id uuid, stance text, title text, preview text, likes int, comments int, created_at timestamptz, nickname text, mine boolean, is_long boolean)
language sql stable security definer set search_path = public as $$
  select d.id, d.stance, d.title, left(d.content, 120), d.likes,
    (select count(*)::int from debate_comments c where c.post_id = d.id), d.created_at,
    coalesce(p.nickname, '알수없음'), d.user_id = auth.uid(), d.is_long
  from debate_posts d left join profiles p on p.id = d.user_id
  where d.topic_id = p_topic and (p_stance is null or d.stance = p_stance)
  order by case when p_order = 'likes' then d.likes end desc nulls last, d.created_at desc
  limit p_limit offset p_offset
$$;
grant execute on function public.debate_posts_list(uuid, text, text, int, int) to authenticated;
