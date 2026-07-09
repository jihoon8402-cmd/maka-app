import { supabase } from './supabase';

const API_KEY = process.env.EXPO_PUBLIC_YOUTUBE_API_KEY ?? '';
const BASE_URL = 'https://www.googleapis.com/youtube/v3/videos';

// YouTube 카테고리 ID → 앱 카테고리 매핑
const CATEGORY_MAP: Record<string, string> = {
  '10': '음악',
  '20': '게임',
  '24': '웃긴영상',
  '27': '공부',
};

interface YTSnippet {
  title: string;
  thumbnails: { high?: { url: string }; medium?: { url: string } };
  categoryId: string;
}

interface YTItem {
  id: string;
  snippet: YTSnippet;
}

async function fetchTrendingByCategory(categoryId: string): Promise<YTItem[]> {
  // chart: 'mostPopular'는 YouTube가 자체적으로 부적절한 콘텐츠를 일부 필터링함.
  // safeSearch는 search 엔드포인트 전용이므로 videos 엔드포인트에서는 사용 불가.
  const params = new URLSearchParams({
    part: 'snippet',
    chart: 'mostPopular',
    regionCode: 'KR',
    videoCategoryId: categoryId,
    maxResults: '10',
    key: API_KEY,
  });

  const res = await fetch(`${BASE_URL}?${params}`);
  if (!res.ok) throw new Error(`YouTube API 오류: ${res.status}`);
  const json = await res.json();
  return (json.items ?? []) as YTItem[];
}

export interface YoutubeVideoRow {
  title: string;
  url: string;
  thumbnail_url: string | null;
  category: string;
  likes: number;
}

export async function fetchAndSaveTrendingVideos(): Promise<{
  saved: number;
  errors: string[];
}> {
  if (!API_KEY) throw new Error('EXPO_PUBLIC_YOUTUBE_API_KEY가 설정되지 않았습니다.');

  const categoryIds = ['20', '10', '27', '24']; // 게임, 음악, 교육, 엔터테인먼트
  const allItems: YTItem[] = [];

  for (const catId of categoryIds) {
    const items = await fetchTrendingByCategory(catId);
    allItems.push(...items);
  }

  // 중복 video ID 제거
  const seen = new Set<string>();
  const unique = allItems.filter(item => {
    if (seen.has(item.id)) return false;
    seen.add(item.id);
    return true;
  });

  // 10대 대상 앱이므로 제목 기반 부적절 콘텐츠 추가 필터링
  // (chart: 'mostPopular'의 기본 필터 외 추가 안전 레이어)
  const BLOCKED_KEYWORDS = [
    '성인', '19금', '야한', '섹시', '음란', '도박', '자살', '마약',
    '살인', '폭력', '혐오', '불법',
    'sexy', 'adult', 'nsfw', 'gambling', 'suicide', 'drug', 'porn', 'xxx',
  ];
  const filtered = unique.filter(item => {
    const title = item.snippet.title.toLowerCase();
    return !BLOCKED_KEYWORDS.some(keyword => title.includes(keyword));
  });

  const rows: YoutubeVideoRow[] = filtered.map(item => ({
    title: item.snippet.title,
    url: `https://www.youtube.com/watch?v=${item.id}`,
    thumbnail_url:
      item.snippet.thumbnails.high?.url ??
      item.snippet.thumbnails.medium?.url ??
      null,
    category: CATEGORY_MAP[item.snippet.categoryId] ?? '기타',
    likes: 0,
  }));

  const errors: string[] = [];
  let saved = 0;

  for (const row of rows) {
    const { error } = await supabase
      .from('youtube_videos')
      .upsert(row, { onConflict: 'url', ignoreDuplicates: true });

    if (error) errors.push(`${row.title}: ${error.message}`);
    else saved++;
  }

  return { saved, errors };
}
