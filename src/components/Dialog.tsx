// 앱 전체에서 쓰는 확인 창 / 아래 메뉴 (안드로이드 기본 팝업 대신)
// appAlert('글 삭제', '정말 지울까요?', [{ text: '취소', style: 'cancel' }, { text: '삭제', style: 'destructive', onPress }])
// appAlert(..., { sheet: true })  → 아래에서 올라오는 메뉴. 버튼이 3개 넘으면 자동으로 메뉴 모양
import React, { useEffect, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export type DialogButton = { text: string; style?: 'default' | 'cancel' | 'destructive'; onPress?: () => void };
type Req = { title: string; message?: string; buttons: DialogButton[]; sheet: boolean };

let listener: ((r: Req) => void) | null = null;

export function appAlert(title: string, message?: string, buttons?: DialogButton[], opts?: { sheet?: boolean }) {
  const btns = buttons && buttons.length ? buttons : [{ text: '확인' }];
  const main = btns.filter(b => b.style !== 'cancel').length;
  listener?.({ title, message: message || undefined, buttons: btns, sheet: !!opts?.sheet || main >= 3 });
}

const INK = '#2D2550', SUB = '#5E5780', PRIMARY = '#4B3F8C', DANGER = '#D93A4A', SOFT = '#F4F1FF';

export function DialogHost() {
  const insets = useSafeAreaInsets();
  const [req, setReq] = useState<Req | null>(null);

  useEffect(() => {
    listener = r => setReq(r);
    return () => { listener = null; };
  }, []);

  const close = (b?: DialogButton) => {
    setReq(null);
    // 창이 닫힌 뒤에 동작 (다음 창이 바로 이어서 뜰 수 있게)
    if (b?.onPress) setTimeout(b.onPress, 60);
  };
  const cancelBtn = req?.buttons.find(b => b.style === 'cancel');

  if (!req) return null;

  if (req.sheet) {
    const main = req.buttons.filter(b => b.style !== 'cancel');
    return (
      <Modal transparent visible animationType="slide" statusBarTranslucent onRequestClose={() => close(cancelBtn)}>
        <Pressable style={s.dim} onPress={() => close(cancelBtn)} />
        <View style={[s.sheet, { paddingBottom: insets.bottom + 14 }]}>
          <View style={s.grab} />
          {!!req.title && <Text style={s.sheetTitle}>{req.title}</Text>}
          {!!req.message && <Text style={s.sheetMsg}>{req.message}</Text>}
          <View style={s.sheetList}>
            {main.map((b, i) => (
              <TouchableOpacity key={i} style={[s.sheetRow, i > 0 && s.sheetLine]} onPress={() => close(b)} activeOpacity={0.6}>
                <Text style={[s.sheetText, b.style === 'destructive' && { color: DANGER }]}>{b.text}</Text>
              </TouchableOpacity>
            ))}
          </View>
          <TouchableOpacity style={s.sheetCancel} onPress={() => close(cancelBtn)} activeOpacity={0.7}>
            <Text style={s.sheetCancelText}>{cancelBtn?.text ?? '닫기'}</Text>
          </TouchableOpacity>
        </View>
      </Modal>
    );
  }

  return (
    <Modal transparent visible animationType="fade" statusBarTranslucent onRequestClose={() => close(cancelBtn)}>
      <Pressable style={[s.dim, s.center]} onPress={() => cancelBtn && close(cancelBtn)}>
        <Pressable style={s.card} onPress={() => {}}>
          {!!req.title && <Text style={s.title}>{req.title}</Text>}
          {!!req.message && <Text style={s.msg}>{req.message}</Text>}
          <View style={s.row}>
            {req.buttons.map((b, i) => {
              const cancel = b.style === 'cancel';
              const danger = b.style === 'destructive';
              return (
                <TouchableOpacity key={i} onPress={() => close(b)} activeOpacity={0.8}
                  style={[s.btn, { backgroundColor: cancel ? SOFT : danger ? DANGER : PRIMARY }]}>
                  <Text style={[s.btnText, { color: cancel ? INK : '#FFFFFF' }]}>{b.text}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const s = StyleSheet.create({
  dim: { flex: 1, backgroundColor: 'rgba(20,14,50,0.45)' },
  center: { alignItems: 'center', justifyContent: 'center', padding: 28 },
  card: { width: '100%', maxWidth: 340, backgroundColor: '#FFFFFF', borderRadius: 24, padding: 22, gap: 10 },
  title: { fontSize: 18, fontWeight: '800', color: INK },
  msg: { fontSize: 15, lineHeight: 22, color: SUB },
  row: { flexDirection: 'row', gap: 8, marginTop: 10 },
  btn: { flex: 1, height: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  btnText: { fontSize: 15, fontWeight: '800' },

  sheet: { position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: '#FFFFFF', borderTopLeftRadius: 26, borderTopRightRadius: 26, paddingHorizontal: 18, paddingTop: 10 },
  grab: { alignSelf: 'center', width: 40, height: 5, borderRadius: 3, backgroundColor: '#E2DDF2', marginBottom: 12 },
  sheetTitle: { fontSize: 16, fontWeight: '800', color: INK, textAlign: 'center' },
  sheetMsg: { fontSize: 13.5, color: SUB, textAlign: 'center', marginTop: 4 },
  sheetList: { marginTop: 12, backgroundColor: SOFT, borderRadius: 18, overflow: 'hidden' },
  sheetRow: { height: 56, alignItems: 'center', justifyContent: 'center' },
  sheetLine: { borderTopWidth: 1, borderTopColor: '#E7E2F5' },
  sheetText: { fontSize: 16, fontWeight: '700', color: INK },
  sheetCancel: { height: 54, marginTop: 10, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFFFFF', borderWidth: 1.5, borderColor: '#E7E2F5' },
  sheetCancelText: { fontSize: 16, fontWeight: '800', color: SUB },
});
