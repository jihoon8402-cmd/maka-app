// 관리자 — 토론 주제 확인 (is_admin 계정만. 서버도 관리자만 쓰기 허용)
import React, { useCallback, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { DebateTopic, adminApprove, adminDelete, adminList, adminSave, formatRange, nextDebateRanges } from '../services/debate';
import { kstToday } from '../services/balance';
import { fetchMyProfile } from '../services/profile';
import { toast } from '../components/Toast';
import { appAlert } from '../components/Dialog';
import { KeyboardScrollView } from '../components/KeyboardView';

const INK = '#1F1B33', FAINT = '#8A84A8', TEAL = '#134B5F';
type Draft = { id?: string; start_date: string; end_date: string; topic: string; description: string };

export function AdminTabs({ active }: { active: 'line' | 'balance' | 'debate' | 'manga' | 'game' }) {
  const navigation = useNavigation<any>();
  const TABS = [
    { k: 'line' as const, label: '한 줄·퀴즈', route: 'LineAdmin' },
    { k: 'balance' as const, label: '밸런스', route: 'BalanceAdmin' },
    { k: 'debate' as const, label: '토론', route: 'DebateAdmin' },
    { k: 'manga' as const, label: '만화', route: 'MangaUpload' },
    { k: 'game' as const, label: '게임 소식', route: 'GameNewsPaste' },
  ];
  return (
    <KeyboardScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0 }} contentContainerStyle={{ gap: 6, paddingHorizontal: 18, paddingBottom: 6 }}>
      {TABS.map(t => {
        const on = t.k === active;
        return (
          <TouchableOpacity
            key={t.k}
            onPress={() => { if (!on) navigation.replace(t.route); }}
            style={{ paddingHorizontal: 14, paddingVertical: 8, borderRadius: 16, backgroundColor: on ? INK : '#F4F2FA' }}
          >
            <Text style={{ fontSize: 13.5, fontWeight: '800', color: on ? '#fff' : '#5E5780' }}>{t.label}</Text>
          </TouchableOpacity>
        );
      })}
    </KeyboardScrollView>
  );
}

export default function DebateAdminScreen() {
  const navigation = useNavigation();
  const [allowed, setAllowed] = useState<boolean | null>(null);
  const [list, setList] = useState<DebateTopic[]>([]);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    const me = await fetchMyProfile();
    setAllowed(!!me?.is_admin);
    if (me?.is_admin) setList(await adminList());
  }, []);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  function openNew() {
    const used = new Set(list.map(t => t.start_date));
    const r = nextDebateRanges(12).find(x => !used.has(x.start)) ?? nextDebateRanges(1)[0];
    setDraft({ start_date: r.start, end_date: r.end, topic: '', description: '' });
  }

  async function save() {
    if (!draft) return;
    const topic = draft.topic.trim();
    if (topic.length < 4) { toast('주제는 4글자 이상 써 주세요.', 'error'); return; }
    setSaving(true);
    try {
      await adminSave({ ...draft, topic });
      setDraft(null); load();
    } catch (e: any) {
      const m = String(e?.message ?? '');
      toast(m.includes('duplicate') ? '그 날짜에 이미 토론이 있어요.'
        : m.includes('topic') ? '주제는 4~80글자로 써 주세요.'
        : m.includes('description') ? '설명은 200글자까지 쓸 수 있어요.'
        : m.includes('row-level security') ? '관리자 권한이 없어요.'
        : '저장하지 못했어요. 잠시 후 다시 해 주세요.', 'error');
    }
    setSaving(false);
  }

  async function approve(t: DebateTopic) {
    try { await adminApprove(t.id); load(); } catch (e: any) { toast('처리하지 못했어요. 잠시 후 다시 해 주세요', 'error'); }
  }

  function remove(t: DebateTopic) {
    appAlert('토론 삭제', `"${t.topic}"을 지울까요? 글과 댓글도 함께 지워져요.`, [
      { text: '취소', style: 'cancel' },
      { text: '삭제', style: 'destructive', onPress: async () => { await adminDelete(t.id); load(); } },
    ]);
  }

  if (allowed === false) {
    return (
      <SafeAreaView style={[st.root, { alignItems: 'center', justifyContent: 'center' }]}>
        <Text style={{ fontSize: 15, color: FAINT }}>관리자만 볼 수 있는 화면이에요</Text>
      </SafeAreaView>
    );
  }

  const today = kstToday();

  if (draft) {
    const used = new Set(list.filter(t => t.id !== draft.id).map(t => t.start_date));
    // "오늘부터 이틀"은 테스트용
    const ranges = [{ start: today, end: nextDay(today) }, ...nextDebateRanges(8)];
    if (!ranges.some(r => r.start === draft.start_date)) ranges.push({ start: draft.start_date, end: draft.end_date });
    const uniq = ranges.filter((r, i) => ranges.findIndex(x => x.start === r.start) === i && !used.has(r.start) && r.start >= today)
      .sort((a, b) => a.start.localeCompare(b.start));
    return (
      <View style={st.root}>
        <SafeAreaView style={{ flex: 1 }} edges={['top', 'bottom']}>
          <View style={st.header}>
            <TouchableOpacity onPress={() => setDraft(null)} style={st.back} accessibilityLabel="뒤로"><Text style={st.backIcon}>‹</Text></TouchableOpacity>
            <Text style={st.headerTitle}>{draft.id ? '토론 수정' : '토론 추가'}</Text>
          </View>
          <KeyboardScrollView contentContainerStyle={{ padding: 18, gap: 8, paddingBottom: 60 }} keyboardShouldPersistTaps="handled">
            <Text style={st.label}>기간 고르기 (수~목 · 토~일)</Text>
            <View style={st.chips}>
              {uniq.map(r => {
                const on = draft.start_date === r.start;
                return (
                  <TouchableOpacity key={r.start} onPress={() => setDraft({ ...draft, start_date: r.start, end_date: r.end })} style={[st.chip, on && st.chipOn]}>
                    <Text style={[st.chipText, on && { color: '#fff' }]}>{r.start === today ? `오늘부터 · ${formatRange(r.start, r.end)}` : formatRange(r.start, r.end)}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>
            <Text style={st.note}>"오늘부터"는 테스트용이에요. 확인하면 바로 열려요.</Text>

            <Text style={st.label}>주제 (4~80자, 찬반으로 나뉘게)</Text>
            <TextInput style={st.input} value={draft.topic} maxLength={80} onChangeText={t => setDraft({ ...draft, topic: t })} placeholder="수업 시간에 스마트폰을 완전히 금지해야 할까?" placeholderTextColor="#A9A4C2" />
            <Text style={st.label}>설명 (선택, 200자까지)</Text>
            <TextInput style={[st.input, { height: 96, paddingTop: 12, textAlignVertical: 'top' }]} multiline value={draft.description} maxLength={200} onChangeText={t => setDraft({ ...draft, description: t })} placeholder="왜 이 주제인지, 생각해 볼 점" placeholderTextColor="#A9A4C2" />

            <View style={[st.actions, { marginTop: 14 }]}>
              <TouchableOpacity style={[st.btn, { height: 48, paddingHorizontal: 20 }]} onPress={() => setDraft(null)}><Text style={st.btnText}>취소</Text></TouchableOpacity>
              <TouchableOpacity style={[st.btn, { backgroundColor: TEAL, height: 48, flex: 1 }]} onPress={save} disabled={saving}>
                {saving ? <ActivityIndicator color="#fff" size="small" /> : <Text style={[st.btnText, { color: '#fff' }]}>저장 (확인 대기)</Text>}
              </TouchableOpacity>
            </View>
          </KeyboardScrollView>
        </SafeAreaView>
      </View>
    );
  }

  return (
    <View style={st.root}>
      <SafeAreaView style={{ flex: 1 }} edges={['top', 'bottom']}>
        <View style={st.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={st.back} accessibilityLabel="뒤로"><Text style={st.backIcon}>‹</Text></TouchableOpacity>
          <Text style={st.headerTitle}>주간 확인 (관리자)</Text>
        </View>
        <AdminTabs active="debate" />

        {allowed === null ? <ActivityIndicator color={TEAL} style={{ marginTop: 40 }} /> : (
          <KeyboardScrollView contentContainerStyle={{ padding: 18, gap: 12, paddingBottom: 40 }}>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <View style={[st.bigBtn, { backgroundColor: '#ECE9F5', flex: 1 }]}><Text style={[st.bigBtnText, { color: FAINT }]}>AI로 만들기 (다음 단계)</Text></View>
              <TouchableOpacity style={[st.bigBtn, { backgroundColor: TEAL, paddingHorizontal: 18 }]} onPress={openNew}><Text style={st.bigBtnText}>+ 직접 추가</Text></TouchableOpacity>
            </View>
            <Text style={st.note}>토론은 수~목, 토~일 이틀씩 열려요. "확인"한 주제만 시작일 0시에 공개돼요. 정치 · 종교 · 외모 · 성적처럼 싸움 날 주제는 피해 주세요.</Text>

            {list.length === 0 && <Text style={st.note}>아직 토론이 없어요. "직접 추가"로 첫 주제를 만들어 보세요.</Text>}
            {list.map(t => {
              const past = t.end_date < today;
              const ok = t.status === 'approved';
              return (
                <View key={t.id} style={[st.item, past && { opacity: 0.55 }]}>
                  <View style={st.rowBetween}>
                    <Text style={st.date}>{formatRange(t.start_date, t.end_date)}{t.start_date <= today && today <= t.end_date ? ' · 진행 중' : ''}</Text>
                    <Text style={[st.status, { backgroundColor: ok ? '#BFE8CF' : '#FFE08A' }]}>{ok ? '확인 완료' : '확인 대기'}</Text>
                  </View>
                  <Text style={st.q}>{t.topic}</Text>
                  {!!t.description && <Text style={st.note}>{t.description}</Text>}
                  {!past && (
                    <View style={st.actions}>
                      <TouchableOpacity style={st.btn} onPress={() => setDraft({ id: t.id, start_date: t.start_date, end_date: t.end_date, topic: t.topic, description: t.description ?? '' })}><Text style={st.btnText}>수정</Text></TouchableOpacity>
                      <TouchableOpacity style={[st.btn, { backgroundColor: '#FFF0F2' }]} onPress={() => remove(t)}><Text style={[st.btnText, { color: '#D93A4A' }]}>삭제</Text></TouchableOpacity>
                      {!ok && <TouchableOpacity style={[st.btn, { backgroundColor: TEAL }]} onPress={() => approve(t)}><Text style={[st.btnText, { color: '#fff' }]}>확인</Text></TouchableOpacity>}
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

function nextDay(d: string) {
  const t = new Date(d + 'T00:00:00Z');
  t.setUTCDate(t.getUTCDate() + 1);
  return t.toISOString().slice(0, 10);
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
  date: { fontSize: 12.5, fontWeight: '700', color: FAINT, flex: 1 },
  status: { fontSize: 11, fontWeight: '800', color: INK, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6, overflow: 'hidden' },
  q: { fontSize: 15.5, fontWeight: '800', color: INK },
  actions: { flexDirection: 'row', gap: 8, justifyContent: 'flex-end' },
  btn: { height: 38, paddingHorizontal: 14, borderRadius: 10, backgroundColor: '#F4F2FA', alignItems: 'center', justifyContent: 'center' },
  btnText: { fontSize: 13.5, fontWeight: '800', color: INK },
  label: { fontSize: 13, fontWeight: '800', color: '#3A3552', marginTop: 10 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { paddingHorizontal: 12, paddingVertical: 9, borderRadius: 12, backgroundColor: '#F4F2FA' },
  chipOn: { backgroundColor: TEAL },
  chipText: { fontSize: 13.5, fontWeight: '700', color: '#3A3552' },
  input: { height: 48, borderRadius: 12, backgroundColor: '#F4F2FA', paddingHorizontal: 14, fontSize: 15, color: INK },
});
