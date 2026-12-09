// 게시판 목록 화면 공유 스타일 — 2026-12 파스텔 리뉴얼
// 홈과 같은 연보라 배경 + 흐르는 MAKA 글씨 위에, 둥근 흰 카드로 글 목록을 보여줘요.
// 게시판(카테고리)별 색은 ①탭 알약 ②카드 왼쪽 점 ③말머리 칩 — 이 3곳에만 써요.
import { StyleSheet } from 'react-native';
import { MK, FONT, SHADOW } from '../theme/arcade';

export const LIST_COLORS = {
  bg: MK.bg,
  card: '#FFFFFF',
  border: MK.line,
  title: MK.ink,
  meta: MK.sub,
  accent: MK.pink,
  ink: MK.primary,
} as const;

// 게시판별 대표 색
export const BOARD_SIG = {
  worry: '#BFD4FF',  // 자유 이야기 — 하늘
  game:  '#B9D3FF',  // 게임 소식 — 파랑
  book:  '#BFE8CF',  // 독후감 — 민트
  tip:   '#FFD2AE',  // 상식·꿀팁 — 살구
} as const;

export const BOARD_CHIP_INK = {
  worry: '#2F4F99',
  game:  '#2F4F99',
  book:  '#1E6B45',
  tip:   '#8A4A12',
} as const;

// ── 카테고리별 색 (파스텔) ──
export const CAT_COLORS = {
  worry: {
    '전체': '#BFD4FF', '아무말': '#FFE08A', '학교생활': '#B9D3FF', '친구관계': '#BFE8CF',
    '가족': '#FFD2AE', '공부': '#DCCBFF', '기타': '#E3E0EE',
  } as Record<string, string>,
  game: {
    '전체': '#B9D3FF', '마인크래프트': '#BFE8CF', '브롤스타즈': '#FFE08A',
    '로블록스': '#FFC9B3', '포트나이트': '#DCCBFF',
    '발로란트': '#FFC2CF', '롤': '#B9D3FF', '배틀그라운드': '#E6D3C2',
    '기타': '#E3E0EE',
  } as Record<string, string>,
  tip: {
    '전체': '#FFD2AE', '공부': '#B9D3FF', '생활': '#BFE8CF',
    '요리': '#FFE08A', '게임': '#DCCBFF', '기타': '#E3E0EE',
  } as Record<string, string>,
};

// 밝기 기반 칩 글자색 (밝은 배경 → 진한 보라 글씨, 어두운 배경 → 흰 글씨)
export function chipInk(hex: string): string {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return (r * 299 + g * 587 + b * 114) / 1000 > 160 ? MK.ink : '#FFFFFF';
}

export const listStyles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#FFFFFF' },
  safe: { flex: 1 },

  /* ── 헤더: 반투명 흰색 + 둥근 뒤로가기 ── */
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'transparent',
    paddingHorizontal: 10,
    paddingVertical: 6,
    gap: 4,
  },
  backBox: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  backIcon: {
    fontSize: 32,
    lineHeight: 34,
    marginTop: -3,
    color: '#1F1B33',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '800' as const,
    color: '#1F1B33',
    flex: 1,
  },
  writeBtn: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 12, backgroundColor: '#1F1B33' },
  writeText: { color: '#FFFFFF', fontSize: 13, fontWeight: '800' as const },
  headerRight: { width: 40 },

  /* ── 검색창 ── */
  searchWrap: { paddingHorizontal: 18, paddingTop: 2 },
  searchInput: {
    height: 44, borderRadius: 14, backgroundColor: '#F4F2FA', borderWidth: 0, borderColor: 'transparent',
    paddingHorizontal: 16, fontSize: 14.5, color: MK.ink,
  },

  /* ── 탭: 알약 모양 ── */
  tabWrap: {
    paddingVertical: 10,
  },
  tabScroll: {
    paddingHorizontal: 18,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 8,
  },
  tab: {
    flexShrink: 0,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 16,
    backgroundColor: '#F4F2FA',
    borderWidth: 1.5,
    borderColor: 'transparent',
    borderBottomWidth: 1.5,
    borderBottomColor: 'transparent',
  },
  tabText: {
    fontSize: 13.5,
    fontWeight: '600' as const,
    color: MK.sub,
  },
  tabTextActive: {
    fontWeight: '800' as const,
    color: MK.ink,
  },

  /* ── 상태 ── */
  center: { flex: 1, alignItems: 'center' as const, justifyContent: 'center' as const, gap: 10 },
  errorText: { fontSize: 14, fontWeight: '600' as const, color: MK.danger },
  emptyText: { fontSize: 16, fontWeight: '800' as const, color: MK.ink },
  emptySubText: { fontSize: 13, color: MK.sub },

  /* ── 리스트 ── */
  list: { paddingHorizontal: 18, paddingTop: 4, paddingBottom: 100, gap: 0 },

  /* ── 글 카드: 둥근 흰 카드 (카테고리 색은 말머리 칩으로만) ── */
  item: {
    backgroundColor: 'rgba(255,255,255,0.92)',
    borderBottomWidth: 1,
    borderBottomColor: '#EFEDF5',
    paddingVertical: 14,
    paddingHorizontal: 2,
    gap: 6,
  },
  row1: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 7,
  },
  tagBadge: {
    flexShrink: 0,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
  },
  tagText: {
    fontWeight: '700' as const,
    fontSize: 11,
  },
  itemTitle: {
    flex: 1,
    fontSize: 15.5,
    fontWeight: '800' as const,
    color: MK.ink,
  },
  /* 본문 미리보기 한 줄 */
  preview: { fontSize: 13.5, lineHeight: 19, color: '#4A4466' },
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
  metaText: { fontSize: 12, color: MK.sub },
  metaDot: { fontSize: 12, color: '#C9C2E6' },
  statsRight: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 10,
  },
  statLabel: { fontSize: 12, color: MK.sub },
  statBold: { fontWeight: '800' as const, fontSize: 13, color: MK.ink },

  /* ── 글쓰기 버튼 (분홍 원) ── */
  fab: {
    position: 'absolute' as const,
    bottom: 28,
    right: 20,
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: MK.pink,
    borderWidth: 3,
    borderColor: '#FFFFFF',
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    shadowColor: '#FF6B8A',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 10,
    elevation: 8,
  },
  fabText: { fontFamily: FONT.en, fontSize: 30, lineHeight: 34, color: '#FFFFFF', marginTop: -2 },
});
