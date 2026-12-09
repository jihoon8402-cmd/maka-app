// 4컷 만화: 연재·예약 올리기
import * as ImagePicker from 'expo-image-picker';
import { readAsStringAsync, EncodingType } from 'expo-file-system/legacy';
import { decode } from 'base64-arraybuffer';
import { supabase } from './supabase';

export type MangaKind = 'series' | 'short' | 'horror';
export const KIND_LABEL: Record<MangaKind, string> = { series: '연재', short: '단편', horror: '괴담의 날' };
export type Series = { id: string; title: string; weekday: number };
export type QueueItem = { id: string; title: string; kind: MangaKind; episode: number | null; publish_at: string; series_id: string | null };

const W = ['일', '월', '화', '수', '목', '금', '토'];

/** KST 날짜 문자열 (YYYY-MM-DD) */
export function kstDate(iso: string | Date) {
  const t = new Date(typeof iso === 'string' ? iso : iso.getTime());
  return new Date(t.getTime() + 9 * 3600 * 1000).toISOString().slice(0, 10);
}
export function kstWeekday(d: string) { return new Date(d + 'T00:00:00Z').getUTCDay(); }
export function shortDay(d: string) {
  const [, m, day] = d.split('-').map(Number);
  return `${m}.${day} ${W[kstWeekday(d)]}`;
}
export function longDay(d: string) {
  const [, m, day] = d.split('-').map(Number);
  return `${m}월 ${day}일 (${W[kstWeekday(d)]})`;
}
export function addDaysStr(d: string, n: number) {
  const t = new Date(d + 'T00:00:00Z'); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10);
}
/** 아침 7시(한국) 공개 */
export function publishIso(d: string) { return `${d}T07:00:00+09:00`; }

export async function fetchSeries(): Promise<Series[]> {
  const { data } = await supabase.from('manga_series').select('id, title, weekday').order('created_at');
  return (data as Series[]) ?? [];
}
export async function createSeries(title: string, weekday = 1) {
  const { data, error } = await supabase.from('manga_series').insert({ title: title.trim(), weekday }).select('id, title, weekday').single();
  if (error) throw error;
  return data as Series;
}

/** 관리자: 공개 전(예약된) 만화 */
export async function fetchQueue(): Promise<QueueItem[]> {
  const { data } = await supabase.from('mangas').select('id, title, kind, episode, publish_at, series_id')
    .gt('publish_at', new Date().toISOString()).order('publish_at');
  return (data as QueueItem[]) ?? [];
}

export async function nextEpisodeNo(seriesId: string) {
  const { data } = await supabase.from('mangas').select('episode').eq('series_id', seriesId)
    .order('episode', { ascending: false, nullsFirst: false }).limit(1).maybeSingle();
  return ((data?.episode as number | null) ?? 0) + 1;
}

/** 다음 화 예고 (연재) */
export async function fetchNextEpisode(seriesId: string): Promise<{ episode: number | null; publish_at: string } | null> {
  const { data } = await supabase.rpc('manga_next_episode', { p_series: seriesId });
  return (data as any) ?? null;
}

export async function pickImages(max: number): Promise<string[]> {
  const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (perm.status !== 'granted') throw new Error('permission');
  const r = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'], allowsMultipleSelection: true, selectionLimit: max, orderedSelection: true, quality: 0.85,
  });
  return r.canceled ? [] : r.assets.map(a => a.uri);
}

export async function uploadManga(p: {
  title: string; kind: MangaKind; seriesId: string | null; episode: number | null; publishAt: string; uris: string[];
  onProgress?: (done: number, total: number) => void;
}) {
  const stamp = Date.now();
  const urls: string[] = [];
  for (let i = 0; i < p.uris.length; i++) {
    const base64 = await readAsStringAsync(p.uris[i], { encoding: EncodingType.Base64 });
    const path = `${kstDate(new Date())}/${stamp}_${i + 1}.jpg`;
    const up = await supabase.storage.from('mangas').upload(path, decode(base64), { contentType: 'image/jpeg', upsert: false });
    if (up.error) throw up.error;
    urls.push(supabase.storage.from('mangas').getPublicUrl(up.data.path).data.publicUrl);
    p.onProgress?.(i + 1, p.uris.length);
  }
  const { error } = await supabase.from('mangas').insert({
    title: p.title.trim(), author: '마카 만화', images: urls, thumbnail_url: urls[0] ?? null,
    kind: p.kind, series_id: p.seriesId, episode: p.episode, publish_at: p.publishAt,
  });
  if (error) throw error;
}

export async function publishNow(id: string) {
  const { error } = await supabase.from('mangas').update({ publish_at: new Date().toISOString() }).eq('id', id);
  if (error) throw error;
}
export async function deleteManga(id: string) {
  const { error } = await supabase.from('mangas').delete().eq('id', id);
  if (error) throw error;
}
