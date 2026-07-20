// 게시글 상세(읽기) 화면 공유 스타일 — board_minimal.jsx ReadScreen 디자인 반영
// 철학: 리스트와 동일하게 시스템 고딕 + 무채색 기본.
// 픽셀 접점은 헤더의 pixfont 타이틀 + pixbox 뒤로가기뿐.
import { Platform, StyleSheet } from 'react-native';
import { PIX, FONT } from '../theme/arcade';

const MIN_INK = '#171717';
const MIN_SUB = '#8A8A8E';
const MIN_LINE = '#ECECEC';
const MIN_BG = '#FAFAF9';

export const DETAIL_COLORS = {
  bg: MIN_BG,
  card: '#FFFFFF',
  border: MIN_LINE,
  title: MIN_INK,
  body: '#2B2B2B',
  meta: MIN_SUB,
  ink: PIX.ink,
  accent: PIX.accent,
} as const;

export const detailStyles = StyleSheet.create({
  root: { flex: 1, backgroundColor: MIN_BG },
  safe: { flex: 1 },
  kav: { flex: 1 },

  /* ── 헤더 (pixbox + pixfont "글 읽기") ── */
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: MIN_LINE,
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

  /* ── 상태 ── */
  center: { flex: 1, alignItems: 'center' as const, justifyContent: 'center' as const, gap: 10 },
  errorText: { fontSize: 14, fontWeight: '600' as const, color: '#E53935' },

  /* ── 스크롤 본문 영역 ── */
  scroll: { flex: 1 },
  scrollContent: { paddingHorizontal: 20, paddingTop: 22, paddingBottom: 100 },

  /* ── 제목 ── */
  title: {
    fontWeight: '800' as const,
    fontSize: 20,
    color: MIN_INK,
    lineHeight: 28,
  },
  titleSerif: {
    fontWeight: '800' as const,
    fontSize: 20,
    color: MIN_INK,
    lineHeight: 28,
    fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
  },

  /* ── 작성자 · 날짜 ── */
  metaRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 6,
    marginTop: 10,
  },
  metaText: { fontSize: 12.5, color: MIN_SUB },
  metaDot: { fontSize: 12.5, color: MIN_SUB },

  /* ── 구분선 ── */
  divider: {
    height: 1,
    backgroundColor: MIN_LINE,
    marginVertical: 18,
  },

  /* ── 본문 텍스트 ── */
  body: {
    fontSize: 16,
    color: '#2B2B2B',
    lineHeight: 27, // ~1.7 ratio
  },
  bodySerif: {
    fontSize: 16,
    color: '#2B2B2B',
    lineHeight: 27,
    fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
  },

  /* ── 이미지 ── */
  image: {
    width: '100%' as const,
    aspectRatio: 4 / 3,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: MIN_LINE,
    backgroundColor: '#F0F0F0',
    marginTop: 18,
  },

  /* ── 말머리 칩 ── */
  tag: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 4,
    alignSelf: 'flex-start' as const,
    marginBottom: 8,
  },
  tagText: {
    fontWeight: '700' as const,
    fontSize: 10.5,
  },

  /* ── 댓글 섹션 ── */
  cmtSection: { marginTop: 30 },
  cmtHeader: {
    fontWeight: '700' as const,
    fontSize: 13.5,
    color: MIN_INK,
    marginBottom: 12,
  },
  cmtItem: {
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: MIN_LINE,
  },
  cmtItemLast: {
    borderBottomWidth: 0,
  },
  cmtAuthorRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 6,
  },
  cmtAuthor: {
    fontWeight: '700' as const,
    fontSize: 12.5,
    color: MIN_INK,
  },
  cmtDate: {
    fontWeight: '400' as const,
    fontSize: 12.5,
    color: MIN_SUB,
  },
  cmtContent: {
    fontSize: 13.5,
    color: '#3A3A3A',
    marginTop: 4,
    lineHeight: 19,
  },
  cmtEmpty: {
    fontSize: 13,
    color: MIN_SUB,
    textAlign: 'center' as const,
    paddingVertical: 12,
  },

  /* ── 하단 고정 바 ── */
  bottomBar: {
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: MIN_LINE,
    paddingHorizontal: 20,
    paddingVertical: 10,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 18,
  },
  bottomAction: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 7,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 24,
    backgroundColor: '#F5F5F4',
  },
  bottomActionText: {
    fontSize: 20,
    color: MIN_INK,
  },
  bottomActionBold: {
    fontSize: 16,
    fontWeight: '700' as const,
    color: MIN_INK,
  },
  bottomReport: {
    marginLeft: 'auto' as const,
  },
  bottomReportText: {
    fontSize: 13,
    color: MIN_SUB,
  },
  bottomDeleteText: {
    fontSize: 13,
    color: '#E53935',
    fontWeight: '700' as const,
  },

  /* ── 댓글 입력바 ── */
  inputBar: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 8,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: MIN_LINE,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  inputField: {
    flex: 1,
    height: 40,
    backgroundColor: MIN_BG,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: MIN_LINE,
    paddingHorizontal: 14,
    fontSize: 14,
    color: MIN_INK,
  },
  inputSend: {
    backgroundColor: PIX.ink,
    paddingHorizontal: 14,
    paddingVertical: 9,
    alignItems: 'center' as const,
    minWidth: 52,
    ...Platform.select({
      ios: { shadowColor: PIX.ink, shadowOffset: { width: 2, height: 2 }, shadowOpacity: 1, shadowRadius: 0 },
      android: { elevation: 2 },
    }),
  },
  inputSendText: {
    fontFamily: FONT.pixKR,
    fontSize: 13,
    color: '#FFFFFF',
  },
  inputSendDisabled: { opacity: 0.4 },

  /* ── 익명 토글 (고민 전용) ── */
  anonToggle: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    backgroundColor: PIX.ink,
    ...Platform.select({
      ios: { shadowColor: PIX.ink, shadowOffset: { width: 1, height: 1 }, shadowOpacity: 1, shadowRadius: 0 },
      android: { elevation: 1 },
    }),
  },
  anonToggleOff: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: MIN_LINE,
  },
  anonToggleText: {
    fontFamily: FONT.pixKR,
    fontSize: 11,
    color: '#FFFFFF',
  },
  anonToggleTextOff: {
    color: MIN_SUB,
  },

  /* ── 별점 (독후감 전용) ── */
  stars: { fontSize: 11, color: '#D8A400', letterSpacing: -1 },
  starsEmpty: { color: '#E0E0E0' },
});
