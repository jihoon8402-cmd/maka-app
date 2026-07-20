-- ============================================================
-- MAKA 보안 수정 스크립트 (fix_security.sql)
--
-- security.sql 실행 후 발생한 에러를 수정합니다.
-- 모든 정책을 DROP IF EXISTS → CREATE로 작성하여
-- 몇 번을 실행해도 안전합니다 (멱등성 보장).
--
-- Supabase SQL Editor에 전체 붙여넣기 후 실행하세요.
-- ============================================================

-- ============================================================
-- 0. RLS 활성화 확인
-- ============================================================
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE worries ENABLE ROW LEVEL SECURITY;
ALTER TABLE worry_comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE book_reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE tmis ENABLE ROW LEVEL SECURITY;
ALTER TABLE tips ENABLE ROW LEVEL SECURITY;
ALTER TABLE youtube_videos ENABLE ROW LEVEL SECURITY;
ALTER TABLE fashion_posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE game_friends ENABLE ROW LEVEL SECURITY;
ALTER TABLE game_tips ENABLE ROW LEVEL SECURITY;
ALTER TABLE hotplaces ENABLE ROW LEVEL SECURITY;
ALTER TABLE point_history ENABLE ROW LEVEL SECURITY;

-- ============================================================
-- 1. profiles 정책 (가장 중요 — 이게 깨지면 앱 전체 장애)
-- ============================================================
-- 모든 가능한 이름으로 DROP
DROP POLICY IF EXISTS "인증 유저 프로필 조회" ON profiles;
DROP POLICY IF EXISTS "본인 프로필만 조회 가능" ON profiles;
DROP POLICY IF EXISTS "본인 프로필 생성" ON profiles;
DROP POLICY IF EXISTS "본인 프로필 수정" ON profiles;
DROP POLICY IF EXISTS "본인 프로필만 수정 가능" ON profiles;
DROP POLICY IF EXISTS "본인 프로필만 업데이트 가능" ON profiles;
DROP POLICY IF EXISTS "Enable read access for all users" ON profiles;
DROP POLICY IF EXISTS "Enable insert for authenticated users only" ON profiles;
DROP POLICY IF EXISTS "Enable update for users based on id" ON profiles;

-- SELECT: 인증 유저 전체 조회 (FK join, TOP3, 닉네임 표시에 필수)
CREATE POLICY "인증 유저 프로필 조회" ON profiles FOR SELECT
  TO authenticated USING (true);

-- INSERT: 본인 프로필만 생성
CREATE POLICY "본인 프로필 생성" ON profiles FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = id);

-- UPDATE: 본인 프로필만 수정
CREATE POLICY "본인 프로필 수정" ON profiles FOR UPDATE
  TO authenticated USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- ============================================================
-- 2. 익명 게시글 보호 뷰 (재생성)
-- ============================================================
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
-- 3. public_profiles 뷰 (재생성)
-- ============================================================
DROP VIEW IF EXISTS public_profiles;
CREATE VIEW public_profiles AS
  SELECT id, nickname, level, points, is_admin
  FROM profiles;

GRANT SELECT ON public_profiles TO authenticated;
GRANT SELECT ON public_profiles TO anon;

-- ============================================================
-- 4. point_history 정책
-- ============================================================
DROP POLICY IF EXISTS "본인 포인트 이력 조회" ON point_history;
DROP POLICY IF EXISTS "Enable read access for all users" ON point_history;
DROP POLICY IF EXISTS "본인 포인트 이력 생성" ON point_history;

CREATE POLICY "본인 포인트 이력 조회" ON point_history FOR SELECT
  TO authenticated USING (auth.uid() = user_id);

-- ============================================================
-- 5. worries 정책
-- ============================================================
DROP POLICY IF EXISTS "로그인 사용자 조회" ON worries;
DROP POLICY IF EXISTS "로그인 사용자 작성" ON worries;
DROP POLICY IF EXISTS "본인 글만 수정" ON worries;
DROP POLICY IF EXISTS "본인 글만 삭제" ON worries;
DROP POLICY IF EXISTS "Enable read access for all users" ON worries;
DROP POLICY IF EXISTS "Enable insert for authenticated users only" ON worries;

CREATE POLICY "로그인 사용자 조회" ON worries FOR SELECT
  TO authenticated USING (true);

CREATE POLICY "로그인 사용자 작성" ON worries FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = author_id);

CREATE POLICY "본인 글만 수정" ON worries FOR UPDATE
  TO authenticated USING (auth.uid() = author_id)
  WITH CHECK (auth.uid() = author_id);

CREATE POLICY "본인 글만 삭제" ON worries FOR DELETE
  TO authenticated USING (auth.uid() = author_id);

-- ============================================================
-- 6. worry_comments 정책
-- ============================================================
DROP POLICY IF EXISTS "로그인 사용자 조회" ON worry_comments;
DROP POLICY IF EXISTS "로그인 사용자 작성" ON worry_comments;
DROP POLICY IF EXISTS "본인 댓글만 삭제" ON worry_comments;
DROP POLICY IF EXISTS "Enable read access for all users" ON worry_comments;
DROP POLICY IF EXISTS "Enable insert for authenticated users only" ON worry_comments;

CREATE POLICY "로그인 사용자 조회" ON worry_comments FOR SELECT
  TO authenticated USING (true);

CREATE POLICY "로그인 사용자 작성" ON worry_comments FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = author_id);

CREATE POLICY "본인 댓글만 삭제" ON worry_comments FOR DELETE
  TO authenticated USING (auth.uid() = author_id);

-- ============================================================
-- 7. book_reviews 정책
-- ============================================================
DROP POLICY IF EXISTS "로그인 사용자 조회" ON book_reviews;
DROP POLICY IF EXISTS "로그인 사용자 작성" ON book_reviews;
DROP POLICY IF EXISTS "본인 글만 수정" ON book_reviews;
DROP POLICY IF EXISTS "본인 글만 삭제" ON book_reviews;
DROP POLICY IF EXISTS "로그인 사용자 업데이트" ON book_reviews;
DROP POLICY IF EXISTS "Enable read access for all users" ON book_reviews;
DROP POLICY IF EXISTS "Enable insert for authenticated users only" ON book_reviews;

CREATE POLICY "로그인 사용자 조회" ON book_reviews FOR SELECT
  TO authenticated USING (true);

CREATE POLICY "로그인 사용자 작성" ON book_reviews FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = author_id);

CREATE POLICY "본인 글만 수정" ON book_reviews FOR UPDATE
  TO authenticated USING (auth.uid() = author_id)
  WITH CHECK (auth.uid() = author_id);

CREATE POLICY "본인 글만 삭제" ON book_reviews FOR DELETE
  TO authenticated USING (auth.uid() = author_id);

-- ============================================================
-- 8. tmis 정책
-- ============================================================
DROP POLICY IF EXISTS "로그인 사용자 조회" ON tmis;
DROP POLICY IF EXISTS "로그인 사용자 작성" ON tmis;
DROP POLICY IF EXISTS "본인 글만 수정" ON tmis;
DROP POLICY IF EXISTS "본인 글만 삭제" ON tmis;
DROP POLICY IF EXISTS "로그인 사용자 업데이트" ON tmis;
DROP POLICY IF EXISTS "Enable read access for all users" ON tmis;
DROP POLICY IF EXISTS "Enable insert for authenticated users only" ON tmis;

CREATE POLICY "로그인 사용자 조회" ON tmis FOR SELECT
  TO authenticated USING (true);

CREATE POLICY "로그인 사용자 작성" ON tmis FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = author_id);

CREATE POLICY "본인 글만 수정" ON tmis FOR UPDATE
  TO authenticated USING (auth.uid() = author_id)
  WITH CHECK (auth.uid() = author_id);

CREATE POLICY "본인 글만 삭제" ON tmis FOR DELETE
  TO authenticated USING (auth.uid() = author_id);

-- ============================================================
-- 9. tips 정책 (관리자 전용 콘텐츠)
-- ============================================================
DROP POLICY IF EXISTS "로그인 사용자 조회" ON tips;
DROP POLICY IF EXISTS "어드민만 작성" ON tips;
DROP POLICY IF EXISTS "어드민만 수정" ON tips;
DROP POLICY IF EXISTS "누구나 업데이트(좋아요)" ON tips;
DROP POLICY IF EXISTS "Enable read access for all users" ON tips;

CREATE POLICY "로그인 사용자 조회" ON tips FOR SELECT
  TO authenticated USING (true);

CREATE POLICY "어드민만 작성" ON tips FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND is_admin = true)
  );

CREATE POLICY "어드민만 수정" ON tips FOR UPDATE
  TO authenticated
  USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND is_admin = true));

-- ============================================================
-- 10. youtube_videos 정책 (관리자 전용 콘텐츠)
-- ============================================================
DROP POLICY IF EXISTS "로그인 사용자 조회" ON youtube_videos;
DROP POLICY IF EXISTS "어드민만 수정" ON youtube_videos;
DROP POLICY IF EXISTS "누구나 업데이트(좋아요)" ON youtube_videos;
DROP POLICY IF EXISTS "Enable read access for all users" ON youtube_videos;

CREATE POLICY "로그인 사용자 조회" ON youtube_videos FOR SELECT
  TO authenticated USING (true);

CREATE POLICY "어드민만 수정" ON youtube_videos FOR UPDATE
  TO authenticated
  USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND is_admin = true));

-- ============================================================
-- 11. fashion_posts 정책
-- ============================================================
DROP POLICY IF EXISTS "로그인 사용자 조회" ON fashion_posts;
DROP POLICY IF EXISTS "로그인 사용자 작성" ON fashion_posts;
DROP POLICY IF EXISTS "본인 글만 수정" ON fashion_posts;
DROP POLICY IF EXISTS "본인 글만 삭제" ON fashion_posts;
DROP POLICY IF EXISTS "Enable read access for all users" ON fashion_posts;
DROP POLICY IF EXISTS "Enable insert for authenticated users only" ON fashion_posts;

CREATE POLICY "로그인 사용자 조회" ON fashion_posts FOR SELECT
  TO authenticated USING (true);

CREATE POLICY "로그인 사용자 작성" ON fashion_posts FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = author_id);

CREATE POLICY "본인 글만 수정" ON fashion_posts FOR UPDATE
  TO authenticated USING (auth.uid() = author_id)
  WITH CHECK (auth.uid() = author_id);

CREATE POLICY "본인 글만 삭제" ON fashion_posts FOR DELETE
  TO authenticated USING (auth.uid() = author_id);

-- ============================================================
-- 12. game_friends 정책
-- ============================================================
DROP POLICY IF EXISTS "로그인 사용자 조회" ON game_friends;
DROP POLICY IF EXISTS "로그인 사용자 작성" ON game_friends;
DROP POLICY IF EXISTS "본인 글만 수정" ON game_friends;
DROP POLICY IF EXISTS "본인 글만 삭제" ON game_friends;
DROP POLICY IF EXISTS "Enable read access for all users" ON game_friends;
DROP POLICY IF EXISTS "Enable insert for authenticated users only" ON game_friends;

CREATE POLICY "로그인 사용자 조회" ON game_friends FOR SELECT
  TO authenticated USING (true);

CREATE POLICY "로그인 사용자 작성" ON game_friends FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = author_id);

CREATE POLICY "본인 글만 수정" ON game_friends FOR UPDATE
  TO authenticated USING (auth.uid() = author_id)
  WITH CHECK (auth.uid() = author_id);

CREATE POLICY "본인 글만 삭제" ON game_friends FOR DELETE
  TO authenticated USING (auth.uid() = author_id);

-- ============================================================
-- 13. game_tips 정책
-- ============================================================
DROP POLICY IF EXISTS "로그인 사용자 조회" ON game_tips;
DROP POLICY IF EXISTS "로그인 사용자 작성" ON game_tips;
DROP POLICY IF EXISTS "본인 글만 수정" ON game_tips;
DROP POLICY IF EXISTS "본인 글만 삭제" ON game_tips;
DROP POLICY IF EXISTS "Enable read access for all users" ON game_tips;
DROP POLICY IF EXISTS "Enable insert for authenticated users only" ON game_tips;

CREATE POLICY "로그인 사용자 조회" ON game_tips FOR SELECT
  TO authenticated USING (true);

CREATE POLICY "로그인 사용자 작성" ON game_tips FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = author_id);

CREATE POLICY "본인 글만 수정" ON game_tips FOR UPDATE
  TO authenticated USING (auth.uid() = author_id)
  WITH CHECK (auth.uid() = author_id);

CREATE POLICY "본인 글만 삭제" ON game_tips FOR DELETE
  TO authenticated USING (auth.uid() = author_id);

-- ============================================================
-- 14. hotplaces 정책 (관리자 전용)
-- ============================================================
DROP POLICY IF EXISTS "로그인 사용자 조회" ON hotplaces;
DROP POLICY IF EXISTS "어드민만 수정" ON hotplaces;
DROP POLICY IF EXISTS "Enable read access for all users" ON hotplaces;

CREATE POLICY "로그인 사용자 조회" ON hotplaces FOR SELECT
  TO authenticated USING (true);

CREATE POLICY "어드민만 수정" ON hotplaces FOR UPDATE
  TO authenticated
  USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND is_admin = true));

-- ============================================================
-- 15. post_comments 정책
-- ============================================================
DROP POLICY IF EXISTS "로그인 사용자 조회" ON post_comments;
DROP POLICY IF EXISTS "로그인 사용자 작성" ON post_comments;
DROP POLICY IF EXISTS "본인 댓글만 삭제" ON post_comments;
DROP POLICY IF EXISTS "Enable read access for all users" ON post_comments;
DROP POLICY IF EXISTS "Enable insert for authenticated users only" ON post_comments;

CREATE POLICY "로그인 사용자 조회" ON post_comments FOR SELECT
  TO authenticated USING (true);

CREATE POLICY "로그인 사용자 작성" ON post_comments FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = author_id);

CREATE POLICY "본인 댓글만 삭제" ON post_comments FOR DELETE
  TO authenticated USING (auth.uid() = author_id);

-- ============================================================
-- 16. reports 정책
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
DROP POLICY IF EXISTS "신고 조회" ON reports;
DROP POLICY IF EXISTS "관리자 신고 처리" ON reports;

CREATE POLICY "본인 신고 작성" ON reports FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = reporter_id);

CREATE POLICY "신고 조회" ON reports FOR SELECT
  TO authenticated USING (
    auth.uid() = reporter_id OR
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND is_admin = true)
  );

CREATE POLICY "관리자 신고 처리" ON reports FOR UPDATE
  TO authenticated
  USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND is_admin = true));

-- ============================================================
-- 17. RPC 함수들 (CREATE OR REPLACE → 항상 안전)
-- ============================================================

-- add_points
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

  IF NOT (
    (p_action = 'welcome' AND p_amount = 50) OR
    (p_action LIKE 'attendance_%' AND p_amount = 10)
  ) THEN
    RAISE EXCEPTION '허용되지 않은 요청: %/%', p_action, p_amount;
  END IF;

  INSERT INTO point_history (user_id, action, points)
    VALUES (v_uid, p_action, p_amount)
    ON CONFLICT (user_id, action) DO NOTHING;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'reason', 'already_claimed');
  END IF;

  PERFORM set_config('app.rpc_caller', 'add_points', true);
  UPDATE profiles
    SET points = points + p_amount
    WHERE id = v_uid
    RETURNING points INTO v_new_points;

  v_new_level := GREATEST(1, v_new_points / 100 + 1);
  UPDATE profiles SET level = v_new_level WHERE id = v_uid;

  RETURN jsonb_build_object(
    'success', true,
    'new_points', v_new_points,
    'new_level', v_new_level
  );
END;
$$;

-- increment_counter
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
    'youtube_videos', 'fashion_posts', 'tmis', 'hotplaces', 'mangas'
  ) THEN
    RAISE EXCEPTION '허용되지 않은 테이블: %', p_table;
  END IF;

  IF p_column NOT IN ('likes', 'views', 'react_lol', 'react_wow', 'react_same') THEN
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

-- guard_points_update 트리거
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

-- handle_new_user 트리거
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

-- point_history unique constraint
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
-- 18. PostgREST 스키마 캐시 리로드 (중요!)
-- ============================================================
-- 새 뷰(safe_worries, public_profiles 등)와 RPC를 즉시 인식시킴
NOTIFY pgrst, 'reload schema';
