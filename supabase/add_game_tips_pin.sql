-- game_tips 테이블에 고정/공식 컬럼 추가
ALTER TABLE game_tips ADD COLUMN IF NOT EXISTS is_pinned boolean DEFAULT false;
ALTER TABLE game_tips ADD COLUMN IF NOT EXISTS is_official boolean DEFAULT false;

-- 기존 관리자 글을 공식으로 마킹 (선택)
-- UPDATE game_tips SET is_official = true
-- WHERE author_id IN (SELECT id FROM profiles WHERE is_admin = true);
