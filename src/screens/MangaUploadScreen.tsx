// 관리자 — 만화 올리기: 미리 만든 만화를 예약해서 공개 (is_admin 계정만. 서버도 관리자만 허용)
import React, { useCallback, useState } from 'react';
import { ActivityIndicator, Image, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { toast } from '../components/Toast';
import { appAlert } from '../components/Dialog';
import { AdminTabs } from './DebateAdminScreen';
import { fetchMyProfile } from '../services/profile';
import {
  KIND_LABEL, MangaKind, QueueItem, Series, addDaysStr, createSeries, deleteManga, fetchQueue, fetchSeries,
  kstDate, kstWeekday, longDay, nextEpisodeNo, pickImages, publishIso, publishNow, shortDay, uploadManga,
} from '../services/manga';
import { KeyboardScrollView } from '../components/KeyboardView';

const INK = '#2D2550', SUB = '#5E5780', FAINT = '#8A84A8', PURPLE = '#4B3F8C', SOFT = '#F4F1FF', LINEC = '#ECE8F7';
const W = ['일', '월', '화', '수', '목', '금', '토'];
const MAX = 6;

type Form = { kind: MangaKind; seriesId: string | null; episode: number | null; title: string; uris: string[]; date: string | null };

export default function MangaUploadScreen() {
  const navigation = useNavigation();
  const today = kstDate(new Date());
  const [allowed, setAllowed] = useState<boolean | null>(null);
  const [series, setSeries] = useState<Series[]>([]);
  const [queue, setQueue] = useState<QueueItem[]>([]);
  const [form, setForm] = useState<Form | null>(null);
  const [newSeries, setNewSeries] = useState('');
  const [progress, setProgress] = useState<string | null>(null);

  const load = useCallback(async () => {
    const me = await fetchMyProfile();
    setAllowed(!!me?.is_admin);
    if (!me?.is_admin) return;
    const [s, q] = await Promise.all([fetchSeries(), fetchQueue()]);
    setSeries(s); setQueue(q);
  }, []);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  const seriesName = (id: string | null) => series.find(s => s.id === id)?.title ?? '';
  const itemLabel = (q: QueueItem) => q.kind === 'series' ? `${seriesName(q.series_id) || '연재'} ${q.episode ?? ''}화` : `[${KIND_LABEL[q.kind]}] ${q.title}`;

  /** 추천 공개일: 연재는 그 요일 중 비어 있는 첫날, 괴담은 다음 금요일, 단편은 지금 바로 */
  function suggestDate(kind: MangaKind, s: Series | undefined): string | null {
    if (kind === 'short') return null;
    const wd = kind === 'horror' ? 5 : (s?.weekday ?? 1);
    const taken = new Set(queue.filter(q => kind === 'horror' ? q.kind === 'horror' : q.series_id === s?.id).map(q => kstDate(q.publish_at)));
    for (let i = 1; i < 120; i++) {
      const d = addDaysStr(today, i);
      if (kstWeekday(d) === wd && !taken.has(d)) return d;
    }
    return null;
  }

  async function setKind(kind: MangaKind) {
    if (!form) return;
    const s = kind === 'series' ? (series.find(x => x.id === form.seriesId) ?? series[0]) : undefined;
    setForm({ ...form, kind, seriesId: s?.id ?? null, episode: s ? await nextEpisodeNo(s.id) : null, date: suggestDate(kind, s) });
  }
  async function setSeriesPick(s: Series) {
    if (!form) return;
    setForm({ ...form, seriesId: s.id, episode: await nextEpisodeNo(s.id), date: suggestDate('series', s) });
  }
  async function addSeries() {
    const t = newSeries.trim();
    if (!t) { toast('연재 제목을 써 주세요', 'error'); return; }
    try {
      const s = await createSeries(t, 1);
      setSeries([...series, s]); setNewSeries('');
      if (form) setForm({ ...form, seriesId: s.id, episode: 1, date: suggestDate('series', s) });
      toast('새 연재를 만들었어요 (매주 월요일)');
    } catch { toast('연재를 만들지 못했어요', 'error'); }
  }

  async function openForm() {
    const s = series[0];
    setForm({ kind: s ? 'series' : 'short', seriesId: s?.id ?? null, episode: s ? await nextEpisodeNo(s.id) : null, title: '', uris: [], date: s ? suggestDate('series', s) : null });
  }

  async function addImages() {
    if (!form) return;
    try {
      const picked = await pickImages(MAX - form.uris.length);
      if (picked.length) setForm({ ...form, uris: [...form.uris, ...picked].slice(0, MAX) });
    } catch { toast('사진첩 권한이 필요해요', 'error'); }
  }

  function imageMenu(i: number) {
    if (!form) return;
    const move = (to: number) => { const u = [...form.uris]; const [x] = u.splice(i, 1); u.splice(to, 0, x); setForm({ ...form, uris: u }); };
    const btns: any[] = [];
    if (i > 0) btns.push({ text: '앞으로', onPress: () => move(i - 1) });
    if (i < form.uris.length - 1) btns.push({ text: '뒤로', onPress: () => move(i + 1) });
    btns.push({ text: '빼기', style: 'destructive', onPress: () => setForm({ ...form, uris: form.uris.filter((_, j) => j !== i) }) });
    btns.push({ text: '닫기', style: 'cancel' });
    appAlert(`${i + 1}번 컷`, '', btns, { sheet: true });
  }

  async function submit() {
    if (!form || progress) return;
    if (form.kind === 'series' && !form.seriesId) { toast('연재를 골라 주세요', 'error'); return; }
    if (!form.title.trim()) { toast('이번 화 제목을 써 주세요', 'error'); return; }
    if (!form.uris.length) { toast('컷 그림을 올려 주세요', 'error'); return; }
    setProgress(`그림 올리는 중 0/${form.uris.length}`);
    try {
      await uploadManga({
        title: form.title, kind: form.kind, seriesId: form.kind === 'series' ? form.seriesId : null,
        episode: form.kind === 'series' ? form.episode : null,
        publishAt: form.date ? publishIso(form.date) : new Date().toISOString(), uris: form.uris,
        onProgress: (d, t) => setProgress(`그림 올리는 중 ${d}/${t}`),
      });
      toast(form.date ? `${longDay(form.date)} 아침 7시에 공개돼요` : '올렸어요! 지금 공개됐어요');
      setForm(null); load();
    } catch {
      toast('올리지 못했어요. 잠시 후 다시 해 주세요', 'error');
    }
    setProgress(null);
  }

  function queueMenu(q: QueueItem) {
    appAlert(itemLabel(q), `${longDay(kstDate(q.publish_at))} 아침 7시 공개 예정`, [
      { text: '지금 바로 공개', onPress: async () => { await publishNow(q.id); toast('공개했어요'); load(); } },
      { text: '삭제', style: 'destructive', onPress: () => appAlert('만화 삭제', '예약된 만화를 지울까요?', [
        { text: '취소', style: 'cancel' },
        { text: '삭제', style: 'destructive', onPress: async () => { await deleteManga(q.id); toast('지웠어요'); load(); } },
      ]) },
      { text: '닫기', style: 'cancel' },
    ], { sheet: true });
  }

  if (allowed === false) {
    return (
      <SafeAreaView style={[st.root, { alignItems: 'center', justifyContent: 'center' }]}>
        <Text style={{ fontSize: 15, color: FAINT }}>관리자만 볼 수 있는 화면이에요</Text>
      </SafeAreaView>
    );
  }

  // ── 올리기 ──
  if (form) {
    const dates = Array.from({ length: 14 }, (_, i) => addDaysStr(today, i + 1));
    const sug = suggestDate(form.kind, series.find(s => s.id === form.seriesId));
    const dateChips = [...new Set([...(sug ? [sug] : []), ...dates, ...(form.date ? [form.date] : [])])].sort();
    return (
      <View style={st.root}>
        <SafeAreaView style={{ flex: 1 }} edges={['top', 'bottom']}>
          <View style={[st.header, { justifyContent: 'space-between' }]}>
            <TouchableOpacity onPress={() => !progress && setForm(null)} style={{ padding: 8 }}><Text style={{ fontSize: 15, color: SUB }}>취소</Text></TouchableOpacity>
            <Text style={st.headerTitle}>만화 올리기</Text>
            <View style={{ width: 48 }} />
          </View>
          <KeyboardScrollView contentContainerStyle={{ padding: 18, gap: 12, paddingBottom: 60 }} keyboardShouldPersistTaps="handled">
            <View style={st.card}>
              <Text style={st.label}>종류</Text>
              <View style={st.chips}>
                {(['series', 'short', 'horror'] as MangaKind[]).map(k => (
                  <TouchableOpacity key={k} onPress={() => setKind(k)} style={[st.chip, form.kind === k && st.chipOn]}>
                    <Text style={[st.chipText, form.kind === k && { color: '#fff' }]}>{KIND_LABEL[k]}</Text>
                  </TouchableOpacity>
                ))}
              </View>
              {form.kind === 'series' && (
                <>
                  <Text style={[st.label, { marginTop: 6 }]}>연재 고르기</Text>
                  <View style={st.chips}>
                    {series.map(s => (
                      <TouchableOpacity key={s.id} onPress={() => setSeriesPick(s)} style={[st.chip, form.seriesId === s.id && st.chipOn]}>
                        <Text style={[st.chipText, form.seriesId === s.id && { color: '#fff' }]}>{s.title} · 매주 {W[s.weekday]}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                  {!!form.seriesId && <Text style={st.auto}>이번에 올리면 {form.episode}화 (자동)</Text>}
                  <View style={{ flexDirection: 'row', gap: 8 }}>
                    <TextInput style={[st.input, { flex: 1 }]} value={newSeries} onChangeText={setNewSeries} maxLength={40} placeholder="+ 새 연재 제목" placeholderTextColor="#A9A4C2" />
                    <TouchableOpacity style={[st.smallBtn]} onPress={addSeries}><Text style={st.smallBtnText}>만들기</Text></TouchableOpacity>
                  </View>
                </>
              )}
              <Text style={[st.label, { marginTop: 6 }]}>이번 화 제목</Text>
              <TextInput style={st.input} value={form.title} onChangeText={t => setForm({ ...form, title: t })} maxLength={40} placeholder="예) 편지의 주인" placeholderTextColor="#A9A4C2" />
            </View>

            <View style={st.card}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <Text style={st.label}>컷 그림 (4~6장 추천)</Text>
                <Text style={{ fontSize: 12, color: FAINT }}>{form.uris.length} / {MAX}</Text>
              </View>
              <View style={st.grid}>
                {form.uris.map((u, i) => (
                  <TouchableOpacity key={u + i} style={st.thumb} onPress={() => imageMenu(i)} activeOpacity={0.8}>
                    <Image source={{ uri: u }} style={StyleSheet.absoluteFill} resizeMode="cover" />
                    <View style={st.thumbNo}><Text style={st.thumbNoText}>{i + 1}</Text></View>
                    {i === 0 && <Text style={st.thumbBadge}>썸네일</Text>}
                  </TouchableOpacity>
                ))}
                {form.uris.length < MAX && (
                  <TouchableOpacity style={[st.thumb, st.addTile]} onPress={addImages} accessibilityLabel="컷 추가">
                    <Text style={{ fontSize: 26, color: PURPLE, lineHeight: 28 }}>+</Text>
                    <Text style={{ fontSize: 11.5, fontWeight: '700', color: PURPLE }}>컷 추가</Text>
                  </TouchableOpacity>
                )}
              </View>
              <Text style={st.note}>사진첩에서 여러 장 한 번에 고를 수 있어요(고른 순서대로) · 그림을 누르면 순서 바꾸기·빼기 · 1번 컷이 목록 썸네일</Text>
            </View>

            <View style={st.card}>
              <Text style={st.label}>공개 날짜</Text>
              <View style={st.chips}>
                <TouchableOpacity onPress={() => setForm({ ...form, date: null })} style={[st.chip, form.date === null && st.chipOn]}>
                  <Text style={[st.chipText, form.date === null && { color: '#fff' }]}>지금 바로</Text>
                </TouchableOpacity>
                {dateChips.map(d => (
                  <TouchableOpacity key={d} onPress={() => setForm({ ...form, date: d })} style={[st.chip, form.date === d && st.chipOn]}>
                    <Text style={[st.chipText, form.date === d && { color: '#fff' }]}>{d === sug ? `추천 · ${shortDay(d)}` : shortDay(d)}</Text>
                  </TouchableOpacity>
                ))}
              </View>
              <Text style={st.note}>{form.date ? `${longDay(form.date)} 아침 7시에 자동으로 올라가요` : '올리자마자 바로 공개돼요'}</Text>
            </View>

            <TouchableOpacity style={[st.mainBtn, !!progress && { opacity: 0.7 }]} onPress={submit} disabled={!!progress}>
              {progress ? <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}><ActivityIndicator color="#fff" size="small" /><Text style={st.mainBtnText}>{progress}</Text></View>
                : <Text style={st.mainBtnText}>{form.date ? '예약하기' : '올리기'}</Text>}
            </TouchableOpacity>
            <Text style={[st.note, { textAlign: 'center' }]}>실제 사람 사진·기존 게임/애니 캐릭터는 올리지 마세요</Text>
          </KeyboardScrollView>
        </SafeAreaView>
      </View>
    );
  }

  // ── 예약 목록 ──
  const last = queue.length ? kstDate(queue[queue.length - 1].publish_at) : null;
  return (
    <View style={st.root}>
      <SafeAreaView style={{ flex: 1 }} edges={['top', 'bottom']}>
        <View style={st.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={st.back} accessibilityLabel="뒤로"><Text style={st.backIcon}>‹</Text></TouchableOpacity>
          <Text style={st.headerTitle}>주간 확인 (관리자)</Text>
        </View>
        <AdminTabs active="manga" />
        {allowed === null ? <ActivityIndicator color={PURPLE} style={{ marginTop: 40 }} /> : (
          <KeyboardScrollView contentContainerStyle={{ padding: 18, gap: 12, paddingBottom: 40 }}>
            <View style={[st.summary, queue.length < 2 && { backgroundColor: '#FFF0F3' }]}>
              <Text style={[st.sumTitle, queue.length < 2 && { color: '#B0124A' }]}>
                {queue.length ? `예약 ${queue.length}편 · ${longDay(last!)}까지 걱정 없어요` : '예약된 만화가 없어요'}
              </Text>
              {queue.length < 2 && <Text style={{ fontSize: 12.5, color: '#B0124A' }}>2편 아래예요. 미리 만들어서 예약해 두세요</Text>}
            </View>
            <TouchableOpacity style={st.mainBtn} onPress={openForm}><Text style={st.mainBtnText}>+ 만화 올리기</Text></TouchableOpacity>

            <Text style={[st.label, { marginTop: 8 }]}>예약 목록</Text>
            {queue.length === 0 && <Text style={st.note}>올리기에서 공개 날짜를 정하면 여기에 쌓여요. 출시 전에 4~6화를 미리 예약해 두는 걸 추천해요.</Text>}
            {queue.map((q, i) => (
              <TouchableOpacity key={q.id} style={[st.qRow, i > 0 && { borderTopWidth: 1, borderTopColor: LINEC }]} onPress={() => queueMenu(q)}>
                <Text style={st.qDate}>{shortDay(kstDate(q.publish_at))}</Text>
                <Text style={st.qTitle} numberOfLines={1}>{itemLabel(q)}</Text>
                <Text style={{ fontSize: 12, fontWeight: '700', color: PURPLE }}>관리</Text>
              </TouchableOpacity>
            ))}
            <Text style={[st.note, { marginTop: 8 }]}>예약된 만화는 아이들 화면에 안 보이고, 공개 날짜 아침 7시에 나타나요. 연재는 만화 화면 아래에 '다음 화 공개일'이 자동으로 보여요.</Text>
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
  card: { backgroundColor: SOFT, borderRadius: 20, padding: 16, gap: 10 },
  label: { fontSize: 13, fontWeight: '800', color: SUB },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 14, backgroundColor: '#FFFFFF' },
  chipOn: { backgroundColor: PURPLE },
  chipText: { fontSize: 13, fontWeight: '700', color: SUB },
  auto: { fontSize: 13, fontWeight: '700', color: PURPLE },
  input: { height: 48, borderRadius: 12, backgroundColor: '#FFFFFF', paddingHorizontal: 14, fontSize: 15, color: INK },
  smallBtn: { height: 48, paddingHorizontal: 14, borderRadius: 12, backgroundColor: INK, alignItems: 'center', justifyContent: 'center' },
  smallBtnText: { color: '#fff', fontWeight: '800', fontSize: 13.5 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  thumb: { width: '31.5%', aspectRatio: 1, borderRadius: 12, overflow: 'hidden', backgroundColor: LINEC },
  thumbNo: { position: 'absolute', left: 6, top: 6, width: 22, height: 22, borderRadius: 11, backgroundColor: 'rgba(45,37,80,0.85)', alignItems: 'center', justifyContent: 'center' },
  thumbNoText: { color: '#fff', fontSize: 12, fontWeight: '800' },
  thumbBadge: { position: 'absolute', right: 6, top: 6, fontSize: 10, fontWeight: '800', color: '#fff', backgroundColor: PURPLE, paddingHorizontal: 5, paddingVertical: 2, borderRadius: 4, overflow: 'hidden' },
  addTile: { backgroundColor: '#FFFFFF', borderWidth: 1.5, borderStyle: 'dashed', borderColor: '#C9C1E6', alignItems: 'center', justifyContent: 'center', gap: 2 },
  note: { fontSize: 12, lineHeight: 18, color: FAINT },
  mainBtn: { height: 54, borderRadius: 16, backgroundColor: PURPLE, alignItems: 'center', justifyContent: 'center' },
  mainBtnText: { color: '#fff', fontSize: 16, fontWeight: '800' },
  summary: { backgroundColor: '#E3F7EE', borderRadius: 16, padding: 14, gap: 4 },
  sumTitle: { fontSize: 14.5, fontWeight: '800', color: '#146B47' },
  qRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 13 },
  qDate: { fontSize: 12.5, color: FAINT, width: 56 },
  qTitle: { flex: 1, fontSize: 14.5, fontWeight: '700', color: INK },
});
