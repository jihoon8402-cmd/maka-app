import { supabase } from './supabase';

export interface MyProfile {
  id: string;
  nickname: string;
  level: number;
  points: number;
  avatar: string | null;     // 프로필 캐릭터 키 (cat, dog …) — add_avatar_badges.sql 실행 후 생김
  rep_badge: string | null;  // 대표 배지 키 — 위와 같음
  is_admin?: boolean;
}

// 내 프로필 (컬럼이 아직 없어도 오류 나지 않게 * 로 가져옴)
export async function fetchMyProfile(): Promise<MyProfile | null> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const { data } = await supabase.from('profiles').select('*').eq('id', user.id).maybeSingle();
  if (!data) return null;
  return {
    id: user.id,
    nickname: data.nickname ?? '마카유저',
    level: data.level ?? 1,
    points: data.points ?? 0,
    avatar: data.avatar ?? null,
    rep_badge: data.rep_badge ?? null,
    is_admin: data.is_admin ?? false,
  };
}
