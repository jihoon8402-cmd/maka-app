// 밸런스 게임 데이터 (서버 함수는 supabase/add_balance_game.sql)
import { supabase } from './supabase';

export interface BalanceQuestion { id: string; publish_date: string; question: string; option_a: string; option_b: string; status?: 'draft' | 'approved' }
export interface BalanceSummary { a: number; b: number; mine: 'A' | 'B' | null }
export interface BalanceComment { id: string; side: 'A' | 'B'; content: string; likes: number; created_at: string; nickname: string; liked: boolean; mine: boolean }
export interface BalancePast extends BalanceQuestion { a: number; b: number }

// 한국 시간 오늘 날짜 (YYYY-MM-DD)
export function kstToday(): string {
  const d = new Date(Date.now() + 9 * 3600 * 1000);
  return d.toISOString().slice(0, 10);
}

const DAY = ['일', '월', '화', '수', '목', '금', '토'];
export function formatQDate(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  const w = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  return `${m}월 ${d}일 (${DAY[w]})`;
}

// 가장 최근 공개 질문 (오늘 것이면 투표 가능)
export async function fetchLatestQuestion(): Promise<BalanceQuestion | null> {
  const { data } = await supabase.from('balance_questions').select('id, publish_date, question, option_a, option_b')
    .eq('status', 'approved').lte('publish_date', kstToday())
    .order('publish_date', { ascending: false }).limit(1).maybeSingle();
  return (data as BalanceQuestion) ?? null;
}

export async function fetchQuestion(id: string): Promise<BalanceQuestion | null> {
  const { data } = await supabase.from('balance_questions').select('id, publish_date, question, option_a, option_b').eq('id', id).maybeSingle();
  return (data as BalanceQuestion) ?? null;
}

export async function fetchSummary(id: string): Promise<BalanceSummary> {
  const { data } = await supabase.rpc('balance_summary', { p_question: id });
  return { a: data?.a ?? 0, b: data?.b ?? 0, mine: data?.mine ?? null };
}

export async function vote(id: string, choice: 'A' | 'B') {
  return supabase.rpc('vote_balance', { p_question: id, p_choice: choice });
}

export async function fetchComments(id: string, order: 'likes' | 'new', limit = 20, offset = 0): Promise<BalanceComment[]> {
  const { data } = await supabase.rpc('balance_comments_list', { p_question: id, p_order: order, p_limit: limit, p_offset: offset });
  return (data ?? []) as BalanceComment[];
}

export async function addComment(id: string, content: string) {
  return supabase.rpc('add_balance_comment', { p_question: id, p_content: content });
}

export async function likeComment(commentId: string) {
  return supabase.rpc('like_balance_comment', { p_comment: commentId });
}

export async function fetchPast(limit = 20): Promise<BalancePast[]> {
  const { data } = await supabase.rpc('balance_past', { p_limit: limit });
  return (data ?? []) as BalancePast[];
}

// ── 관리자 ──
export async function adminList(): Promise<BalanceQuestion[]> {
  const { data } = await supabase.from('balance_questions').select('id, publish_date, question, option_a, option_b, status')
    .gte('publish_date', new Date(Date.now() - 14 * 86400000).toISOString().slice(0, 10))
    .order('publish_date', { ascending: true });
  return (data ?? []) as BalanceQuestion[];
}
export async function adminSave(q: Partial<BalanceQuestion> & { publish_date: string; question: string; option_a: string; option_b: string }) {
  if (q.id) return supabase.from('balance_questions').update({ publish_date: q.publish_date, question: q.question, option_a: q.option_a, option_b: q.option_b }).eq('id', q.id);
  return supabase.from('balance_questions').insert({ publish_date: q.publish_date, question: q.question, option_a: q.option_a, option_b: q.option_b, status: 'draft' });
}
export async function adminApprove(id: string) {
  return supabase.from('balance_questions').update({ status: 'approved' }).eq('id', id);
}
export async function adminDelete(id: string) {
  return supabase.from('balance_questions').delete().eq('id', id);
}

// 다음 밸런스 날짜들 (월·화·금)
export function nextBalanceDates(count = 6): string[] {
  const out: string[] = [];
  let t = Date.now() + 9 * 3600 * 1000;
  while (out.length < count) {
    t += 86400000;
    const d = new Date(t);
    if ([1, 2, 5].includes(d.getUTCDay())) out.push(d.toISOString().slice(0, 10));
  }
  return out;
}
