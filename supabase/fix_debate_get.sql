-- 2026-12-08 토론 글 열면 "지워진 글이에요" 나오던 문제 수정
-- (함수 안 이름 views 가 결과 칸 이름과 겹쳐서 오류가 났어요)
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
grant execute on function public.debate_post_get(uuid) to authenticated;
