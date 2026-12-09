// 관리자 — 밸런스 게임 질문 확인 (is_admin 계정만. 서버도 관리자만 쓰기 허용)
import React, { useCallback, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { BalanceQuestion, adminApprove, adminDelete, adminList, adminSave, formatQDate, kstToday, nextBalanceDates } from '../services/balance';
import { fetchMyProfile } from '../services/profile';
import { AdminTabs } from './DebateAdminScreen';
import { toast } from '../components/Toast';
import { appAlert } from '../components/Dialog';
import { KeyboardScrollView } from '../components/KeyboardView';

const INK = '#1F1B33', FAINT = '#8A84A8', PURPLE = '#4B3F8C', DEEP = '#2E2660';
type Draft = { id?: string; publish_date: string; question: string; option_a: string; option_b: string };

export default function BalanceAdminScreen() {
  const navigation = useNavigation();
  const [allowed, setAllowed] = useState<boolean | null>(null);
  const [list, setList] = useState<BalanceQuestion[]>([]);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    const me = await fetchMyProfile();
    setAllowed(!!me?.is_admin);
    if (me?.is_admin) setList(await adminList());
  }, []);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  function openNew() {
    const used = new Set(list.map(q => q.publish_date));
    const date = nextBalanceDates(12).find(d => !used.has(d)) ?? nextBalanceDates(1)[0];
    setDraft({ publish_date: date, question: '', option_a: '', option_b: '' });
  }

  async function save() {
    if (!draft) return;
    if (!draft.question.trim() || !draft.option_a.trim() || !draft.option_b.trim()) { toast('질문과 A, B를 모두 써 주세요.', 'error'); return; }
    if (draft.question.trim().length < 2) { toast('질문은 2글자 이상 써 주세요.', 'error'); return; }
    setSaving(true);
    const { error } = await adminSave({ ...draft, question: draft.question.trim(), option_a: draft.option_a.trim(), option_b: draft.option_b.trim() });
    setSaving(false);
    if (error) {
      const m = error.message;
      toast(m.includes('duplicate') ? '그 날짜에 이미 질문이 있어요.'
        : m.includes('question_check') ? '질문은 2~80글자로 써 주세요.'
        : m.includes('option_') ? 'A, B는 1~40글자로 써 주세요.'
        : m.includes('row-level security') ? '관리자 권한이 없어요.'
        : '저장하지 못했어요. 잠시 후 다시 해 주세요.', 'error');
      return;
    }
    setDraft(null); load();
  }

  async function approve(q: BalanceQuestion) {
    const { error } = await adminApprove(q.id);
    if (error) toast('처리하지 못했어요. 잠시 후 다시 해 주세요', 'error'); else load();
  }

  function remove(q: BalanceQuestion) {
    appAlert('질문 삭제', `"${q.question}"을 지울까요? 투표와 이유도 함께 지워져요.`, [
      { text: '취소', style: 'cancel' },
      { text: '삭제', style: 'destructive', onPress: async () => { await adminDelete(q.id); load(); } },
    ]);
  }

  if (allowed === false) {
    return (
      <SafeAreaView style={[st.root, { alignItems: 'center', justifyContent: 'center' }]}>
        <Text style={{ fontSize: 15, color: FAINT }}>관리자만 볼 수 있는 화면이에요</Text>
      </SafeAreaView>
    );
  }

  if (draft) {
    const used = new Set(list.filter(q => q.id !== draft.id).map(q => q.publish_date));
    const today = kstToday();
    const dates = Array.from(new Set([today, ...nextBalanceDates(9), draft.publish_date])).filter(d => !used.has(d) && d >= today).sort();
    return (
      <View style={st.root}>
        <SafeAreaView style={{ flex: 1 }} edges={['top', 'bottom']}>
          <View style={st.header}>
            <TouchableOpacity onPress={() => setDraft(null)} style={st.back} accessibilityLabel="뒤로"><Text style={st.backIcon}>‹</Text></TouchableOpacity>
            <Text style={st.headerTitle}>{draft.id ? '질문 수정' : '질문 추가'}</Text>
          </View>
          <KeyboardScrollView contentContainerStyle={{ padding: 18, gap: 8, paddingBottom: 60 }} keyboardShouldPersistTaps="handled">
            <Text style={st.label}>날짜 고르기 (월 · 화 · 금)</Text>
            <View style={st.chips}>
              {dates.map(d => {
                const on = draft.publish_date === d;
                return (
                  <TouchableOpacity key={d} onPress={() => setDraft({ ...draft, publish_date: d })} style={[st.chip, on && st.chipOn]}>
                    <Text style={[st.chipText, on && { color: '#fff' }]}>{d === today ? `오늘 · ${formatQDate(d)}` : formatQDate(d)}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>
            <Text style={st.note}>"오늘"은 테스트용이에요. 확인하면 바로 홈에 나와요.</Text>

            <Text style={st.label}>질문 (2~80자)</Text>
            <TextInput style={st.input} value={draft.question} maxLength={80} onChangeText={t => setDraft({ ...draft, question: t })} placeholder="평생 하나만 할 수 있다면?" placeholderTextColor="#A9A4C2" />
            <Text style={st.label}>A (40자까지)</Text>
            <TextInput style={st.input} value={draft.option_a} maxLength={40} onChangeText={t => setDraft({ ...draft, option_a: t })} placeholder="평생 여름방학만" placeholderTextColor="#A9A4C2" />
            <Text style={st.label}>B (40자까지)</Text>
            <TextInput style={st.input} value={draft.option_b} maxLength={40} onChangeText={t => setDraft({ ...draft, option_b: t })} placeholder="평생 겨울방학만" placeholderTextColor="#A9A4C2" />

            <View style={[st.actions, { marginTop: 14 }]}>
              <TouchableOpacity style={[st.btn, { height: 48, paddingHorizontal: 20 }]} onPress={() => setDraft(null)}><Text style={st.btnText}>취소</Text></TouchableOpacity>
              <TouchableOpacity style={[st.btn, { backgroundColor: PURPLE, height: 48, flex: 1 }]} onPress={save} disabled={saving}>
                {saving ? <ActivityIndicator color="#fff" size="small" /> : <Text style={[st.btnText, { color: '#fff' }]}>저장 (확인 대기)</Text>}
              </TouchableOpacity>
            </View>
          </KeyboardScrollView>
        </SafeAreaView>
      </View>
    );
  }

  const today = kstToday();
  return (
    <View style={st.root}>
      <SafeAreaView style={{ flex: 1 }} edges={['top', 'bottom']}>
        <View style={st.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={st.back} accessibilityLabel="뒤로"><Text style={st.backIcon}>‹</Text></TouchableOpacity>
          <Text style={st.headerTitle}>주간 확인 (관리자)</Text>
        </View>
        <AdminTabs active="balance" />

        {allowed === null ? <ActivityIndicator color={PURPLE} style={{ marginTop: 40 }} /> : (
          <KeyboardScrollView contentContainerStyle={{ padding: 18, gap: 12, paddingBottom: 40 }}>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <View style={[st.bigBtn, { backgroundColor: '#ECE9F5', flex: 1 }]}><Text style={[st.bigBtnText, { color: FAINT }]}>AI로 만들기 (다음 단계)</Text></View>
              <TouchableOpacity style={[st.bigBtn, { backgroundColor: DEEP, paddingHorizontal: 18 }]} onPress={openNew}><Text style={st.bigBtnText}>+ 직접 추가</Text></TouchableOpacity>
            </View>
            <Text style={st.note}>밸런스는 월 · 화 · 금에 올라가요. "확인"한 질문만 그날 0시에 공개돼요. 정치 · 종교 · 외모 · 성적처럼 싸움 날 주제는 피해 주세요.</Text>

            {list.length === 0 && <Text style={st.note}>아직 질문이 없어요. "직접 추가"로 첫 질문을 만들어 보세요.</Text>}
            {list.map(q => {
              const past = q.publish_date < today;
              const ok = q.status === 'approved';
              return (
                <View key={q.id} style={[st.item, past && { opacity: 0.55 }]}>
                  <View style={st.rowBetween}>
                    <Text style={st.date}>{formatQDate(q.publish_date)}{q.publish_date === today ? ' · 오늘' : ''}</Text>
                    <Text style={[st.status, { backgroundColor: ok ? '#BFE8CF' : '#FFE08A' }]}>{ok ? '확인 완료' : '확인 대기'}</Text>
                  </View>
                  <Text style={st.q}>{q.question}</Text>
                  <View style={{ flexDirection: 'row', gap: 6 }}>
                    <Text style={[st.opt, { backgroundColor: '#F4F2FA' }]}>A · {q.option_a}</Text>
                    <Text style={[st.opt, { backgroundColor: '#FFE3EA' }]}>B · {q.option_b}</Text>
                  </View>
                  {!past && (
                    <View style={st.actions}>
                      <TouchableOpacity style={st.btn} onPress={() => setDraft({ id: q.id, publish_date: q.publish_date, question: q.question, option_a: q.option_a, option_b: q.option_b })}><Text style={st.btnText}>수정</Text></TouchableOpacity>
                      <TouchableOpacity style={[st.btn, { backgroundColor: '#FFF0F2' }]} onPress={() => remove(q)}><Text style={[st.btnText, { color: '#D93A4A' }]}>삭제</Text></TouchableOpacity>
                      {!ok && <TouchableOpacity style={[st.btn, { backgroundColor: PURPLE }]} onPress={() => approve(q)}><Text style={[st.btnText, { color: '#fff' }]}>확인</Text></TouchableOpacity>}
                    </View>
                  )}
                </View>
              );
            })}
          </KeyboardScrollView>
        )}
      </SafeAreaView>

    </View>
  );
}

const st = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#FFFFFF' },
  header: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 6 },
  back: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  backIcon: { fontSize: 32, lineHeight: 34, marginTop: -3, color: INK },
  headerTitle: { fontSize: 18, fontWeight: '800', color: INK },
  bigBtn: { height: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  bigBtnText: { fontSize: 14, fontWeight: '800', color: '#FFFFFF' },
  note: { fontSize: 12.5, color: FAINT, lineHeight: 19 },
  item: { gap: 10, padding: 16, borderRadius: 16, borderWidth: 1.5, borderColor: '#EFEDF5' },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  date: { fontSize: 12.5, fontWeight: '700', color: FAINT },
  status: { fontSize: 11, fontWeight: '800', color: INK, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6, overflow: 'hidden' },
  q: { fontSize: 15.5, fontWeight: '800', color: INK },
  opt: { flex: 1, fontSize: 13, color: '#3A3552', paddingHorizontal: 10, paddingVertical: 8, borderRadius: 10, overflow: 'hidden' },
  actions: { flexDirection: 'row', gap: 8, justifyContent: 'flex-end' },
  btn: { height: 38, paddingHorizontal: 14, borderRadius: 10, backgroundColor: '#F4F2FA', alignItems: 'center', justifyContent: 'center' },
  btnText: { fontSize: 13.5, fontWeight: '800', color: INK },
  sheet: { backgroundColor: '#fff', borderRadius: 22, padding: 20, gap: 6 },
  sheetTitle: { fontSize: 18, fontWeight: '800', color: INK, marginBottom: 6 },
  label: { fontSize: 13, fontWeight: '800', color: '#3A3552', marginTop: 10 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { paddingHorizontal: 12, paddingVertical: 9, borderRadius: 12, backgroundColor: '#F4F2FA' },
  chipOn: { backgroundColor: PURPLE },
  chipText: { fontSize: 13.5, fontWeight: '700', color: '#3A3552' },
  input: { height: 48, borderRadius: 12, backgroundColor: '#F4F2FA', paddingHorizontal: 14, fontSize: 15, color: INK },
});
