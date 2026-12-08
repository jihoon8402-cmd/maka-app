// 토론 (수·목 / 토·일, 이틀짜리 찬반 토론)
import { supabase } from './supabase';
import { kstToday } from './balance';

export type Stance = 'pro' | 'con' | 'mid';
export const STANCE_LABEL: Record<Stance, string> = { pro: '찬성', con: '반대', mid: '잘 모르겠어' };
export const STANCE_COLOR: Record<Stance, { bg: string; ink: string }> = {
  pro: { bg: '#DDF3EC', ink: '#0F6B55' },
  con: { bg: '#FFE3E8', ink: '#B0124A' },
  mid: { bg: '#ECE8F7', ink: '#5E5780' },
};
export const DEBATE_COLOR = '#134B5F';

export type DebateTopic = {
  id: string;
  start_date: string;
  end_date: string;
  topic: string;
  description: string | null;
  status: 'draft' | 'approved';
};
export type DebateSummary = { pro: number; con: number; mid: number; mine: string | null };
export type DebatePostItem = {
  id: string; stance: Stance; title: string; preview: string; likes: number; comments: number;
  created_at: string; nickname: string; mine: boolean; is_long: boolean;
};
export type DebatePost = {
  id: string; topic_id: string; topic: string; end_date: string; stance: Stance; title: string; content: string;
  likes: number; views: number; created_at: string; nickname: string; liked: boolean; mine: boolean;
};
export type DebateComment = { id: string; content: string; created_at: string; nickname: string; stance: Stance | null; mine: boolean };
export type DebatePast = { id: string; start_date: string; end_date: string; topic: string; posts: number };

/** 실제 글자 수: ㅋㅋ ㅜㅜ 같은 자음·모음 낱자와 띄어쓰기는 빼고 셈 (서버와 같은 기준) */
export function effLen(t: string) {
  return t.replace(/[ㄱ-ㅎㅏ-ㅣ\s]/g, '').length;
}
export const DEBATE_MIN = 10;
export const DEBATE_POINT_LEN = 50;

export function isOpen(t: { start_date: string; end_date: string }) {
  const today = kstToday();
  return today >= t.start_date && today <= t.end_date;
}

/** "12월 10일(수) ~ 11일(목)" */
export function formatRange(start: string, end: string) {
  const d = (s: string) => new Date(s + 'T00:00:00+09:00');
  const w = ['일', '월', '화', '수', '목', '금', '토'];
  const a = d(start), b = d(end);
  const sm = a.getMonth() + 1, em = b.getMonth() + 1;
  return `${sm}월 ${a.getDate()}일(${w[a.getDay()]}) ~ ${sm === em ? '' : em + '월 '}${b.getDate()}일(${w[b.getDay()]})`;
}

export async function fetchLatestTopic(): Promise<DebateTopic | null> {
  const { data } = await supabase
    .from('debate_topics')
    .select('*')
    .eq('status', 'approved')
    .lte('start_date', kstToday())
    .order('start_date', { ascending: false })
    .limit(1)
    .maybeSingle();
  return (data as DebateTopic) ?? null;
}

export async function fetchTopic(id: string): Promise<DebateTopic | null> {
  const { data } = await supabase.from('debate_topics').select('*').eq('id', id).maybeSingle();
  return (data as DebateTopic) ?? null;
}

export async function fetchSummary(topicId: string): Promise<DebateSummary> {
  const { data } = await supabase.rpc('debate_summary', { p_topic: topicId });
  return (data as DebateSummary) ?? { pro: 0, con: 0, mid: 0, mine: null };
}

export async function fetchPosts(topicId: string, stance: Stance | null, order: 'likes' | 'new', offset = 0, limit = 20) {
  const { data, error } = await supabase.rpc('debate_posts_list', {
    p_topic: topicId, p_stance: stance, p_order: order, p_limit: limit, p_offset: offset,
  });
  if (error) throw error;
  return (data as DebatePostItem[]) ?? [];
}

export async function fetchPost(id: string): Promise<DebatePost | null> {
  const { data, error } = await supabase.rpc('debate_post_get', { p_post: id });
  if (error) throw error;
  const rows = data as DebatePost[] | null;
  return rows && rows.length ? rows[0] : null;
}

export async function fetchMyPost(topicId: string, userId: string) {
  const { data } = await supabase
    .from('debate_posts')
    .select('id, stance, title, content')
    .eq('topic_id', topicId)
    .eq('user_id', userId)
    .maybeSingle();
  return data as { id: string; stance: Stance; title: string; content: string } | null;
}

export async function savePost(topicId: string, stance: Stance, title: string, content: string) {
  const { data, error } = await supabase.rpc('save_debate_post', {
    p_topic: topicId, p_stance: stance, p_title: title, p_content: content,
  });
  if (error) throw error;
  return data as { success: boolean; id: string; long: boolean };
}

export async function deletePost(id: string) {
  const { error } = await supabase.from('debate_posts').delete().eq('id', id);
  if (error) throw error;
}

export async function likePost(id: string) {
  const { data, error } = await supabase.rpc('like_debate_post', { p_post: id });
  if (error) throw error;
  return data as { success: boolean; reason?: 'own' | 'already' };
}

export async function fetchComments(postId: string) {
  const { data } = await supabase.rpc('debate_comments_list', { p_post: postId });
  return (data as DebateComment[]) ?? [];
}

export async function addComment(postId: string, content: string) {
  const { error } = await supabase.rpc('add_debate_comment', { p_post: postId, p_content: content });
  if (error) throw error;
}

export async function deleteComment(id: string) {
  const { error } = await supabase.from('debate_comments').delete().eq('id', id);
  if (error) throw error;
}

export async function fetchPast(): Promise<DebatePast[]> {
  const { data } = await supabase.rpc('debate_past', { p_limit: 20 });
  return (data as DebatePast[]) ?? [];
}

// ── 관리자 ──
export async function adminList(): Promise<DebateTopic[]> {
  const { data } = await supabase.from('debate_topics').select('*').order('start_date', { ascending: false }).limit(30);
  return (data as DebateTopic[]) ?? [];
}

export async function adminSave(t: { id?: string; start_date: string; end_date: string; topic: string; description: string }) {
  const row = { start_date: t.start_date, end_date: t.end_date, topic: t.topic.trim(), description: t.description.trim() || null };
  const q = t.id
    ? supabase.from('debate_topics').update(row).eq('id', t.id)
    : supabase.from('debate_topics').insert({ ...row, status: 'draft' });
  const { error } = await q;
  if (error) throw error;
}

export async function adminApprove(id: string) {
  const { error } = await supabase.from('debate_topics').update({ status: 'approved' }).eq('id', id);
  if (error) throw error;
}

export async function adminDelete(id: string) {
  const { error } = await supabase.from('debate_topics').delete().eq('id', id);
  if (error) throw error;
}

/** 다음 토론 시작일들: 수(→목), 토(→일). 오늘이 목/일이면 오늘 끝나는 토론은 제외 */
export function nextDebateRanges(count = 6): { start: string; end: string }[] {
  const out: { start: string; end: string }[] = [];
  const base = new Date(kstToday() + 'T00:00:00+09:00');
  const fmt = (d: Date) => {
    const k = new Date(d.getTime() + 9 * 3600 * 1000);
    return k.toISOString().slice(0, 10);
  };
  for (let i = 0; out.length < count && i < 60; i++) {
    const d = new Date(base.getTime() + i * 86400000);
    const day = new Date(d.getTime() + 9 * 3600 * 1000).getUTCDay();
    if (day === 3 || day === 6) {
      out.push({ start: fmt(d), end: fmt(new Date(d.getTime() + 86400000)) });
    }
  }
  return out;
}

/** 오늘이 토론 날(수·목·토·일)인지 — 홈 카드 전환용 */
export function isDebateDay() {
  const day = new Date(kstToday() + 'T00:00:00+09:00').getDay();
  return day === 0 || day === 3 || day === 4 || day === 6;
}
