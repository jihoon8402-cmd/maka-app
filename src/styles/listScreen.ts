// 게시판 화면 공유 스타일 — board_minimal.jsx 디자인 반영
// 철학: 홈(픽셀 아케이드)과의 연결고리는 헤더의 픽셀폰트 + 픽셀 뒤로가기뿐.
// 리스트는 시스템 고딕 + 무채색 기본, 보드별 시그니처 컬러는
// ①탭 밑줄 ②카드 좌측 3px 띠 ③말머리 칩 배경 — 이 3곳에만 사용.
import { Platform, StyleSheet } from 'react-native';
import { PIX, FONT } from '../theme/arcade';

export const LIST_COLORS = {
  bg: '#FAFAF9',
  card: '#FFFFFF',
  border: '#ECECEC',
  title: '#171717',
  meta: '#8A8A8E',
  accent: PIX.accent,   // #E5533C
  ink: PIX.ink,          // #14243B
} as const;

// 게시판별 시그니처 컬러 (탭 밑줄 · 카드 좌측 띠 · 말머리 칩에만 사용)
export const BOARD_SIG = {
  worry: '#B8A9E8',  // 라벤더
  game:  '#7FC8A9',  // 민트
  tmi:   '#F5D76E',  // 레몬옐로우
  book:  '#B08968',  // 웜브라운
  tip:   '#7FB6E8',  // 스카이블루
} as const;

// 칩 위 글자색 (배경 명도에 맞춰 대비)
export const BOARD_CHIP_INK = {
  worry: '#3B2E63',
  game:  '#155C43',
  tmi:   '#5C4A00',
  book:  '#FFFFFF',
  tip:   '#0B3F6B',
} as const;

// ── 카테고리/옵션별 색상 맵 ──
// 탭 밑줄 · 카드 좌측 띠 · 말머리 칩에 옵션마다 다른 색 적용
export const CAT_COLORS = {
  worry: {
    '전체': '#B8A9E8', '학교생활': '#3B82F6', '친구관계': '#00C853',
    '가족': '#FF9800', '공부': '#9C27B0', '기타': '#9E9E9E',
  } as Record<string, string>,
  game: {
    '전체': '#7FC8A9', '마인크래프트': '#4DD0E1', '브롤스타즈': '#FFD54F',
    '로블록스': '#FF7043', '포트나이트': '#7E57C2',
    '발로란트': '#EF5350', '롤': '#42A5F5', '배틀그라운드': '#8D6E63',
    '기타': '#A5D6A7',
  } as Record<string, string>,
  tip: {
    '전체': '#7FB6E8', '공부': '#4DD0E1', '생활': '#AED581',
    '요리': '#FFCC80', '게임': '#80CBC4', '기타': '#CE93D8',
  } as Record<string, string>,
  gameFriend: {
    '전체': '#7FC8A9', '로블록스': '#FF7043', '마인크래프트': '#4DD0E1',
    '브롤스타즈': '#FFD54F', '기타': '#A5D6A7',
  } as Record<string, string>,
  hotplace: {
    '전체': '#2E86C1', '서울': '#E74C3C', '충청': '#27AE60',
    '경상': '#F39C12', '전라': '#8E44AD', '제주': '#16A085',
  } as Record<string, string>,
  youtube: {
    '전체': '#FF5252', '게임': '#FF7043', '음악': '#BA68C8',
    '웃긴영상': '#FFD54F', '공부': '#4DD0E1', '기타': '#A5D6A7',
  } as Record<string, string>,
};

// 밝기 기반 칩 텍스트 색상 (밝은 배경 → 어두운 글씨, 어두운 배경 → 흰 글씨)
export function chipInk(hex: string): string {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return (r * 299 + g * 587 + b * 114) / 1000 > 160 ? '#1A1A1A' : '#FFFFFF';
}

export const listStyles = StyleSheet.create({
  root: { flex: 1, backgroundColor: LIST_COLORS.bg },
  safe: { flex: 1 },

  /* ── 헤더 (유일한 픽셀 접점) ── */
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: LIST_COLORS.border,
    paddingHorizontal: 16,
    paddingVertical: 14,
    gap: 10,
  },
  backBox: {
    width: 34,
    height: 34,
    backgroundColor: PIX.ink,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    ...Platform.select({
      ios: { shadowColor: PIX.ink, shadowOffset: { width: 2, height: 2 }, shadowOpacity: 1, shadowRadius: 0 },
      android: { elevation: 2 },
    }),
  },
  backIcon: {
    fontFamily: FONT.pixEN,
    fontSize: 13,
    color: '#FFFFFF',
  },
  headerTitle: {
    fontFamily: FONT.pixKR,
    fontSize: 14,
    color: PIX.ink,
    flex: 1,
  },
  headerRight: { width: 34 },

  /* ── 탭 (밑줄 스타일, 활성 탭만 시그니처 컬러) ── */
  tabWrap: {
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: LIST_COLORS.border,
  },
  tabScroll: {
    paddingHorizontal: 12,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
  },
  tab: {
    flexShrink: 0,
    paddingHorizontal: 12,
    paddingVertical: 11,
    borderBottomWidth: 3,
    borderBottomColor: 'transparent',
  },
  tabText: {
    fontSize: 13.5,
    fontWeight: '500' as const,
    color: LIST_COLORS.meta,
  },
  tabTextActive: {
    fontWeight: '700' as const,
    color: LIST_COLORS.title,
  },

  /* ── 상태 ── */
  center: { flex: 1, alignItems: 'center' as const, justifyContent: 'center' as const, gap: 10 },
  errorText: { fontSize: 14, fontWeight: '600' as const, color: '#E53935' },
  emptyText: { fontSize: 15, fontWeight: '700' as const, color: LIST_COLORS.title },
  emptySubText: { fontSize: 12, color: LIST_COLORS.meta },

  /* ── 리스트 ── */
  list: { paddingBottom: 80 },

  /* ── 아이템 (좌측 3px 시그니처 띠) ── */
  item: {
    backgroundColor: LIST_COLORS.card,
    paddingRight: 16,
    paddingVertical: 13,
    paddingLeft: 13,
    borderBottomWidth: 1,
    borderBottomColor: LIST_COLORS.border,
    borderLeftWidth: 3,
    borderLeftColor: 'transparent',
    gap: 5,
  },
  /* Row 1: 말머리 칩 + 제목 (인라인) */
  row1: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 7,
  },
  tagBadge: {
    flexShrink: 0,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 4,
  },
  tagText: {
    fontWeight: '700' as const,
    fontSize: 10.5,
  },
  itemTitle: {
    flex: 1,
    fontSize: 15.5,
    fontWeight: '700' as const,
    color: LIST_COLORS.title,
  },
  /* Row 2: 작성자·날짜 | 통계 */
  row2: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
  },
  metaLeft: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 6,
  },
  metaText: { fontSize: 12, color: LIST_COLORS.meta },
  metaDot: { fontSize: 12, color: '#D4D4D4' },
  statsRight: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 10,
  },
  statLabel: { fontSize: 12, color: LIST_COLORS.meta },
  statBold: { fontWeight: '800' as const, fontSize: 13.5, color: LIST_COLORS.title },

  /* ── FAB ── */
  fab: {
    position: 'absolute' as const,
    bottom: 28,
    right: 22,
    width: 56,
    height: 56,
    borderRadius: 0,
    backgroundColor: LIST_COLORS.accent,
    borderWidth: 3,
    borderColor: LIST_COLORS.ink,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    ...Platform.select({
      ios: { shadowColor: LIST_COLORS.ink, shadowOffset: { width: 3, height: 3 }, shadowOpacity: 1, shadowRadius: 0 },
      android: { elevation: 6 },
    }),
  },
  fabText: { fontFamily: FONT.pixEN, fontSize: 24, color: '#FFFFFF', marginTop: -2 },
});
