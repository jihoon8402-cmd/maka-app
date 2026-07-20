-- ============================================================
-- 관리자/본인 게시글 삭제 RPC + DELETE 정책
--
-- Supabase SQL Editor에서 실행하세요.
-- 여러 번 실행해도 안전합니다. (DROP → CREATE)
-- ============================================================

-- ── 0. 기존 함수 제거 ──
DROP FUNCTION IF EXISTS public.admin_delete_post(text, uuid);

-- ── 1. RPC 함수 생성 ──
CREATE OR REPLACE FUNCTION public.admin_delete_post(
  p_table text,
  p_id    uuid
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid        uuid := auth.uid();
  v_is_admin   boolean;
  v_is_owner   boolean;
  v_post_type  text;
  v_target_type text;
BEGIN
  -- ── 허용 테이블 화이트리스트 ──
  IF p_table NOT IN (
    'worries', 'book_reviews', 'game_tips', 'tips',
    'game_friends', 'fashion_posts', 'tmis', 'hotplaces',
    'youtube_videos', 'worry_comments', 'post_comments'
  ) THEN
    RAISE EXCEPTION '허용되지 않은 테이블: %', p_table;
  END IF;

  -- ── 관리자 여부 ──
  SELECT is_admin INTO v_is_admin
    FROM profiles WHERE id = v_uid;
  v_is_admin := COALESCE(v_is_admin, false);

  -- ── 본인 글 여부 ──
  EXECUTE format(
    'SELECT EXISTS(SELECT 1 FROM %I WHERE id = $1 AND author_id = $2)',
    p_table
  ) INTO v_is_owner USING p_id, v_uid;

  -- ── 권한 검사: 본인 OR 관리자 ──
  IF NOT v_is_owner AND NOT v_is_admin THEN
    RAISE EXCEPTION '삭제 권한이 없습니다.';
  END IF;

  -- ── post_comments용 post_type 매핑 ──
  v_post_type := CASE p_table
    WHEN 'book_reviews'  THEN 'book_review'
    WHEN 'game_friends'  THEN 'game_friend'
    WHEN 'game_tips'     THEN 'game_tip'
    WHEN 'fashion_posts' THEN 'fashion_post'
    ELSE NULL
  END;

  -- ── reports용 target_type 매핑 ──
  v_target_type := CASE p_table
    WHEN 'worries'        THEN 'worry'
    WHEN 'book_reviews'   THEN 'book_review'
    WHEN 'game_tips'      THEN 'game_tip'
    WHEN 'tips'           THEN 'tip'
    WHEN 'game_friends'   THEN 'game_friend'
    WHEN 'fashion_posts'  THEN 'fashion_post'
    WHEN 'tmis'           THEN 'tmi'
    WHEN 'hotplaces'      THEN 'hotplace'
    WHEN 'youtube_videos' THEN 'youtube_video'
    ELSE NULL
  END;

  -- ① 고민 댓글 삭제
  IF p_table = 'worries' THEN
    DELETE FROM worry_comments WHERE worry_id = p_id;
  END IF;

  -- ② 공통 댓글 삭제 (post_comments 폴리모픽)
  IF v_post_type IS NOT NULL THEN
    DELETE FROM post_comments WHERE post_type = v_post_type AND post_id = p_id;
  END IF;

  -- ③ TMI 리액션 삭제
  IF p_table = 'tmis' THEN
    DELETE FROM tmi_reactions WHERE tmi_id = p_id;
  END IF;

  -- ④ 신고 기록 삭제
  IF v_target_type IS NOT NULL THEN
    DELETE FROM reports WHERE target_type = v_target_type AND target_id = p_id;
  END IF;

  -- ⑤ 본 게시글 삭제
  EXECUTE format('DELETE FROM %I WHERE id = $1', p_table) USING p_id;

  RETURN jsonb_build_object('success', true);
END;
$$;

-- ── 2. API 호출 권한 부여 ──
GRANT EXECUTE ON FUNCTION public.admin_delete_post(text, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_delete_post(text, uuid) TO service_role;

-- ── 3. DELETE 정책 (본인 또는 관리자) ──

-- 사용자 콘텐츠 테이블
DO $$
DECLARE
  t text;
BEGIN
  FOR t IN SELECT unnest(ARRAY[
    'worries','book_reviews','tmis','fashion_posts',
    'game_friends','game_tips'
  ]) LOOP
    EXECUTE format('DROP POLICY IF EXISTS "본인 글만 삭제" ON %I', t);
    EXECUTE format('DROP POLICY IF EXISTS "본인 또는 관리자 삭제" ON %I', t);
    EXECUTE format(
      'CREATE POLICY "본인 또는 관리자 삭제" ON %I FOR DELETE TO authenticated USING (
        auth.uid() = author_id OR
        EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND is_admin = true)
      )', t);
  END LOOP;
END $$;

-- 댓글 테이블
DO $$
DECLARE
  t text;
  old_name text;
BEGIN
  FOR t, old_name IN SELECT * FROM (VALUES
    ('worry_comments', '본인 댓글만 삭제'),
    ('post_comments',  '본인 댓글만 삭제')
  ) AS v(tbl, oldn) LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON %I', old_name, t);
    EXECUTE format('DROP POLICY IF EXISTS "본인 또는 관리자 삭제" ON %I', t);
    EXECUTE format(
      'CREATE POLICY "본인 또는 관리자 삭제" ON %I FOR DELETE TO authenticated USING (
        auth.uid() = author_id OR
        EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND is_admin = true)
      )', t);
  END LOOP;
END $$;

-- 관리자 전용 콘텐츠
DO $$
DECLARE
  t text;
BEGIN
  FOR t IN SELECT unnest(ARRAY['tips','youtube_videos','hotplaces']) LOOP
    EXECUTE format('DROP POLICY IF EXISTS "관리자만 삭제" ON %I', t);
    EXECUTE format(
      'CREATE POLICY "관리자만 삭제" ON %I FOR DELETE TO authenticated USING (
        EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND is_admin = true)
      )', t);
  END LOOP;
END $$;

-- ── 4. PostgREST 스키마 캐시 갱신 ──
NOTIFY pgrst, 'reload schema';
