-- ============================================================
-- MAKA 보안 강화 SQL 스크립트
-- Supabase SQL Editor에 전체 붙여넣기 후 실행
--
-- !! 이 스크립트를 먼저 실행한 후 앱을 업데이트하세요.
--    클라이언트가 add_points, increment_counter RPC를 호출하므로
--    함수가 없으면 에러가 발생합니다.
-- ============================================================

-- ============================================================
-- 0. 익명 게시글 보호 뷰
-- ============================================================
-- 익명 글의 author_id/닉네임을 서버 레벨에서 숨김
-- (클라이언트 UI 마스킹만으로는 네트워크에서 노출됨)

DROP VIEW IF EXISTS safe_worries;
CREATE VIEW safe_worries AS
  SELECT
    w.id, w.title, w.content, w.category, w.is_anonymous,
    w.likes, w.created_at,
    CASE WHEN w.is_anonymous THEN NULL::uuid ELSE w.author_id END AS author_id,
    CASE WHEN w.is_anonymous THEN '익명'
         ELSE coalesce(p.nickname, '알수없음') END AS author_nickname,
    (SELECT count(*)::int FROM worry_comments wc WHERE wc.worry_id = w.id) AS comment_count
  FROM worries w
  LEFT JOIN profiles p ON p.id = w.author_id;

GRANT SELECT ON safe_worries TO authenticated;

DROP VIEW IF EXISTS safe_worry_comments;
CREATE VIEW safe_worry_comments AS
  SELECT
    c.id, c.worry_id, c.content, c.is_anonymous, c.created_at,
    CASE WHEN c.is_anonymous THEN NULL::uuid ELSE c.author_id END AS author_id,
    CASE WHEN c.is_anonymous THEN '익명'
         ELSE coalesce(p.nickname, '알수없음') END AS author_nickname
  FROM worry_comments c
  LEFT JOIN profiles p ON p.id = c.author_id;

GRANT SELECT ON safe_worry_comments TO authenticated;

-- ============================================================
-- 1. public_profiles 뷰 (민감정보 제외)
-- ============================================================
-- 닉네임/레벨/포인트만 공개, 생년월일 등 차단
-- FK join이 필요 없는 곳(TOP3 등)에서 사용

DROP VIEW IF EXISTS public_profiles;
CREATE VIEW public_profiles AS
  SELECT id, nickname, level, points, is_admin
  FROM profiles;

GRANT SELECT ON public_profiles TO authenticated;
GRANT SELECT ON public_profiles TO anon;

-- ============================================================
-- 2. profiles RLS 재정비
-- ============================================================
DROP POLICY IF EXISTS "본인 프로필만 조회 가능" ON profiles;
DROP POLICY IF EXISTS "본인 프로필만 수정 가능" ON profiles;
DROP POLICY IF EXISTS "본인 프로필만 업데이트 가능" ON profiles;

-- SELECT: 인증 유저 전체 조회 허용 (FK join, TOP3 등에 필수)
-- 민감정보가 불필요한 곳은 public_profiles 뷰 사용 권장
CREATE POLICY "인증 유저 프로필 조회" ON profiles FOR SELECT
  TO authenticated USING (true);

CREATE POLICY "본인 프로필 생성" ON profiles FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = id);

CREATE POLICY "본인 프로필 수정" ON profiles FOR UPDATE
  TO authenticated USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- ============================================================
-- 3. point_history unique constraint (중복 지급 방지)
-- ============================================================
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'point_history_user_action_unique'
  ) THEN
    ALTER TABLE point_history
      ADD CONSTRAINT point_history_user_action_unique UNIQUE (user_id, action);
  END IF;
END $$;

-- ============================================================
-- 4. add_points RPC (포인트 서버 측 처리)
-- ============================================================
CREATE OR REPLACE FUNCTION add_points(
  p_action text,
  p_amount int
) RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_new_points int;
  v_new_level int;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION '로그인이 필요합니다.';
  END IF;

  -- 허용된 action+amount 조합만 처리
  IF NOT (
    (p_action = 'welcome' AND p_amount = 50) OR
    (p_action LIKE 'attendance_%' AND p_amount = 10)
  ) THEN
    RAISE EXCEPTION '허용되지 않은 요청: %/%', p_action, p_amount;
  END IF;

  -- 중복 방지 (unique constraint 활용)
  INSERT INTO point_history (user_id, action, points)
    VALUES (v_uid, p_action, p_amount)
    ON CONFLICT (user_id, action) DO NOTHING;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'reason', 'already_claimed');
  END IF;

  -- atomic 포인트 증가 (트리거 우회 플래그)
  PERFORM set_config('app.rpc_caller', 'add_points', true);
  UPDATE profiles
    SET points = points + p_amount
    WHERE id = v_uid
    RETURNING points INTO v_new_points;

  -- 레벨 자동 계산 (100포인트당 1레벨, 최소 1)
  v_new_level := GREATEST(1, v_new_points / 100 + 1);
  UPDATE profiles SET level = v_new_level WHERE id = v_uid;

  RETURN jsonb_build_object(
    'success', true,
    'new_points', v_new_points,
    'new_level', v_new_level
  );
END;
$$;

-- ============================================================
-- 5. points/level 직접 수정 방지 트리거
-- ============================================================
CREATE OR REPLACE FUNCTION guard_points_update()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF OLD.points IS DISTINCT FROM NEW.points
     AND coalesce(current_setting('app.rpc_caller', true), '') != 'add_points' THEN
    NEW.points := OLD.points;
  END IF;
  IF OLD.level IS DISTINCT FROM NEW.level
     AND coalesce(current_setting('app.rpc_caller', true), '') != 'add_points' THEN
    NEW.level := OLD.level;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_points ON profiles;
CREATE TRIGGER trg_guard_points
  BEFORE UPDATE ON profiles
  FOR EACH ROW
  EXECUTE FUNCTION guard_points_update();

-- ============================================================
-- 6. increment_counter RPC (좋아요/리액션 서버 측 처리)
-- ============================================================
-- SECURITY DEFINER로 RLS 우회 → UPDATE 정책을 강화해도 좋아요 작동
CREATE OR REPLACE FUNCTION increment_counter(
  p_table text,
  p_id uuid,
  p_column text DEFAULT 'likes'
) RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_new_value int;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION '로그인이 필요합니다.';
  END IF;

  IF p_table NOT IN (
    'worries', 'book_reviews', 'game_tips', 'tips',
    'youtube_videos', 'fashion_posts', 'tmis', 'hotplaces'
  ) THEN
    RAISE EXCEPTION '허용되지 않은 테이블: %', p_table;
  END IF;

  IF p_column NOT IN ('likes', 'react_lol', 'react_wow', 'react_same') THEN
    RAISE EXCEPTION '허용되지 않은 컬럼: %', p_column;
  END IF;

  EXECUTE format(
    'UPDATE %I SET %I = %I + 1 WHERE id = $1 RETURNING %I',
    p_table, p_column, p_column, p_column
  ) INTO v_new_value USING p_id;

  IF v_new_value IS NULL THEN
    RETURN jsonb_build_object('success', false, 'reason', 'not_found');
  END IF;

  RETURN jsonb_build_object('success', true, 'value', v_new_value);
END;
$$;

-- ============================================================
-- 7. UPDATE 정책 강화
-- ============================================================
-- 좋아요/리액션은 increment_counter RPC가 처리하므로
-- 직접 UPDATE는 본인 글 수정 또는 관리자만 허용

-- book_reviews
DROP POLICY IF EXISTS "로그인 사용자 업데이트" ON book_reviews;
CREATE POLICY "본인 글만 수정" ON book_reviews FOR UPDATE
  TO authenticated USING (auth.uid() = author_id)
  WITH CHECK (auth.uid() = author_id);

-- tmis
DROP POLICY IF EXISTS "로그인 사용자 업데이트" ON tmis;
CREATE POLICY "본인 글만 수정" ON tmis FOR UPDATE
  TO authenticated USING (auth.uid() = author_id)
  WITH CHECK (auth.uid() = author_id);

-- tips (관리자 전용)
DROP POLICY IF EXISTS "누구나 업데이트(좋아요)" ON tips;
CREATE POLICY "어드민만 수정" ON tips FOR UPDATE
  TO authenticated
  USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND is_admin = true));

-- youtube_videos (관리자 전용)
DROP POLICY IF EXISTS "누구나 업데이트(좋아요)" ON youtube_videos;
CREATE POLICY "어드민만 수정" ON youtube_videos FOR UPDATE
  TO authenticated
  USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND is_admin = true));

-- worries
DROP POLICY IF EXISTS "본인 글만 수정" ON worries;
CREATE POLICY "본인 글만 수정" ON worries FOR UPDATE
  TO authenticated USING (auth.uid() = author_id)
  WITH CHECK (auth.uid() = author_id);

-- game_friends
DROP POLICY IF EXISTS "본인 글만 수정" ON game_friends;
CREATE POLICY "본인 글만 수정" ON game_friends FOR UPDATE
  TO authenticated USING (auth.uid() = author_id)
  WITH CHECK (auth.uid() = author_id);

-- fashion_posts
DROP POLICY IF EXISTS "본인 글만 수정" ON fashion_posts;
CREATE POLICY "본인 글만 수정" ON fashion_posts FOR UPDATE
  TO authenticated USING (auth.uid() = author_id)
  WITH CHECK (auth.uid() = author_id);

-- game_tips (관리자 또는 본인)
DROP POLICY IF EXISTS "본인 글만 수정" ON game_tips;
CREATE POLICY "본인 글만 수정" ON game_tips FOR UPDATE
  TO authenticated USING (auth.uid() = author_id)
  WITH CHECK (auth.uid() = author_id);

-- hotplaces (관리자 전용 — 유저 작성 아님)
DROP POLICY IF EXISTS "어드민만 수정" ON hotplaces;
CREATE POLICY "어드민만 수정" ON hotplaces FOR UPDATE
  TO authenticated
  USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND is_admin = true));

-- ============================================================
-- 8. 누락된 DELETE 정책 추가
-- ============================================================
DROP POLICY IF EXISTS "본인 글만 삭제" ON worries;
CREATE POLICY "본인 글만 삭제" ON worries FOR DELETE
  TO authenticated USING (auth.uid() = author_id);

DROP POLICY IF EXISTS "본인 글만 삭제" ON book_reviews;
CREATE POLICY "본인 글만 삭제" ON book_reviews FOR DELETE
  TO authenticated USING (auth.uid() = author_id);

DROP POLICY IF EXISTS "본인 글만 삭제" ON tmis;
CREATE POLICY "본인 글만 삭제" ON tmis FOR DELETE
  TO authenticated USING (auth.uid() = author_id);

DROP POLICY IF EXISTS "본인 글만 삭제" ON fashion_posts;
CREATE POLICY "본인 글만 삭제" ON fashion_posts FOR DELETE
  TO authenticated USING (auth.uid() = author_id);

DROP POLICY IF EXISTS "본인 글만 삭제" ON game_friends;
CREATE POLICY "본인 글만 삭제" ON game_friends FOR DELETE
  TO authenticated USING (auth.uid() = author_id);

DROP POLICY IF EXISTS "본인 글만 삭제" ON game_tips;
CREATE POLICY "본인 글만 삭제" ON game_tips FOR DELETE
  TO authenticated USING (auth.uid() = author_id);

DROP POLICY IF EXISTS "본인 댓글만 삭제" ON post_comments;
CREATE POLICY "본인 댓글만 삭제" ON post_comments FOR DELETE
  TO authenticated USING (auth.uid() = author_id);

DROP POLICY IF EXISTS "본인 댓글만 삭제" ON worry_comments;
CREATE POLICY "본인 댓글만 삭제" ON worry_comments FOR DELETE
  TO authenticated USING (auth.uid() = author_id);

-- ============================================================
-- 9. reports 테이블 (신고 기능)
-- ============================================================
CREATE TABLE IF NOT EXISTS reports (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  reporter_id uuid REFERENCES auth.users(id) NOT NULL,
  target_type text NOT NULL CHECK (
    target_type IN (
      'worry', 'worry_comment', 'tmi', 'book_review',
      'game_friend', 'game_tip', 'fashion_post', 'tip',
      'post_comment', 'hotplace'
    )
  ),
  target_id uuid NOT NULL,
  reason text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'reviewed', 'dismissed', 'actioned')),
  created_at timestamptz DEFAULT now()
);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'reports_unique_per_user'
  ) THEN
    ALTER TABLE reports
      ADD CONSTRAINT reports_unique_per_user
      UNIQUE (reporter_id, target_type, target_id);
  END IF;
END $$;

ALTER TABLE reports ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "본인 신고 작성" ON reports;
CREATE POLICY "본인 신고 작성" ON reports FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = reporter_id);

DROP POLICY IF EXISTS "신고 조회" ON reports;
CREATE POLICY "신고 조회" ON reports FOR SELECT
  TO authenticated USING (
    auth.uid() = reporter_id OR
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND is_admin = true)
  );

DROP POLICY IF EXISTS "관리자 신고 처리" ON reports;
CREATE POLICY "관리자 신고 처리" ON reports FOR UPDATE
  TO authenticated
  USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND is_admin = true));

-- ============================================================
-- 10. handle_new_user 트리거 (만 14세 서버 검증 추가)
-- ============================================================
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_birth text;
  v_birth_date date;
  v_age int;
BEGIN
  v_birth := NEW.raw_user_meta_data ->> 'birth_date';

  IF v_birth IS NOT NULL AND v_birth != '' THEN
    BEGIN
      v_birth_date := v_birth::date;
    EXCEPTION WHEN OTHERS THEN
      RAISE EXCEPTION '올바른 생년월일 형식이 아닙니다: %', v_birth;
    END;

    v_age := date_part('year', age(now(), v_birth_date))::int;
    IF v_age < 14 THEN
      RAISE EXCEPTION '만 14세 미만은 가입할 수 없습니다. (정보통신망법 제31조)';
    END IF;
  END IF;

  INSERT INTO profiles (id, nickname, birth_date, level, points)
    VALUES (
      NEW.id,
      coalesce(NEW.raw_user_meta_data ->> 'nickname', '마카유저'),
      v_birth_date,
      1,
      0
    );

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION handle_new_user();
