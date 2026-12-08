// 오늘의 한 줄 + 퀴즈
import { supabase } from './supabase';
import { kstToday } from './balance';

export type DailyLine = {
  id: string;
  publish_date: string;
  en_sentence: string;
  en_meaning: string;
  en_words: { w: string; m: string }[];
  en_example: string | null;
  idiom_hanja: string;
  idiom_reading: string;
  idiom_chars: { c: string; r: string }[];
  idiom_meaning: string;
  idiom_example: string | null;
};

export type QuizCategory = 'line_en' | 'line_idiom' | 'common' | 'history' | 'nonsense';
export const CATEGORY_LABEL: Record<QuizCategory, string> = {
  line_en: '어제의 한 줄', line_idiom: '어제의 사자성어', common: '상식', history: '역사', nonsense: '넌센스',
};
export const CATEGORY_COLOR: Record<QuizCategory, { bg: string; ink: string }> = {
  line_en: { bg: '#FFE7BF', ink: '#8A4B0F' },
  line_idiom: { bg: '#FFE7BF', ink: '#8A4B0F' },
  common: { bg: '#E4E9FF', ink: '#3046C5' },
  history: { bg: '#E4E9FF', ink: '#3046C5' },
  nonsense: { bg: '#ECE8F7', ink: '#4B3F8C' },
};

export type QuizQuestion = {
  id: string; seq: number; category: QuizCategory; question: string; options: string[];
  my_choice: number | null; correct: boolean | null; answer: number | null; explanation: string | null;
};
export type QuizToday = { date: string; streak: number; questions: QuizQuestion[] };
export type AnswerResult = { correct: boolean; answer: number; explanation: string | null; points: number; bonus: number; already?: boolean };
export type RankRow = { rank: number; nickname: string; score: number; me: boolean };
export type WeeklyRank = { top: RankRow[]; me: { rank: number; score: number } | null };

export async function fetchTodayLine(): Promise<DailyLine | null> {
  const { data } = await supabase
    .from('daily_lines').select('*').eq('status', 'approved').lte('publish_date', kstToday())
    .order('publish_date', { ascending: false }).limit(1).maybeSingle();
  return (data as DailyLine) ?? null;
}

export async function fetchLine(id: string): Promise<DailyLine | null> {
  const { data } = await supabase.from('daily_lines').select('*').eq('id', id).maybeSingle();
  return (data as DailyLine) ?? null;
}

export async function fetchPastLines(limit = 14) {
  const { data } = await supabase
    .from('daily_lines').select('id, publish_date, en_sentence, idiom_reading').eq('status', 'approved')
    .lt('publish_date', kstToday()).order('publish_date', { ascending: false }).limit(limit);
  return (data as Pick<DailyLine, 'id' | 'publish_date' | 'en_sentence' | 'idiom_reading'>[]) ?? [];
}

export async function fetchQuizToday(): Promise<QuizToday> {
  const { data, error } = await supabase.rpc('quiz_today');
  if (error) throw error;
  return data as QuizToday;
}

export async function answerQuiz(questionId: string, choice: number): Promise<AnswerResult> {
  const { data, error } = await supabase.rpc('answer_quiz', { p_question: questionId, p_choice: choice });
  if (error) throw error;
  return data as AnswerResult;
}

export async function fetchWeeklyRank(): Promise<WeeklyRank> {
  const { data } = await supabase.rpc('quiz_weekly_rank');
  return (data as WeeklyRank) ?? { top: [], me: null };
}

/** "12월 9일 (수)" */
export function formatDay(d: string) {
  const t = new Date(d + 'T00:00:00+09:00');
  const w = ['일', '월', '화', '수', '목', '금', '토'][t.getDay()];
  return `${t.getMonth() + 1}월 ${t.getDate()}일 (${w})`;
}

// ── 관리자 (주간 확인) ──
export type AdminQuiz = {
  id?: string; publish_date: string; seq: number; category: QuizCategory; question: string;
  options: string[]; answer: number; explanation: string | null; status?: 'draft' | 'approved';
};
export type AdminLine = Omit<DailyLine, 'id'> & { id?: string; status?: 'draft' | 'approved' };

export function addDays(d: string, n: number) {
  const t = new Date(d + 'T00:00:00Z');
  t.setUTCDate(t.getUTCDate() + n);
  return t.toISOString().slice(0, 10);
}
/** 그 날짜가 속한 주의 월요일 */
export function mondayOf(d: string) {
  const day = new Date(d + 'T00:00:00Z').getUTCDay(); // 0=일
  return addDays(d, day === 0 ? -6 : 1 - day);
}

export async function adminWeek(start: string) {
  const end = addDays(start, 6);
  const [l, q] = await Promise.all([
    supabase.from('daily_lines').select('*').gte('publish_date', start).lte('publish_date', end),
    supabase.from('quiz_questions').select('*').gte('publish_date', start).lte('publish_date', end).order('seq'),
  ]);
  return { lines: (l.data as AdminLine[]) ?? [], quizzes: (q.data as AdminQuiz[]) ?? [] };
}

export async function adminLineOf(date: string): Promise<AdminLine | null> {
  const { data } = await supabase.from('daily_lines').select('*').eq('publish_date', date).maybeSingle();
  return (data as AdminLine) ?? null;
}

/** 저장하면 다시 '확인 대기'가 돼요 */
export async function adminSaveDay(line: AdminLine, quizzes: AdminQuiz[]) {
  const { id: _i, status: _s, ...l } = line as any;
  const r1 = await supabase.from('daily_lines').upsert({ ...l, status: 'draft' }, { onConflict: 'publish_date' });
  if (r1.error) throw r1.error;
  const rows = quizzes.map(({ id: _id, status: _st, ...q }) => ({ ...q, status: 'draft' }));
  const r2 = await supabase.from('quiz_questions').upsert(rows, { onConflict: 'publish_date,seq' });
  if (r2.error) throw r2.error;
}

export async function adminApproveDay(date: string) {
  const r1 = await supabase.from('daily_lines').update({ status: 'approved' }).eq('publish_date', date);
  if (r1.error) throw r1.error;
  const r2 = await supabase.from('quiz_questions').update({ status: 'approved' }).eq('publish_date', date);
  if (r2.error) throw r2.error;
}

export async function adminDeleteDay(date: string) {
  await supabase.from('quiz_questions').delete().eq('publish_date', date);
  await supabase.from('daily_lines').delete().eq('publish_date', date);
}
