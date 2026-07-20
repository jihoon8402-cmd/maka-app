-- ============================================================
-- tips 테이블 INSERT 정책 추가
--
-- 문제: fix_security.sql에서 "어드민만 작성" 정책을 DROP 후
--       재생성하지 않아 관리자도 INSERT 불가 상태였음.
--
-- Supabase SQL Editor에서 실행하세요.
-- ============================================================

-- 혹시 남아있을 수 있는 기존 정책 정리
DROP POLICY IF EXISTS "어드민만 작성" ON tips;
DROP POLICY IF EXISTS "관리자만 작성" ON tips;

-- tips는 관리자 전용 콘텐츠 → admin만 INSERT 허용
CREATE POLICY "어드민만 작성" ON tips FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND is_admin = true)
  );

-- 확인: 기존 SELECT/UPDATE 정책은 이미 존재
-- SELECT: "로그인 사용자 조회" (모든 인증 유저)
-- UPDATE: "어드민만 수정" (관리자만)

NOTIFY pgrst, 'reload schema';
