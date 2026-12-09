// 관리자 — 주간 확인: 오늘의 한 줄 + 퀴즈를 주 단위로 넣고 확인 (is_admin 계정만. 서버도 관리자만 쓰기 허용)
import React, { useCallback, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { toast } from '../components/Toast';
import { appAlert } from '../components/Dialog';
import { AdminTabs } from './DebateAdminScreen';
import { kstToday } from '../services/balance';
import { fetchMyProfile } from '../services/profile';
import {
  AdminLine, AdminQuiz, CATEGORY_COLOR, CATEGORY_LABEL, QuizCategory,
  addDays, adminApproveDay, adminDeleteDay, adminLineOf, adminSaveDay, adminWeek, formatDay, mondayOf,
} from '../services/daily';
import { KeyboardScrollView } from '../components/KeyboardView';

const INK = '#2D2550', SUB = '#5E5780', FAINT = '#8A84A8', PURPLE = '#4B3F8C', SOFT = '#F4F1FF', LINEC = '#ECE8F7';
const GREEN = '#146B47', GREEN_BG = '#E3F7EE', AMBER = '#8A4B0F', AMBER_BG = '#FFE7BF';
const FACT: QuizCategory[] = ['common', 'history'];

type DayState = 'done' | 'todo' | 'empty';
type Draft = { line: AdminLine; quizzes: AdminQuiz[] };

function emptyLine(date: string): AdminLine {
  return {
    publish_date: date, en_sentence: '', en_meaning: '', en_words: [{ w: '', m: '' }, { w: '', m: '' }], en_example: '',
    idiom_hanja: '', idiom_reading: '', idiom_chars: [0, 1, 2, 3].map(() => ({ c: '', r: '' })), idiom_meaning: '', idiom_example: '',
  };
}
function emptyQuizzes(date: string): AdminQuiz[] {
  const cats: QuizCategory[] = ['line_en', 'line_idiom', 'common', 'history', 'nonsense'];
  return cats.map((c, i) => ({ publish_date: date, seq: i + 1, category: c, question: '', options: ['', '', '', ''], answer: 0, explanation: '' }));
}

export default function LineAdminScreen() {
  const navigation = useNavigation();
  const today = kstToday();
  const [allowed, setAllowed] = useState<boolean | null>(null);
  const [week, setWeek] = useState(mondayOf(today));
  const [lines, setLines] = useState<AdminLine[]>([]);
  const [quizzes, setQuizzes] = useState<AdminQuiz[]>([]);
  const [open, setOpen] = useState<string | null>(null);
  const [checked, setChecked] = useState<Record<string, boolean>>({});
  const [draft, setDraft] = useState<Draft | null>(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async (w: string) => {
    const me = await fetchMyProfile();
    setAllowed(!!me?.is_admin);
    if (!me?.is_admin) return;
    const r = await adminWeek(w);
    setLines(r.lines); setQuizzes(r.quizzes);
  }, []);
  useFocusEffect(useCallback(() => { load(week); }, [load, week]));

  const days = [0, 1, 2, 3, 4, 5, 6].map(i => addDays(week, i));
  const lineOf = (d: string) => lines.find(l => l.publish_date === d) ?? null;
  const quizOf = (d: string) => quizzes.filter(q => q.publish_date === d).sort((a, b) => a.seq - b.seq);
  const stateOf = (d: string): DayState => {
    const l = lineOf(d), q = quizOf(d);
    if (!l && q.length === 0) return 'empty';
    if (l?.status === 'approved' && q.length === 5 && q.every(x => x.status === 'approved')) return 'done';
    return 'todo';
  };
  const factOk = (d: string) => quizOf(d).filter(q => FACT.includes(q.category)).every(q => q.status === 'approved' || checked[q.id ?? '']);
  const doneCount = days.filter(d => stateOf(d) === 'done').length;
  const weekLabel = week === mondayOf(today) ? '이번 주' : week === addDays(mondayOf(today), 7) ? '다음 주' : week < mondayOf(today) ? '지난 주' : '';

  async function openEditor(date: string) {
    const l = lineOf(date);
    const q = quizOf(date);
    const base = emptyQuizzes(date);
    const qs = base.map(b => q.find(x => x.seq === b.seq) ?? b);
    setDraft({
      line: l ? { ...emptyLine(date), ...l, en_words: l.en_words?.length ? l.en_words : emptyLine(date).en_words, idiom_chars: l.idiom_chars?.length === 4 ? l.idiom_chars : emptyLine(date).idiom_chars } : emptyLine(date),
      quizzes: qs.map(x => ({ ...x, options: [...x.options, '', '', '', ''].slice(0, 4), explanation: x.explanation ?? '' })),
    });
  }

  function openNew() {
    const d = days.find(x => x >= today && stateOf(x) === 'empty') ?? days.find(x => stateOf(x) === 'empty');
    if (!d) { toast('이번 주는 다 채워져 있어요. 다음 주로 넘겨 봐', 'error'); return; }
    openEditor(d);
  }

  async function approve(d: string) {
    if (quizOf(d).length < 5 || !lineOf(d)) { toast('한 줄과 퀴즈 5문제를 다 넣어야 확인할 수 있어요', 'error'); return; }
    if (!factOk(d)) { toast('사실 확인 필요 문제를 먼저 체크해 줘', 'error'); return; }
    try { await adminApproveDay(d); toast(`${formatDay(d)} 확인 완료`); load(week); }
    catch { toast('처리하지 못했어요. 잠시 후 다시 해 주세요', 'error'); }
  }

  async function approveAll() {
    const targets = days.filter(d => stateOf(d) === 'todo' && d >= today && lineOf(d) && quizOf(d).length === 5);
    const ok = targets.filter(factOk);
    if (!ok.length) { toast(targets.length ? '사실 확인 필요 문제를 먼저 체크해 줘' : '확인할 날이 없어요', 'error'); return; }
    for (const d of ok) await adminApproveDay(d);
    toast(`${ok.length}일 확인 완료${targets.length > ok.length ? ` · ${targets.length - ok.length}일은 사실 확인이 남았어요` : ''}`);
    load(week);
  }

  function remove(d: string) {
    appAlert('이 날 지우기', `${formatDay(d)}의 한 줄과 퀴즈를 모두 지울까요?`, [
      { text: '취소', style: 'cancel' },
      { text: '삭제', style: 'destructive', onPress: async () => { await adminDeleteDay(d); toast('지웠어요'); load(week); } },
    ]);
  }

  async function fillFromYesterday() {
    if (!draft) return;
    const y = await adminLineOf(addDays(draft.line.publish_date, -1));
    if (!y) { toast('전날 한 줄이 없어요. 직접 써 주세요', 'error'); return; }
    const place = (correct: string) => {
      const pos = Math.floor(Math.random() * 4);
      const opts = ['', '', '', '']; opts[pos] = correct;
      return { opts, pos };
    };
    const a = place(y.en_meaning), b = place(y.idiom_meaning);
    const qs = draft.quizzes.map(q => {
      if (q.seq === 1) return { ...q, category: 'line_en' as QuizCategory, question: `'${y.en_sentence}' 뜻으로 알맞은 것은?`, options: a.opts, answer: a.pos,
        explanation: y.en_words.filter(w => w.w).map(w => `${w.w}는 '${w.m}'`).join(', ') + (y.en_words.length ? '. ' : '') + `${y.en_meaning}라는 뜻이야.` };
      if (q.seq === 2) return { ...q, category: 'line_idiom' as QuizCategory, question: `'${y.idiom_reading}(${y.idiom_hanja})'의 뜻은?`, options: b.opts, answer: b.pos,
        explanation: `${y.idiom_meaning}라는 뜻이야.` };
      return q;
    });
    setDraft({ ...draft, quizzes: qs });
    toast('1·2번을 채웠어요. 틀린 보기 3개만 써 주세요');
  }

  async function save() {
    if (!draft) return;
    const L = draft.line;
    const need = [L.en_sentence, L.en_meaning, L.idiom_hanja, L.idiom_reading, L.idiom_meaning].map(v => (v ?? '').trim());
    if (need.some(v => !v)) { toast('영어 문장·뜻, 사자성어 한자·읽기·뜻은 꼭 써 주세요', 'error'); return; }
    for (const q of draft.quizzes) {
      if (q.question.trim().length < 2) { toast(`${q.seq}번 문제를 써 주세요`, 'error'); return; }
      if (q.options.some(o => !o.trim())) { toast(`${q.seq}번 보기 4개를 모두 써 주세요`, 'error'); return; }
    }
    setSaving(true);
    try {
      await adminSaveDay(
        { ...L, en_sentence: L.en_sentence.trim(), en_meaning: L.en_meaning.trim(),
          en_words: L.en_words.filter(w => w.w.trim()).map(w => ({ w: w.w.trim(), m: w.m.trim() })),
          en_example: (L.en_example ?? '').trim() || null,
          idiom_hanja: L.idiom_hanja.trim(), idiom_reading: L.idiom_reading.trim(),
          idiom_chars: L.idiom_chars.filter(c => c.c.trim()).map(c => ({ c: c.c.trim(), r: c.r.trim() })),
          idiom_meaning: L.idiom_meaning.trim(), idiom_example: (L.idiom_example ?? '').trim() || null },
        draft.quizzes.map(q => ({ ...q, question: q.question.trim(), options: q.options.map(o => o.trim()), explanation: (q.explanation ?? '').trim() || null })),
      );
      toast('저장했어요 · 확인 대기');
      setDraft(null); load(week);
    } catch (e: any) {
      const m = String(e?.message ?? '');
      toast(m.includes('row-level security') ? '관리자 권한이 없어요' : m.includes('check') ? '글자 수를 확인해 주세요' : '저장하지 못했어요. 잠시 후 다시 해 주세요', 'error');
    }
    setSaving(false);
  }

  if (allowed === false) {
    return (
      <SafeAreaView style={[st.root, { alignItems: 'center', justifyContent: 'center' }]}>
        <Text style={{ fontSize: 15, color: FAINT }}>관리자만 볼 수 있는 화면이에요</Text>
      </SafeAreaView>
    );
  }

  // ── 넣기 / 고치기 ──
  if (draft) {
    const L = draft.line;
    const setL = (p: Partial<AdminLine>) => setDraft({ ...draft, line: { ...L, ...p } });
    const setQ = (seq: number, p: Partial<AdminQuiz>) => setDraft({ ...draft, quizzes: draft.quizzes.map(q => q.seq === seq ? { ...q, ...p } : q) });
    return (
      <View style={st.root}>
        <SafeAreaView style={{ flex: 1 }} edges={['top', 'bottom']}>
          <View style={st.header}>
            <TouchableOpacity onPress={() => setDraft(null)} style={st.back} accessibilityLabel="뒤로"><Text style={st.backIcon}>‹</Text></TouchableOpacity>
            <Text style={st.headerTitle}>{formatDay(L.publish_date)}</Text>
          </View>
          <KeyboardScrollView contentContainerStyle={{ padding: 18, gap: 8, paddingBottom: 60 }} keyboardShouldPersistTaps="handled">
            <Text style={st.group}>오늘의 한 줄 · 영어</Text>
            <TextInput style={st.input} value={L.en_sentence} onChangeText={t => setL({ en_sentence: t })} placeholder="Practice makes perfect." placeholderTextColor="#A9A4C2" />
            <TextInput style={st.input} value={L.en_meaning} onChangeText={t => setL({ en_meaning: t })} placeholder="뜻: 연습하면 완벽해진다." placeholderTextColor="#A9A4C2" />
            {L.en_words.map((w, i) => (
              <View key={i} style={{ flexDirection: 'row', gap: 8 }}>
                <TextInput style={[st.input, { flex: 1 }]} value={w.w} onChangeText={t => setL({ en_words: L.en_words.map((x, j) => j === i ? { ...x, w: t } : x) })} placeholder={`단어 ${i + 1}`} placeholderTextColor="#A9A4C2" autoCapitalize="none" />
                <TextInput style={[st.input, { flex: 1 }]} value={w.m} onChangeText={t => setL({ en_words: L.en_words.map((x, j) => j === i ? { ...x, m: t } : x) })} placeholder="뜻" placeholderTextColor="#A9A4C2" />
              </View>
            ))}
            <TextInput style={[st.input, st.multi]} multiline value={L.en_example ?? ''} onChangeText={t => setL({ en_example: t })} placeholder={'이럴 때 써요 (선택)\nA: 슛이 계속 안 들어가.\nB: Practice makes perfect.'} placeholderTextColor="#A9A4C2" />

            <Text style={st.group}>오늘의 한 줄 · 사자성어</Text>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <TextInput style={[st.input, { flex: 1 }]} value={L.idiom_hanja} onChangeText={t => setL({ idiom_hanja: t })} placeholder="有備無患" placeholderTextColor="#A9A4C2" />
              <TextInput style={[st.input, { flex: 1 }]} value={L.idiom_reading} onChangeText={t => setL({ idiom_reading: t })} placeholder="유비무환" placeholderTextColor="#A9A4C2" />
            </View>
            <View style={{ flexDirection: 'row', gap: 6 }}>
              {L.idiom_chars.map((c, i) => (
                <View key={i} style={{ flex: 1, gap: 6 }}>
                  <TextInput style={[st.input, { textAlign: 'center', paddingHorizontal: 4 }]} value={c.c} maxLength={2} onChangeText={t => setL({ idiom_chars: L.idiom_chars.map((x, j) => j === i ? { ...x, c: t } : x) })} placeholder="有" placeholderTextColor="#A9A4C2" />
                  <TextInput style={[st.input, { textAlign: 'center', paddingHorizontal: 4, fontSize: 13 }]} value={c.r} onChangeText={t => setL({ idiom_chars: L.idiom_chars.map((x, j) => j === i ? { ...x, r: t } : x) })} placeholder="있을 유" placeholderTextColor="#A9A4C2" />
                </View>
              ))}
            </View>
            <TextInput style={st.input} value={L.idiom_meaning} onChangeText={t => setL({ idiom_meaning: t })} placeholder="뜻: 미리 준비해 두면 걱정할 일이 없다." placeholderTextColor="#A9A4C2" />
            <TextInput style={st.input} value={L.idiom_example ?? ''} onChangeText={t => setL({ idiom_example: t })} placeholder="예문 (선택)" placeholderTextColor="#A9A4C2" />

            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 14 }}>
              <Text style={[st.group, { marginTop: 0 }]}>퀴즈 5문제</Text>
              <TouchableOpacity onPress={fillFromYesterday} style={st.fillBtn}><Text style={st.fillText}>어제 한 줄로 1·2번 채우기</Text></TouchableOpacity>
            </View>
            {draft.quizzes.map(q => (
              <View key={q.seq} style={st.qEdit}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                  <Text style={st.qNo}>{q.seq}</Text>
                  {(q.seq <= 2 ? [q.seq === 1 ? 'line_en' : 'line_idiom'] as QuizCategory[] : ['common', 'history', 'nonsense'] as QuizCategory[]).map(c => {
                    const on = q.category === c;
                    return (
                      <TouchableOpacity key={c} onPress={() => setQ(q.seq, { category: c })}
                        style={[st.catChip, on && { backgroundColor: CATEGORY_COLOR[c].bg }]}>
                        <Text style={[st.catText, on && { color: CATEGORY_COLOR[c].ink }]}>{CATEGORY_LABEL[c].replace('어제의 ', '')}</Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
                <TextInput style={st.input} value={q.question} onChangeText={t => setQ(q.seq, { question: t })} placeholder="문제" placeholderTextColor="#A9A4C2" />
                {q.options.map((o, i) => (
                  <View key={i} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <TouchableOpacity onPress={() => setQ(q.seq, { answer: i })} accessibilityLabel={`${i + 1}번을 정답으로`}
                      style={[st.ansDot, q.answer === i && { backgroundColor: '#22A06B', borderColor: '#22A06B' }]}>
                      <Text style={{ fontSize: 12, fontWeight: '800', color: q.answer === i ? '#fff' : FAINT }}>{i + 1}</Text>
                    </TouchableOpacity>
                    <TextInput style={[st.input, { flex: 1, height: 44 }, q.answer === i && { backgroundColor: GREEN_BG }]} value={o}
                      onChangeText={t => setQ(q.seq, { options: q.options.map((x, j) => j === i ? t : x) })}
                      placeholder={q.answer === i ? '정답 보기' : '틀린 보기'} placeholderTextColor="#A9A4C2" />
                  </View>
                ))}
                <TextInput style={st.input} value={q.explanation ?? ''} onChangeText={t => setQ(q.seq, { explanation: t })} placeholder="해설 (정답 뒤에 보여요)" placeholderTextColor="#A9A4C2" />
              </View>
            ))}
            <Text style={st.note}>초록 동그라미가 정답이에요. 눌러서 바꿀 수 있어요. 저장하면 '확인 대기'가 되고, 목록에서 [이 날 확인]을 눌러야 공개돼요.</Text>

            <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
              <TouchableOpacity style={[st.btn, { height: 50, paddingHorizontal: 20 }]} onPress={() => setDraft(null)}><Text style={st.btnText}>취소</Text></TouchableOpacity>
              <TouchableOpacity style={[st.btn, { backgroundColor: PURPLE, height: 50, flex: 1 }]} onPress={save} disabled={saving}>
                {saving ? <ActivityIndicator color="#fff" size="small" /> : <Text style={[st.btnText, { color: '#fff' }]}>저장 (확인 대기)</Text>}
              </TouchableOpacity>
            </View>
          </KeyboardScrollView>
        </SafeAreaView>
      </View>
    );
  }

  // ── 주간 목록 ──
  return (
    <View style={st.root}>
      <SafeAreaView style={{ flex: 1 }} edges={['top', 'bottom']}>
        <View style={st.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={st.back} accessibilityLabel="뒤로"><Text style={st.backIcon}>‹</Text></TouchableOpacity>
          <Text style={st.headerTitle}>주간 확인 (관리자)</Text>
        </View>
        <AdminTabs active="line" />

        {allowed === null ? <ActivityIndicator color={PURPLE} style={{ marginTop: 40 }} /> : (
          <KeyboardScrollView contentContainerStyle={{ padding: 18, gap: 10, paddingBottom: 40 }}>
            <View style={st.weekCard}>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                <TouchableOpacity style={st.arrow} onPress={() => { setOpen(null); setWeek(addDays(week, -7)); }} accessibilityLabel="이전 주"><Text style={st.arrowText}>‹</Text></TouchableOpacity>
                <View style={{ alignItems: 'center', gap: 2 }}>
                  <Text style={st.weekTitle}>{formatDay(week).replace(/ \(.\)/, '')} ~ {formatDay(addDays(week, 6)).replace(/^\d+월 /, '').replace(/ \(.\)/, '')}</Text>
                  {!!weekLabel && <Text style={st.weekSub}>{weekLabel}</Text>}
                </View>
                <TouchableOpacity style={st.arrow} onPress={() => { setOpen(null); setWeek(addDays(week, 7)); }} accessibilityLabel="다음 주"><Text style={st.arrowText}>›</Text></TouchableOpacity>
              </View>
              <View style={st.bar}><View style={[st.barFill, { width: `${(doneCount / 7) * 100}%` }]} /></View>
              <Text style={st.weekNote}>확인 완료 <Text style={{ color: GREEN, fontWeight: '800' }}>{doneCount}</Text> / 7일 · 확인 안 된 날은 공개되지 않아요</Text>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <View style={[st.bigBtn, { flex: 1, backgroundColor: '#ECE9F5' }]}><Text style={[st.bigBtnText, { color: FAINT }]}>AI로 이번 주 만들기 (다음 단계)</Text></View>
                <TouchableOpacity style={[st.bigBtn, { backgroundColor: INK, paddingHorizontal: 16 }]} onPress={openNew}><Text style={st.bigBtnText}>+ 직접 추가</Text></TouchableOpacity>
              </View>
            </View>

            {days.map(d => {
              const s = stateOf(d), l = lineOf(d), q = quizOf(d), isOpen = open === d, past = d < today;
              return (
                <View key={d} style={[st.day, s === 'todo' && !past && { borderColor: '#FFB938', borderWidth: 2 }, past && { opacity: 0.6 }]}>
                  <TouchableOpacity activeOpacity={0.7} onPress={() => s === 'empty' ? (!past && openEditor(d)) : setOpen(isOpen ? null : d)} style={{ gap: 6 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                      <Text style={st.dayTitle}>{formatDay(d)}{d === today ? ' · 오늘' : ''}</Text>
                      <Text style={[st.badge, s === 'done' ? { backgroundColor: GREEN_BG, color: GREEN } : s === 'todo' ? { backgroundColor: AMBER_BG, color: AMBER } : { backgroundColor: SOFT, color: FAINT }]}>
                        {s === 'done' ? '확인됨' : s === 'todo' ? '확인 필요' : '비어 있음'}
                      </Text>
                    </View>
                    <Text style={st.daySum} numberOfLines={1}>
                      {s === 'empty' ? (past ? '지난 날이에요' : '아직 없어요 · 눌러서 추가') : `${l?.en_sentence ?? '(한 줄 없음)'} · ${l?.idiom_reading ?? ''} · 퀴즈 ${q.length}문제`}
                    </Text>
                  </TouchableOpacity>

                  {isOpen && s !== 'empty' && (
                    <View style={{ gap: 10, marginTop: 6 }}>
                      {l && (
                        <View style={st.lineBox}>
                          <Text style={{ fontSize: 11.5, fontWeight: '800', color: '#C77A1E' }}>오늘의 한 줄</Text>
                          <Text style={{ fontSize: 15, fontWeight: '800', color: '#2B2118' }}>{l.en_sentence}</Text>
                          <Text style={{ fontSize: 13, color: '#6B5A49' }}>{l.en_meaning} · {l.idiom_hanja} {l.idiom_reading}</Text>
                        </View>
                      )}
                      {q.map(x => {
                        const fact = FACT.includes(x.category) && x.status !== 'approved';
                        const ok = checked[x.id ?? ''];
                        return (
                          <View key={x.seq} style={[st.qRow, fact && { backgroundColor: '#FFF4F0', borderRadius: 12, paddingHorizontal: 10 }]}>
                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                              <Text style={st.qNo}>{x.seq}</Text>
                              <Text style={[st.catMini, { backgroundColor: CATEGORY_COLOR[x.category].bg, color: CATEGORY_COLOR[x.category].ink }]}>{CATEGORY_LABEL[x.category].replace('어제의 ', '')}</Text>
                              <Text style={{ flex: 1, fontSize: 13.5, fontWeight: '700', color: INK }}>{x.question}</Text>
                            </View>
                            <Text style={st.qOpts}>
                              {x.options.map((o, i) => (
                                <Text key={i} style={i === x.answer ? { color: GREEN, fontWeight: '800' } : undefined}>{['①', '②', '③', '④'][i]} {o}{i < 3 ? '   ' : ''}</Text>
                              ))}
                            </Text>
                            {!!x.explanation && <Text style={st.qEx}>해설: {x.explanation}</Text>}
                            {fact && (
                              <TouchableOpacity onPress={() => setChecked({ ...checked, [x.id ?? '']: !ok })} style={[st.factBtn, ok && { backgroundColor: GREEN_BG }]}>
                                <Text style={[st.factText, ok && { color: GREEN }]}>{ok ? '✓ 사실 확인했어요' : '사실 확인 필요 · 맞으면 눌러 주세요'}</Text>
                              </TouchableOpacity>
                            )}
                          </View>
                        );
                      })}
                      {!past && (
                        <View style={{ flexDirection: 'row', gap: 8, justifyContent: 'flex-end' }}>
                          <TouchableOpacity style={st.btn} onPress={() => openEditor(d)}><Text style={st.btnText}>수정</Text></TouchableOpacity>
                          <TouchableOpacity style={[st.btn, { backgroundColor: '#FFF0F2' }]} onPress={() => remove(d)}><Text style={[st.btnText, { color: '#D93A4A' }]}>삭제</Text></TouchableOpacity>
                          {s === 'todo' && <TouchableOpacity style={[st.btn, { backgroundColor: '#22A06B' }]} onPress={() => approve(d)}><Text style={[st.btnText, { color: '#fff' }]}>이 날 확인</Text></TouchableOpacity>}
                        </View>
                      )}
                    </View>
                  )}
                </View>
              );
            })}

            <TouchableOpacity style={[st.bigBtn, { backgroundColor: INK, height: 54, marginTop: 8 }]} onPress={approveAll}>
              <Text style={st.bigBtnText}>남은 날 전체 확인</Text>
            </TouchableOpacity>
            <Text style={[st.note, { textAlign: 'center' }]}>'사실 확인 필요'(상식·역사) 문제는 하나씩 체크해야 확인돼요</Text>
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
  note: { fontSize: 12.5, color: FAINT, lineHeight: 19 },

  weekCard: { backgroundColor: SOFT, borderRadius: 20, padding: 16, gap: 12 },
  arrow: { width: 38, height: 38, borderRadius: 10, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
  arrowText: { fontSize: 20, color: PURPLE, fontWeight: '800' },
  weekTitle: { fontSize: 16, fontWeight: '800', color: INK },
  weekSub: { fontSize: 12, color: SUB },
  bar: { height: 8, borderRadius: 4, backgroundColor: '#E2DDF2', overflow: 'hidden' },
  barFill: { height: 8, backgroundColor: '#22A06B' },
  weekNote: { fontSize: 13, color: SUB, textAlign: 'center' },
  bigBtn: { height: 46, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  bigBtnText: { fontSize: 14, fontWeight: '800', color: '#FFFFFF' },

  day: { borderWidth: 1.5, borderColor: LINEC, borderRadius: 18, padding: 14 },
  dayTitle: { flex: 1, fontSize: 15, fontWeight: '800', color: INK },
  badge: { fontSize: 11.5, fontWeight: '800', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6, overflow: 'hidden' },
  daySum: { fontSize: 13, color: SUB },
  lineBox: { backgroundColor: '#FFF8EC', borderRadius: 12, padding: 12, gap: 3 },
  qRow: { gap: 6, paddingVertical: 10, borderTopWidth: 1, borderTopColor: LINEC },
  qNo: { fontSize: 14, fontWeight: '800', color: FAINT, width: 16 },
  catMini: { fontSize: 11, fontWeight: '800', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 5, overflow: 'hidden' },
  qOpts: { fontSize: 12.5, color: '#4A4466', paddingLeft: 24, lineHeight: 19 },
  qEx: { fontSize: 12.5, color: SUB, paddingLeft: 24, lineHeight: 18 },
  factBtn: { alignSelf: 'flex-start', marginLeft: 24, backgroundColor: '#FFE1D6', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8 },
  factText: { fontSize: 12, fontWeight: '800', color: '#B23A12' },
  btn: { height: 38, paddingHorizontal: 14, borderRadius: 10, backgroundColor: SOFT, alignItems: 'center', justifyContent: 'center' },
  btnText: { fontSize: 13.5, fontWeight: '800', color: INK },

  group: { fontSize: 14, fontWeight: '800', color: INK, marginTop: 14 },
  input: { height: 48, borderRadius: 12, backgroundColor: '#F4F2FA', paddingHorizontal: 14, fontSize: 15, color: INK },
  multi: { height: 96, paddingTop: 12, textAlignVertical: 'top' },
  fillBtn: { backgroundColor: AMBER_BG, paddingHorizontal: 10, paddingVertical: 7, borderRadius: 10 },
  fillText: { fontSize: 12, fontWeight: '800', color: AMBER },
  qEdit: { gap: 8, padding: 14, borderRadius: 16, borderWidth: 1.5, borderColor: LINEC, marginTop: 6 },
  catChip: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8, backgroundColor: '#F4F2FA' },
  catText: { fontSize: 12, fontWeight: '800', color: FAINT },
  ansDot: { width: 30, height: 30, borderRadius: 15, borderWidth: 1.5, borderColor: '#D9D3EE', alignItems: 'center', justifyContent: 'center' },
});
