-- ============================================================
-- Supabase Storage 버킷 & 정책 설정
--
-- fashion-posts 버킷이 없으면 생성하고,
-- 인증 유저의 업로드/조회를 허용합니다.
--
-- Supabase SQL Editor에서 실행하세요.
-- ============================================================

-- 1. 버킷 생성 (이미 있으면 무시)
INSERT INTO storage.buckets (id, name, public)
VALUES ('fashion-posts', 'fashion-posts', true)
ON CONFLICT (id) DO NOTHING;

-- 2. 기존 정책 정리 (있을 수도 없을 수도)
DROP POLICY IF EXISTS "인증 유저 업로드" ON storage.objects;
DROP POLICY IF EXISTS "인증 유저 패션 업로드" ON storage.objects;
DROP POLICY IF EXISTS "패션 이미지 공개 조회" ON storage.objects;
DROP POLICY IF EXISTS "본인 이미지 삭제" ON storage.objects;

-- 3. 업로드 정책: 인증 유저만 fashion-posts 버킷에 업로드 가능
CREATE POLICY "인증 유저 패션 업로드" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'fashion-posts');

-- 4. 조회 정책: 누구나 fashion-posts 이미지 읽기 가능 (public 버킷)
CREATE POLICY "패션 이미지 공개 조회" ON storage.objects
  FOR SELECT TO public
  USING (bucket_id = 'fashion-posts');

-- 5. 삭제 정책: 본인이 업로드한 파일만 삭제 가능
CREATE POLICY "본인 이미지 삭제" ON storage.objects
  FOR DELETE TO authenticated
  USING (
    bucket_id = 'fashion-posts' AND
    (storage.foldername(name))[1] = auth.uid()::text
  );
