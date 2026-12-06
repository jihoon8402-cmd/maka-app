// 게시글 상세(읽기) 화면 공유 스타일 — 2026-12 파스텔 리뉴얼
// 읽는 화면은 무늬 없이 깔끔하게: 연보라 배경 위 흰 본문 카드 + 둥근 버튼.
import { Platform, StyleSheet } from 'react-native';
import { MK, FONT, SHADOW } from '../theme/arcade';

const PIX = { ink: MK.primary, accent: MK.pink };
const MIN_INK = MK.ink;
const MIN_SUB = MK.sub;
const MIN_LINE = MK.line;
const MIN_BG = MK.bg;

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
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 8,
  },
  backBox: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#F1EEFF',
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  backIcon: {
    fontSize: 28,
    lineHeight: 30,
    marginTop: -2,
    color: MK.primary,
  },
  headerTitle: {
    fontFamily: FONT.kr,
    fontSize: 19,
    color: MK.ink,
    flex: 1,
  },
  headerRight: { width: 40 },

  /* ── 상태 ── */
  center: { flex: 1, alignItems: 'center' as const, justifyContent: 'center' as const, gap: 10 },
  errorText: { fontSize: 14, fontWeight: '600' as const, color: MK.danger },

  /* ── 스크롤 본문 영역 ── */
  scroll: { flex: 1 },
  scrollContent: { margin: 14, paddingHorizontal: 20, paddingTop: 22, paddingBottom: 28, borderRadius: 22, backgroundColor: '#FFFFFF', ...SHADOW },

  /* ── 제목 ── */
  title: {
    fontFamily: FONT.kr,
    fontSize: 22,
    color: MIN_INK,
    lineHeight: 30,
  },
  titleSerif: {
    fontFamily: FONT.kr,
    fontSize: 22,
    color: MIN_INK,
    lineHeight: 30,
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
    color: '#2E2A40',
    lineHeight: 27, // ~1.7 ratio
  },
  bodySerif: {
    fontSize: 16,
    color: '#2E2A40',
    lineHeight: 27,
  },

  /* ── 이미지 ── */
  image: {
    width: '100%' as const,
    aspectRatio: 4 / 3,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: MIN_LINE,
    backgroundColor: '#F1EEFF',
    marginTop: 18,
  },

  /* ── 말머리 칩 ── */
  tag: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 10,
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
    fontFamily: FONT.kr,
    fontSize: 16,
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
    backgroundColor: '#F1EEFF',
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
    color: MK.danger,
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
    height: 44,
    backgroundColor: MIN_BG,
    borderRadius: 22,
    borderWidth: 1.5,
    borderColor: '#E4DFF5',
    paddingHorizontal: 16,
    fontSize: 14,
    color: MIN_INK,
  },
  inputSend: {
    backgroundColor: MK.primary,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 18,
    alignItems: 'center' as const,
    minWidth: 52,
  },
  inputSendText: {
    fontFamily: FONT.kr,
    fontSize: 14,
    color: '#FFFFFF',
  },
  inputSendDisabled: { opacity: 0.4 },

  /* ── 익명 토글 (고민 전용) ── */
  anonToggle: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 14,
    backgroundColor: MK.primary,
  },
  anonToggleOff: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: MIN_LINE,
  },
  anonToggleText: {
    fontFamily: FONT.kr,
    fontSize: 12,
    color: '#FFFFFF',
  },
  anonToggleTextOff: {
    color: MIN_SUB,
  },

  /* ── 별점 (독후감 전용) ── */
  stars: { fontSize: 20, color: '#F2B700', letterSpacing: 1 },
  starsEmpty: { color: '#E0E0E0' },
});
