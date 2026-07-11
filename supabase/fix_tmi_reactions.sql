-- ============================================================
-- TMI 리액션 중복 방지 테이블
--
-- 한 유저가 한 TMI에 한 번만 리액션 가능하도록 제한합니다.
-- Supabase SQL Editor에서 실행하세요.
-- ============================================================

-- 1. tmi_reactions 테이블 생성
CREATE TABLE IF NOT EXISTS tmi_reactions (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  tmi_id uuid NOT NULL REFERENCES tmis(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  reaction_type text NOT NULL CHECK (reaction_type IN ('react_lol', 'react_wow', 'react_same')),
  created_at timestamptz DEFAULT now()
);

-- 2. UNIQUE 제약: 한 유저 + 한 TMI → 1회만
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'tmi_reactions_user_tmi_unique'
  ) THEN
    ALTER TABLE tmi_reactions
      ADD CONSTRAINT tmi_reactions_user_tmi_unique UNIQUE (user_id, tmi_id);
  END IF;
END $$;

-- 3. RLS 활성화
ALTER TABLE tmi_reactions ENABLE ROW LEVEL SECURITY;

-- 4. 정책: 인증 유저만 자기 리액션 INSERT
DROP POLICY IF EXISTS "인증 유저 리액션 추가" ON tmi_reactions;
CREATE POLICY "인증 유저 리액션 추가" ON tmi_reactions
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- 5. 정책: 자기 리액션 조회
DROP POLICY IF EXISTS "본인 리액션 조회" ON tmi_reactions;
CREATE POLICY "본인 리액션 조회" ON tmi_reactions
  FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

-- 6. 정책: 자기 리액션 삭제 (향후 취소 기능용)
DROP POLICY IF EXISTS "본인 리액션 삭제" ON tmi_reactions;
CREATE POLICY "본인 리액션 삭제" ON tmi_reactions
  FOR DELETE TO authenticated
  USING (auth.uid() = user_id);

-- 7. 인덱스 (조회 성능)
CREATE INDEX IF NOT EXISTS idx_tmi_reactions_user_tmi
  ON tmi_reactions(user_id, tmi_id);
