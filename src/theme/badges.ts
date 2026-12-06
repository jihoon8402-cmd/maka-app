// 배지 목록 — 분야별 배지, 단계: 브론즈 → 실버 → 골드
export type BadgeTier = 'bronze' | 'silver' | 'gold';

// ready: 지금 받을 수 있는 배지 / how: 받는 방법 (브론즈 → 실버 → 골드)
export const BADGES = [
  { key: 'attend',  name: '출석왕',     ready: true,  how: '출석 7일 → 30일 → 100일' },
  { key: 'talk',    name: '이야기꾼',   ready: true,  how: '자유 이야기 글 5개 → 20개 → 50개' },
  { key: 'comment', name: '댓글천재',   ready: true,  how: '댓글 10개 → 50개 → 200개' },
  { key: 'book',    name: '책벌레',     ready: true,  how: '독후감 3개 → 10개 → 30개' },
  { key: 'quiz',    name: '퀴즈왕',     ready: false, how: '퀴즈가 열리면 받을 수 있어요' },
  { key: 'comic',   name: '만화 덕후',  ready: false, how: '만화 다음 화 투표가 열리면 받을 수 있어요' },
  { key: 'debate',  name: '토론왕',     ready: false, how: '밸런스 게임 · 토론이 열리면 받을 수 있어요' },
  { key: 'line',    name: '한 줄 장인', ready: false, how: '오늘의 한 줄이 열리면 받을 수 있어요' },
  { key: 'tip',     name: '꿀팁 박사',  ready: false, how: '곧 받는 방법이 생겨요' },
] as const;
export type BadgeKey = typeof BADGES[number]['key'];

export const TIER_STYLE: Record<BadgeTier | 'none', { label: string; bg: string; border: string; ink: string }> = {
  gold:   { label: '골드',   bg: '#FFE08A', border: '#E0A800', ink: '#6B4A00' },
  silver: { label: '실버',   bg: '#E3E8F2', border: '#A9B3C6', ink: '#3E4A63' },
  bronze: { label: '브론즈', bg: '#F6D3BB', border: '#C98757', ink: '#7A3F14' },
  none:   { label: '도전 중', bg: '#EEEAF6', border: '#D8D2EA', ink: '#6E6890' },
};

export function badgeName(key?: string | null) {
  return BADGES.find(b => b.key === key)?.name ?? null;
}
