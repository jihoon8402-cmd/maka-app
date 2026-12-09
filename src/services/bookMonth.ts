import { supabase } from './supabase';
export type BookMonth = { month: string; title: string; author: string | null; intro: string | null };
export const thisMonth = () => new Date(Date.now() + 9 * 3600 * 1000).toISOString().slice(0, 7);
export const bookKey = (t: string) => (t ?? '').toLowerCase().replace(/[^0-9a-z가-힣]/g, '');
export async function fetchBookMonth(month = thisMonth()): Promise<BookMonth | null> {
  const { data } = await supabase.from('book_months').select('*').eq('month', month).maybeSingle();
  return (data as BookMonth) ?? null;
}
export async function saveBookMonth(b: BookMonth) {
  const { error } = await supabase.from('book_months').upsert({ ...b, updated_at: new Date().toISOString() });
  if (error) throw error;
}
