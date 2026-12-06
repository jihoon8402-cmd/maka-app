// 글쓰기 화면 공유 스타일 — 2026-12 파스텔 리뉴얼
// 자유 이야기 · 독후감 · 상식·꿀팁 · 게임 소식 글쓰기가 모두 같이 써요.
import { StyleSheet } from 'react-native';
import { MK, FONT, SHADOW } from '../theme/arcade';

export const writeStyles = StyleSheet.create({
  root: { flex: 1, backgroundColor: MK.bg },
  safe: { flex: 1, backgroundColor: 'transparent' },
  kav: { flex: 1 },

  /* 헤더: 취소 | 제목 | 올리기 */
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8,
    backgroundColor: 'rgba(255,255,255,0.88)',
    borderBottomWidth: 1, borderBottomColor: 'rgba(75,63,140,0.08)',
    paddingHorizontal: 12, paddingVertical: 10,
  },
  cancelBtn: { minWidth: 52, height: 40, justifyContent: 'center' },
  cancelText: { fontSize: 14, fontWeight: '700', color: MK.sub },
  backBox: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#F1EEFF', alignItems: 'center', justifyContent: 'center' },
  backIcon: { fontSize: 28, lineHeight: 30, marginTop: -2, color: MK.primary },
  headerTitle: { flex: 1, textAlign: 'center', fontFamily: FONT.kr, fontSize: 19, color: MK.ink },
  submitBtn: {
    backgroundColor: MK.pink, paddingHorizontal: 16, height: 38, borderRadius: 19,
    minWidth: 64, alignItems: 'center', justifyContent: 'center',
    shadowColor: '#FF6B8A', shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.3, shadowRadius: 6, elevation: 3,
  },
  submitBtnDisabled: { opacity: 0.5 },
  submitText: { fontFamily: FONT.kr, fontSize: 15, color: '#fff' },

  scroll: { margin: 14, padding: 18, gap: 20, borderRadius: 22, backgroundColor: '#FFFFFF', ...SHADOW },

  errorBox: { backgroundColor: '#FFF0F2', borderRadius: 12, borderWidth: 1.5, borderColor: '#F7A8B5', padding: 12 },
  errorText: { fontSize: 13, fontWeight: '700', color: MK.danger },

  field: { gap: 8 },
  label: { fontFamily: FONT.kr, fontSize: 15, color: MK.ink },
  required: { color: MK.danger },
  req: { color: MK.danger },
  optional: { fontSize: 12, fontWeight: '600', color: MK.faint },
  opt: { fontSize: 12, fontWeight: '600', color: MK.faint },

  /* 익명 토글 */
  toggleRow: { flexDirection: 'row', gap: 10 },
  toggleBtn: { flex: 1, paddingVertical: 11, borderRadius: 14, borderWidth: 1.5, borderColor: '#DCD5F2', alignItems: 'center', backgroundColor: '#fff' },
  toggleBtnActive: { backgroundColor: MK.primary, borderColor: MK.primary },
  toggleText: { fontSize: 13, fontWeight: '700', color: MK.primary },
  toggleTextActive: { color: '#fff' },

  /* 카테고리 칩 */
  catRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  catChip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 18, borderWidth: 1.5, borderColor: '#DCD5F2', backgroundColor: '#fff' },
  catChipActive: { backgroundColor: MK.primary, borderColor: MK.primary },
  catChipText: { fontSize: 13, fontWeight: '700', color: MK.primary },
  catChipTextActive: { color: '#fff' },

  /* 입력 */
  input: {
    height: 50, backgroundColor: '#FAF9FF', borderRadius: 14, borderWidth: 1.5, borderColor: '#E4DFF5',
    paddingHorizontal: 14, fontSize: 15, fontWeight: '600', color: MK.ink,
  },
  textarea: {
    minHeight: 180, backgroundColor: '#FAF9FF', borderRadius: 14, borderWidth: 1.5, borderColor: '#E4DFF5',
    paddingHorizontal: 14, paddingVertical: 12, fontSize: 15, color: MK.ink, lineHeight: 23,
  },
  counter: { fontSize: 11, fontWeight: '600', color: MK.faint, textAlign: 'right' },

  /* 별점 (독후감) */
  starRow: { flexDirection: 'row', gap: 6 },
  starBtn: { padding: 2, fontSize: 28 },

  /* 선택 상자 (게임 고르기) */
  picker: {
    height: 50, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: '#FAF9FF', borderRadius: 14, borderWidth: 1.5, borderColor: '#E4DFF5', paddingHorizontal: 14,
  },
  pickerText: { fontSize: 15, fontWeight: '600', color: MK.ink },
  pickerPlaceholder: { color: MK.faint },
  pickerArrow: { fontSize: 14, color: MK.faint },

  modalOverlay: { flex: 1, backgroundColor: 'rgba(30,20,60,0.45)', justifyContent: 'center', padding: 24 },
  modalBox: { backgroundColor: '#fff', borderRadius: 22, padding: 18, gap: 2, maxHeight: '75%' },
  modalTitle: { fontFamily: FONT.kr, fontSize: 18, color: MK.ink, marginBottom: 8 },
  modalDivider: { height: 1, backgroundColor: MK.line, marginVertical: 6 },
  modalOption: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 12, paddingHorizontal: 10, borderRadius: 12 },
  modalOptionActive: { backgroundColor: '#F1EEFF' },
  modalOptionText: { fontSize: 15, fontWeight: '600', color: MK.ink },
  modalOptionTextActive: { color: MK.primary, fontWeight: '800' },
  modalCheck: { fontSize: 15, fontWeight: '800', color: MK.primary },
});
