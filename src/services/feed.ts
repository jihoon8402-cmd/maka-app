// 홈 화면용 데이터 모음 (중학생 버전 홈)
import { supabase } from './supabase';

export type HotKind = 'worry' | 'book' | 'game_tip' | 'tip';
export interface HotItem { id: string; kind: HotKind; title: string; likes: number; comments: number; score: number }

export const HOT_LABEL: Record<HotKind, string> = { worry: '자유 이야기', book: '독후감', game_tip: '게임 소식', tip: '상식·꿀팁' };
export const HOT_SCREEN: Record<HotKind, 'WorryDetail' | 'BookReviewDetail' | 'GameTipDetail' | 'TipDetail'> = {
  worry: 'WorryDetail', book: 'BookReviewDetail', game_tip: 'GameTipDetail', tip: 'TipDetail',
};

// 지금 핫한 글: 인기 화면과 같은 기준 (공감 + 댓글, 게임 소식은 조회수 포함)
export async function fetchHot(limit = 4): Promise<HotItem[]> {
  const [w, b, g, t] = await Promise.all([
    supabase.from('safe_worries').select('id, title, likes, comment_count').order('likes', { ascending: false }).limit(10),
    supabase.from('book_reviews').select('id, book_title, likes').order('likes', { ascending: false }).limit(10),
    supabase.from('game_tips').select('id, title, likes, views').order('likes', { ascending: false }).limit(10),
    supabase.from('tips').select('id, title, likes').order('likes', { ascending: false }).limit(10),
  ]);
  const all: HotItem[] = [];
  (w.data ?? []).forEach((r: any) => all.push({ id: r.id, kind: 'worry', title: r.title, likes: r.likes ?? 0, comments: r.comment_count ?? 0, score: (r.likes ?? 0) + (r.comment_count ?? 0) }));
  (b.data ?? []).forEach((r: any) => all.push({ id: r.id, kind: 'book', title: r.book_title, likes: r.likes ?? 0, comments: 0, score: r.likes ?? 0 }));
  (g.data ?? []).forEach((r: any) => all.push({ id: r.id, kind: 'game_tip', title: r.title, likes: r.likes ?? 0, comments: 0, score: (r.likes ?? 0) + (r.views ?? 0) }));
  (t.data ?? []).forEach((r: any) => all.push({ id: r.id, kind: 'tip', title: r.title, likes: r.likes ?? 0, comments: 0, score: r.likes ?? 0 }));
  return all.sort((a, b2) => b2.score - a.score).slice(0, limit);
}

// 오늘의 이슈 (배너): 가장 최근 게임 소식
export async function fetchTopIssue() {
  const { data } = await supabase.from('game_tips').select('id, title, game_name').order('created_at', { ascending: false }).limit(1).maybeSingle();
  return data as { id: string; title: string; game_name: string | null } | null;
}

export async function fetchComics(limit = 6) {
  const { data } = await supabase.from('mangas').select('id, title, thumbnail_url').order('created_at', { ascending: false }).limit(limit);
  return (data ?? []) as { id: string; title: string; thumbnail_url: string | null }[];
}

export async function fetchTalks(limit = 3) {
  const { data } = await supabase.from('safe_worries').select('id, title, content, category').order('created_at', { ascending: false }).limit(limit);
  return (data ?? []) as { id: string; title: string; content: string | null; category: string | null }[];
}
