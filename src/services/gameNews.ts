// 게임 소식: 종류·요약·새 글 수
import { supabase } from './supabase';

export type NewsCat = 'notice' | 'update' | 'event' | 'tip';
export const NEWS_CATS: { key: NewsCat; label: string; desc: string; bg: string; ink: string; icon: string }[] = [
  { key: 'notice', label: '알림', desc: '꼭 알아야 할 소식', bg: '#ECE8F7', ink: '#4B3F8C', icon: 'M3 11v2a1 1 0 0 0 1 1h2l5 4V6L6 10H4a1 1 0 0 0-1 1zM15 9a4 4 0 0 1 0 6' },
  { key: 'update', label: '업데이트', desc: '게임이 바뀐 점', bg: '#FFE3EA', ink: '#9A2A4A', icon: 'M20 11a8 8 0 0 0-14.5-4.5L4 8M4 4v4h4M4 13a8 8 0 0 0 14.5 4.5L20 16M20 20v-4h-4' },
  { key: 'event', label: '이벤트·보상', desc: '받을 수 있는 선물', bg: '#FFF1C7', ink: '#8A5A00', icon: 'M3 10h18v11H3zM12 10v11M3 14h18M12 10c-2-4-6-4-6-1.5S9 10 12 10c3 0 6-.5 6-1.5S14 6 12 10z' },
  { key: 'tip', label: '꿀팁·공략', desc: '더 잘하는 방법', bg: '#DDF3E6', ink: '#1E6B45', icon: 'M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.4 1 1.1 1 1.8V16h5v-.3c0-.7.4-1.4 1-1.8A6 6 0 0 0 12 3z' },
];
export const catOf = (k?: string | null) => NEWS_CATS.find(c => c.key === k) ?? NEWS_CATS[3];

export type NewsItem = {
  id: string; title: string; game_name: string | null; category: NewsCat; likes: number; views: number;
  created_at: string; is_pinned: boolean; is_official: boolean; summary: string[]; content?: string;
};

const COLS = 'id, title, game_name, category, likes, views, created_at, is_pinned, is_official, summary';

export async function fetchNews(game: string | null, cat: NewsCat | null, offset = 0, limit = 20) {
  let q = supabase.from('game_tips').select(COLS);
  if (game) q = q.eq('game_name', game);
  if (cat) q = q.eq('category', cat);
  const { data, error } = await q.order('is_pinned', { ascending: false }).order('created_at', { ascending: false }).range(offset, offset + limit - 1);
  if (error) throw error;
  return (data as NewsItem[]) ?? [];
}

/** 게임 탭: 글이 많은 게임 순 */
export async function fetchGames(): Promise<string[]> {
  const { data } = await supabase.from('game_tips').select('game_name').limit(500);
  const cnt: Record<string, number> = {};
  (data ?? []).forEach((r: any) => { if (r.game_name && r.game_name !== '마카') cnt[r.game_name] = (cnt[r.game_name] ?? 0) + 1; });
  return Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a]).slice(0, 8);
}

export async function fetchNewCounts(game: string | null): Promise<Partial<Record<NewsCat, number>>> {
  const { data } = await supabase.rpc('game_news_new_counts', { p_game: game });
  return (data as any) ?? {};
}

export async function fetchRelated(game: string, exceptId: string) {
  const { data } = await supabase.from('game_tips').select('id, title, category').eq('game_name', game).neq('id', exceptId)
    .order('created_at', { ascending: false }).limit(3);
  return (data as { id: string; title: string; category: NewsCat }[]) ?? [];
}

export function ago(iso: string) {
  const m = Math.floor((Date.now() - new Date(iso).getTime()) / 60000);
  if (m < 60) return `${Math.max(1, m)}분 전`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}시간 전`;
  const d = Math.floor(h / 24);
  if (d === 1) return '어제';
  if (d < 7) return `${d}일 전`;
  const t = new Date(iso);
  return `${t.getMonth() + 1}월 ${t.getDate()}일`;
}
