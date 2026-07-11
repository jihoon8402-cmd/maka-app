-- ============================================================
-- FK → profiles 관계 추가 (PostgREST FK join 활성화)
--
-- PostgREST는 profiles(nickname) 조인을 쓰려면
-- author_id → profiles.id FK가 필요합니다.
-- auth.users(id) FK만 있으면 join이 안 됩니다.
--
-- 이 스크립트는 멱등 — 이미 존재하면 무시합니다.
-- Supabase SQL Editor에서 실행하세요.
-- ============================================================

-- game_friends
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'game_friends_author_id_profiles_fkey') THEN
    ALTER TABLE game_friends
      ADD CONSTRAINT game_friends_author_id_profiles_fkey
      FOREIGN KEY (author_id) REFERENCES profiles(id);
  END IF;
END $$;

-- worries
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'worries_author_id_profiles_fkey') THEN
    ALTER TABLE worries
      ADD CONSTRAINT worries_author_id_profiles_fkey
      FOREIGN KEY (author_id) REFERENCES profiles(id);
  END IF;
END $$;

-- book_reviews
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'book_reviews_author_id_profiles_fkey') THEN
    ALTER TABLE book_reviews
      ADD CONSTRAINT book_reviews_author_id_profiles_fkey
      FOREIGN KEY (author_id) REFERENCES profiles(id);
  END IF;
END $$;

-- tmis
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'tmis_author_id_profiles_fkey') THEN
    ALTER TABLE tmis
      ADD CONSTRAINT tmis_author_id_profiles_fkey
      FOREIGN KEY (author_id) REFERENCES profiles(id);
  END IF;
END $$;

-- game_tips
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'game_tips_author_id_profiles_fkey') THEN
    ALTER TABLE game_tips
      ADD CONSTRAINT game_tips_author_id_profiles_fkey
      FOREIGN KEY (author_id) REFERENCES profiles(id);
  END IF;
END $$;

-- fashion_posts
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fashion_posts_author_id_profiles_fkey') THEN
    ALTER TABLE fashion_posts
      ADD CONSTRAINT fashion_posts_author_id_profiles_fkey
      FOREIGN KEY (author_id) REFERENCES profiles(id);
  END IF;
END $$;

-- tips (author_id가 있는 경우)
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='tips' AND column_name='author_id') THEN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'tips_author_id_profiles_fkey') THEN
      ALTER TABLE tips
        ADD CONSTRAINT tips_author_id_profiles_fkey
        FOREIGN KEY (author_id) REFERENCES profiles(id);
    END IF;
  END IF;
END $$;

-- worry_comments
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'worry_comments_author_id_profiles_fkey') THEN
    ALTER TABLE worry_comments
      ADD CONSTRAINT worry_comments_author_id_profiles_fkey
      FOREIGN KEY (author_id) REFERENCES profiles(id);
  END IF;
END $$;

-- post_comments
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'post_comments_author_id_profiles_fkey') THEN
    ALTER TABLE post_comments
      ADD CONSTRAINT post_comments_author_id_profiles_fkey
      FOREIGN KEY (author_id) REFERENCES profiles(id);
  END IF;
END $$;

-- 스키마 캐시 리로드
NOTIFY pgrst, 'reload schema';
