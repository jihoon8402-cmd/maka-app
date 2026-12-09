// 관리자 — 이달의 책 정하기
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { toast } from '../components/Toast';
import { KeyboardScrollView } from '../components/KeyboardView';
import { BookMonth, fetchBookMonth, saveBookMonth, thisMonth } from '../services/bookMonth';

const INK = '#1F1B33', FAINT = '#8A84A8', G = '#1E6B45';
function addMonth(m: string, n: number) { const [y, mm] = m.split('-').map(Number); const d = new Date(Date.UTC(y, mm - 1 + n, 1)); return d.toISOString().slice(0, 7); }

export default function BookMonthAdminScreen() {
  const navigation = useNavigation();
  const [month, setMonth] = useState(thisMonth());
  const [b, setB] = useState<BookMonth>({ month: thisMonth(), title: '', author: '', intro: '' });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setLoading(true);
    fetchBookMonth(month).then(r => { setB(r ?? { month, title: '', author: '', intro: '' }); setLoading(false); });
  }, [month]);

  async function save() {
    if (!b.title.trim()) { toast('책 제목을 써 주세요', 'error'); return; }
    setSaving(true);
    try { await saveBookMonth({ month, title: b.title.trim(), author: (b.author ?? '').trim() || null, intro: (b.intro ?? '').trim() || null }); toast('이달의 책을 정했어요'); navigation.goBack(); }
    catch { toast('저장하지 못했어요 (관리자만 가능)', 'error'); }
    setSaving(false);
  }

  return (
    <View style={{ flex: 1, backgroundColor: '#fff' }}>
      <SafeAreaView style={{ flex: 1 }} edges={['top', 'bottom']}>
        <View style={st.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={st.back}><Text style={st.backIcon}>‹</Text></TouchableOpacity>
          <Text style={st.title}>이달의 책 정하기</Text>
        </View>
        <KeyboardScrollView contentContainerStyle={{ padding: 20, gap: 10 }}>
          <View style={st.monthRow}>
            <TouchableOpacity onPress={() => setMonth(addMonth(month, -1))} style={st.arrow}><Text style={st.arrowText}>‹</Text></TouchableOpacity>
            <Text style={st.month}>{Number(month.slice(0, 4))}년 {Number(month.slice(5))}월</Text>
            <TouchableOpacity onPress={() => setMonth(addMonth(month, 1))} style={st.arrow}><Text style={st.arrowText}>›</Text></TouchableOpacity>
          </View>
          {loading ? <ActivityIndicator color={G} /> : (
            <>
              <Text style={st.label}>책 제목</Text>
              <TextInput style={st.input} value={b.title} onChangeText={t => setB({ ...b, title: t })} maxLength={60} placeholder="예) 어린 왕자" placeholderTextColor="#A9A4C2" />
              <Text style={st.label}>지은이 (선택)</Text>
              <TextInput style={st.input} value={b.author ?? ''} onChangeText={t => setB({ ...b, author: t })} maxLength={40} placeholderTextColor="#A9A4C2" />
              <Text style={st.label}>한 줄 소개 (선택, 120자)</Text>
              <TextInput style={[st.input, { height: 88, paddingTop: 12, textAlignVertical: 'top' }]} multiline value={b.intro ?? ''} onChangeText={t => setB({ ...b, intro: t })} maxLength={120} placeholderTextColor="#A9A4C2" />
              <Text style={st.note}>이 책 제목으로 독후감을 쓰면 +5P를 더 받아요. 띄어쓰기가 달라도 같은 책으로 쳐요.</Text>
              <TouchableOpacity style={st.btn} onPress={save} disabled={saving}>
                {saving ? <ActivityIndicator color="#fff" /> : <Text style={st.btnText}>저장</Text>}
              </TouchableOpacity>
            </>
          )}
        </KeyboardScrollView>
      </SafeAreaView>
    </View>
  );
}

const st = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: '#EFEDF5' },
  back: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  backIcon: { fontSize: 32, lineHeight: 34, marginTop: -3, color: INK },
  title: { fontSize: 17, fontWeight: '800', color: INK },
  monthRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: '#EAF7F0', borderRadius: 16, padding: 10 },
  arrow: { width: 38, height: 38, borderRadius: 10, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  arrowText: { fontSize: 20, fontWeight: '800', color: G },
  month: { fontSize: 16, fontWeight: '800', color: INK },
  label: { fontSize: 13, fontWeight: '800', color: '#3A3552', marginTop: 8 },
  input: { height: 48, borderRadius: 12, backgroundColor: '#F4F2FA', paddingHorizontal: 14, fontSize: 15, color: INK },
  note: { fontSize: 12.5, lineHeight: 19, color: FAINT, marginTop: 6 },
  btn: { height: 52, borderRadius: 16, backgroundColor: G, alignItems: 'center', justifyContent: 'center', marginTop: 10 },
  btnText: { color: '#fff', fontSize: 16, fontWeight: '800' },
});
