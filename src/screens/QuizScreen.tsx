// 오늘의 퀴즈: 하루 1번 5문제 → 결과(점수·틀린 문제·이번 주 랭킹)
import React, { useCallback, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FONT } from '../theme/arcade';
import { toast } from '../components/Toast';
import {
  CATEGORY_COLOR, CATEGORY_LABEL, QuizQuestion, WeeklyRank, answerQuiz, fetchQuizToday, fetchWeeklyRank,
} from '../services/daily';

const BG = '#F1F4FF', INK = '#1B1F3B', SUB = '#555B7D', FAINT = '#6F7598', BLUE = '#3046C5', LINE = '#E1E5F5';
const GREEN = '#146B47', GREEN_BG = '#E3F7EE', RED = '#C2334D', RED_BG = '#FDE7EB';
const isLineQ = (q: QuizQuestion) => q.category === 'line_en' || q.category === 'line_idiom';

export default function QuizScreen({ navigation }: any) {
  const insets = useSafeAreaInsets();
  const [qs, setQs] = useState<QuizQuestion[]>([]);
  const [idx, setIdx] = useState(0);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [rank, setRank] = useState<WeeklyRank | null>(null);
  const [showAll, setShowAll] = useState(false);

  const load = useCallback(async () => {
    try {
      const t = await fetchQuizToday();
      setQs(t.questions);
      const first = t.questions.findIndex(q => q.my_choice === null);
      setIdx(first === -1 ? t.questions.length : first);
      if (first === -1 && t.questions.length) setRank(await fetchWeeklyRank());
    } catch {
      toast('퀴즈를 불러오지 못했어요', 'error');
    }
    setLoading(false);
  }, []);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  const cur = qs[idx];
  const done = qs.length > 0 && idx >= qs.length;

  async function choose(i: number) {
    if (!cur || cur.my_choice !== null || sending) return;
    setSending(true);
    try {
      const r = await answerQuiz(cur.id, i);
      setQs(prev => prev.map(q => q.id === cur.id ? { ...q, my_choice: i, correct: r.correct, answer: r.answer, explanation: r.explanation } : q));
      if (r.bonus) toast(`만점! 보너스 +${r.bonus}P`, 'point');
    } catch (e: any) {
      toast(String(e?.message ?? '').includes('오늘') ? '오늘 문제가 아니에요. 새로고침 해줘' : '잠시 후 다시 해줘', 'error');
    }
    setSending(false);
  }

  async function next() {
    const n = idx + 1;
    setIdx(n);
    if (n >= qs.length) setRank(await fetchWeeklyRank());
  }

  const right = qs.filter(q => q.correct).length;
  const pts = qs.reduce((s, q) => s + (q.correct ? (isLineQ(q) ? 2 : 1) : 0), 0) + (qs.length > 0 && right === qs.length ? 3 : 0);

  return (
    <View style={[st.root, { paddingTop: insets.top }]}>
      <View style={st.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} hitSlop={12} accessibilityLabel="닫기"><Text style={st.close}>✕</Text></TouchableOpacity>
        <Text style={st.headerTitle}>오늘의 퀴즈</Text>
        <Text style={st.counter}>{qs.length && !done ? `${idx + 1} / ${qs.length}` : ''}</Text>
      </View>

      {loading ? <ActivityIndicator color={BLUE} style={{ marginTop: 60 }} /> : qs.length === 0 ? (
        <View style={{ alignItems: 'center', marginTop: 80 }}>
          <Text style={st.emptyTitle}>오늘 퀴즈를 준비하고 있어요</Text>
          <Text style={st.emptySub}>매일 5문제가 올라와요</Text>
        </View>
      ) : !done && cur ? (
        <View style={{ flex: 1 }}>
          <View style={st.progress}><View style={[st.progressFill, { width: `${((idx + (cur.my_choice !== null ? 1 : 0)) / qs.length) * 100}%` }]} /></View>
          <ScrollView contentContainerStyle={{ paddingBottom: 20 }}>
            <View style={st.qCard}>
              <Text style={[st.cat, { backgroundColor: CATEGORY_COLOR[cur.category].bg, color: CATEGORY_COLOR[cur.category].ink }]}>{CATEGORY_LABEL[cur.category]}</Text>
              <Text style={st.question}>{cur.question}</Text>
            </View>
            <View style={{ marginHorizontal: 18, marginTop: 14, gap: 10 }}>
              {cur.options.map((o, i) => {
                const answered = cur.my_choice !== null;
                const isAns = answered && i === cur.answer;
                const isWrongPick = answered && i === cur.my_choice && !cur.correct;
                return (
                  <TouchableOpacity key={i} activeOpacity={0.8} disabled={answered || sending} onPress={() => choose(i)}
                    style={[st.opt, isAns && { borderColor: '#22A06B', borderWidth: 2, backgroundColor: GREEN_BG },
                      isWrongPick && { borderColor: RED, borderWidth: 2, backgroundColor: RED_BG }]}>
                    <Text style={[st.optText, answered && !isAns && !isWrongPick && { color: '#A3A8C3' },
                      isAns && { color: GREEN, fontWeight: '800' }, isWrongPick && { color: RED, fontWeight: '800' }]}>
                      {['①', '②', '③', '④'][i]} {o}
                    </Text>
                    {isAns && <Text style={{ color: GREEN, fontWeight: '800' }}>정답</Text>}
                    {isWrongPick && <Text style={{ color: RED, fontWeight: '800' }}>내 답</Text>}
                  </TouchableOpacity>
                );
              })}
            </View>
            {cur.my_choice !== null && (
              <View style={[st.explain, { backgroundColor: cur.correct ? GREEN_BG : RED_BG }]}>
                <Text style={[st.explainTitle, { color: cur.correct ? GREEN : RED }]}>
                  {cur.correct ? `맞았어! +${isLineQ(cur) ? 2 : 1}P` : '아쉽다! 정답을 확인해 봐'}
                  {cur.correct && isLineQ(cur) ? <Text style={{ fontSize: 12, fontWeight: '700' }}>  (한 줄 문제)</Text> : null}
                </Text>
                {!!cur.explanation && <Text style={st.explainText}>{cur.explanation}</Text>}
              </View>
            )}
          </ScrollView>
          <View style={{ paddingHorizontal: 18, paddingBottom: insets.bottom + 16, gap: 8 }}>
            <TouchableOpacity style={[st.mainBtn, cur.my_choice === null && { opacity: 0.35 }]} disabled={cur.my_choice === null} onPress={next}>
              <Text style={st.mainBtnText}>{idx === qs.length - 1 ? '결과 보기' : '다음 문제'}</Text>
            </TouchableOpacity>
            <Text style={st.rule}>하루 한 번 · {qs.length}문제 · 고른 답은 바꿀 수 없어요</Text>
          </View>
        </View>
      ) : (
        <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 30 }}>
          <View style={st.scoreBox}>
            <Text style={st.scoreLabel}>오늘 점수</Text>
            <Text style={st.score}>{right} <Text style={st.scoreOf}>/ {qs.length}</Text></Text>
            <Text style={st.scorePts}>{pts > 0 ? `+${pts}P 받았어요` : '내일은 꼭 맞혀 보자!'}</Text>
            <Text style={st.scoreNote}>한 줄 문제 2P · 상식 1P · 만점 보너스 +3P</Text>
          </View>

          <View style={st.section}>
            <Text style={st.sectionTitle}>{showAll ? '전체 문제' : qs.some(q => !q.correct) ? '틀린 문제' : '전부 맞혔어!'}</Text>
            {qs.filter(q => showAll || !q.correct).map(q => (
              <View key={q.id} style={st.review}>
                <Text style={[st.cat, { backgroundColor: CATEGORY_COLOR[q.category].bg, color: CATEGORY_COLOR[q.category].ink }]}>{CATEGORY_LABEL[q.category]}</Text>
                <Text style={st.reviewQ}>{q.question}</Text>
                {!q.correct && q.my_choice !== null && <Text style={{ fontSize: 13.5, color: RED }}>내 답: {q.options[q.my_choice]}</Text>}
                {q.answer !== null && <Text style={{ fontSize: 13.5, color: GREEN, fontWeight: '700' }}>정답: {q.options[q.answer]}</Text>}
                {!!q.explanation && <Text style={st.reviewEx}>{q.explanation}</Text>}
              </View>
            ))}
            <TouchableOpacity onPress={() => setShowAll(v => !v)} hitSlop={8}>
              <Text style={st.toggle}>{showAll ? '틀린 문제만 보기' : '맞힌 문제까지 전부 보기 ›'}</Text>
            </TouchableOpacity>
          </View>

          <View style={st.section}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 8 }}>
              <Text style={st.sectionTitle}>이번 주 랭킹</Text>
              <Text style={{ fontSize: 12, color: FAINT }}>월요일에 새로 시작</Text>
            </View>
            <View style={st.rankBox}>
              {(rank?.top ?? []).map((r, i) => (
                <View key={i} style={[st.rankRow, i > 0 && { borderTopWidth: 1, borderTopColor: '#EEF0F8' }]}>
                  <Text style={[st.rankNo, { color: r.rank === 1 ? '#D9A400' : r.rank === 2 ? '#8C94B0' : r.rank === 3 ? '#B9774A' : FAINT }]}>{r.rank}</Text>
                  <Text style={[st.rankName, r.me && { color: BLUE, fontWeight: '800' }]}>{r.me ? `${r.nickname} (나)` : r.nickname}</Text>
                  <Text style={st.rankScore}>{r.score}문제</Text>
                </View>
              ))}
              {rank?.me && !rank.top.some(r => r.me) && (
                <View style={[st.rankRow, { borderTopWidth: 1, borderTopColor: '#DCE2FA', borderStyle: 'dashed' }]}>
                  <Text style={[st.rankNo, { color: BLUE }]}>{rank.me.rank}</Text>
                  <Text style={[st.rankName, { color: BLUE, fontWeight: '800' }]}>나</Text>
                  <Text style={[st.rankScore, { color: BLUE }]}>{rank.me.score}문제</Text>
                </View>
              )}
              {!rank?.top.length && <Text style={{ fontSize: 13, color: FAINT, paddingVertical: 12 }}>이번 주 첫 번째 도전자가 되어 봐!</Text>}
            </View>
          </View>

          <View style={{ paddingHorizontal: 18, marginTop: 24, gap: 8 }}>
            <TouchableOpacity style={[st.mainBtn, { backgroundColor: '#FFB938' }]} onPress={() => navigation.replace('Line')}>
              <Text style={[st.mainBtnText, { color: '#3A2410' }]}>오늘의 한 줄 보러 가기</Text>
            </TouchableOpacity>
            <Text style={st.rule}>내일 퀴즈 2문제는 오늘의 한 줄에서 나와요</Text>
          </View>
        </ScrollView>
      )}
    </View>
  );
}

const st = StyleSheet.create({
  root: { flex: 1, backgroundColor: BG },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, height: 52 },
  close: { fontSize: 22, color: INK, width: 40 },
  headerTitle: { fontSize: 18, fontWeight: '800', color: INK },
  counter: { fontFamily: FONT.pixEN, fontSize: 17, color: BLUE, width: 40, textAlign: 'right' },
  emptyTitle: { fontSize: 17, fontWeight: '800', color: INK },
  emptySub: { fontSize: 13, color: FAINT, marginTop: 6 },

  progress: { marginHorizontal: 20, marginTop: 4, height: 8, borderRadius: 4, backgroundColor: '#DCE2FA', overflow: 'hidden' },
  progressFill: { height: 8, backgroundColor: BLUE },
  qCard: { marginHorizontal: 18, marginTop: 20, backgroundColor: '#FFFFFF', borderRadius: 22, padding: 20, gap: 14 },
  cat: { alignSelf: 'flex-start', fontSize: 12, fontWeight: '800', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8, overflow: 'hidden' },
  question: { fontSize: 20, fontWeight: '800', color: INK, lineHeight: 29 },
  opt: { minHeight: 56, borderWidth: 1.5, borderColor: LINE, borderRadius: 16, backgroundColor: '#FFFFFF', paddingHorizontal: 18, paddingVertical: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  optText: { flex: 1, fontSize: 15, fontWeight: '700', color: INK },
  explain: { marginHorizontal: 18, marginTop: 14, borderRadius: 16, padding: 16, gap: 6 },
  explainTitle: { fontSize: 15, fontWeight: '800' },
  explainText: { fontSize: 13.5, lineHeight: 21, color: '#3D4466' },
  mainBtn: { height: 54, borderRadius: 16, backgroundColor: BLUE, alignItems: 'center', justifyContent: 'center' },
  mainBtnText: { color: '#FFFFFF', fontSize: 16, fontWeight: '800' },
  rule: { textAlign: 'center', fontSize: 12, color: FAINT },

  scoreBox: { marginHorizontal: 18, marginTop: 6, backgroundColor: BLUE, borderRadius: 24, paddingVertical: 26, alignItems: 'center', gap: 6 },
  scoreLabel: { fontSize: 13, fontWeight: '700', color: '#C9D2FF' },
  score: { fontFamily: FONT.pixEN, fontSize: 54, color: '#FFFFFF' },
  scoreOf: { fontSize: 28, color: '#AAB6F5' },
  scorePts: { fontSize: 16, fontWeight: '800', color: '#FFE08A' },
  scoreNote: { fontSize: 12.5, color: '#C9D2FF' },
  section: { paddingHorizontal: 18, marginTop: 22, gap: 10 },
  sectionTitle: { fontSize: 17, fontWeight: '800', color: INK },
  review: { backgroundColor: '#FFFFFF', borderRadius: 18, padding: 16, gap: 8 },
  reviewQ: { fontSize: 15, fontWeight: '800', color: INK, lineHeight: 22 },
  reviewEx: { fontSize: 13, lineHeight: 20, color: SUB, paddingTop: 8, borderTopWidth: 1, borderTopColor: '#EEF0F8' },
  toggle: { textAlign: 'center', fontSize: 12.5, color: FAINT },
  rankBox: { backgroundColor: '#FFFFFF', borderRadius: 18, paddingHorizontal: 16, paddingVertical: 4 },
  rankRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 11 },
  rankNo: { fontFamily: FONT.pixEN, fontSize: 18, width: 26 },
  rankName: { flex: 1, fontSize: 14.5, fontWeight: '700', color: INK },
  rankScore: { fontSize: 13, color: SUB },
});
