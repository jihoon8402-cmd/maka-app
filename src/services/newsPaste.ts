// 게임 소식 초안 붙여넣기: Claude가 쓴 글 묶음(텍스트)을 읽어서 글 목록으로 바꿔요
//
// 형식 (글마다 '=== 글' 로 시작):
// === 글
// 종류: 꿀팁·공략            (알림 / 업데이트 / 이벤트·보상 / 꿀팁·공략)
// 게임: 마인크래프트
// 제목: 첫날 밤 안전하게 버티는 법
// 요약: 해 지기 전에 나무부터 모으기
// 요약: 작업대 → 나무 곡괭이 → 돌 도구 순서
// 요약: 밤엔 작은 집이나 땅굴 안에서 버티기
// 본문:
// (여러 줄. ## 소제목, **굵게** 가능)
import { supabase } from './supabase';
import { NewsCat } from './gameNews';

export type Draft = { category: NewsCat; game_name: string; title: string; summary: string[]; content: string; errors: string[]; include: boolean; dup?: boolean };

function toCat(v: string): NewsCat | null {
  if (/알림|공지/.test(v)) return 'notice';
  if (/업데이트|패치/.test(v)) return 'update';
  if (/이벤트|보상/.test(v)) return 'event';
  if (/꿀팁|공략|팁/.test(v)) return 'tip';
  return null;
}

export function parseDrafts(raw: string): Draft[] {
  const text = raw.replace(/\r/g, '');
  const chunks = text.split(/^\s*={3,}\s*글?\s*$/m).map(c => c.trim()).filter(Boolean);
  return chunks.map(chunk => {
    const lines = chunk.split('\n');
    let category: NewsCat | null = null, game = '', title = '';
    const summary: string[] = [];
    const body: string[] = [];
    let inBody = false;
    for (const ln of lines) {
      if (inBody) { body.push(ln); continue; }
      const m = ln.match(/^\s*(종류|게임|제목|요약|본문)\s*[:：]\s*(.*)$/);
      if (!m) continue;
      const [, k, v] = m;
      if (k === '종류') category = toCat(v);
      else if (k === '게임') game = v.trim();
      else if (k === '제목') title = v.trim();
      else if (k === '요약' && v.trim()) summary.push(v.trim());
      else if (k === '본문') { inBody = true; if (v.trim()) body.push(v); }
    }
    const content = body.join('\n').trim();
    const errors: string[] = [];
    if (!category) errors.push('종류');
    if (!title) errors.push('제목');
    if (!content) errors.push('본문');
    return { category: category ?? 'tip', game_name: game || '마카', title, summary: summary.slice(0, 3), content, errors, include: errors.length === 0 };
  });
}

export async function markDuplicates(drafts: Draft[]) {
  const titles = drafts.map(d => d.title).filter(Boolean);
  if (!titles.length) return drafts;
  const { data } = await supabase.from('game_tips').select('title').in('title', titles);
  const have = new Set((data ?? []).map((r: any) => r.title));
  return drafts.map(d => have.has(d.title) ? { ...d, dup: true, include: false } : d);
}

export async function publishDrafts(drafts: Draft[]) {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('login');
  const rows = drafts.filter(d => d.include && !d.errors.length).map(d => ({
    title: d.title, game_name: d.game_name, category: d.category, summary: d.summary, content: d.content,
    author_id: user.id, is_official: true, is_pinned: false,
  }));
  if (!rows.length) return 0;
  const { error } = await supabase.from('game_tips').insert(rows);
  if (error) throw error;
  return rows.length;
}

export const SAMPLE = `=== 글
종류: 꿀팁·공략
게임: 마인크래프트
제목: 첫날 밤 안전하게 버티는 법
요약: 해 지기 전에 나무부터 모으기
요약: 작업대 → 나무 곡괭이 → 돌 도구 순서
요약: 밤엔 작은 집이나 땅굴 안에서 버티기
본문:
마인크래프트를 처음 시작하면 첫날 밤이 제일 무서워.

## 1. 나무부터 모으기
나무를 계속 때리면 원목이 나와.`;
