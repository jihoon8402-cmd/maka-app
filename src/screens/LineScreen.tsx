// 오늘의 한 줄: 영어 1문장 + 사자성어 1개 → 내일 퀴즈에 나와요
import React, { useCallback, useState } from 'react';
import { ActivityIndicator, RefreshControl, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FONT } from '../theme/arcade';
import { kstToday } from '../services/balance';
import { DailyLine, fetchLine, fetchPastLines, fetchQuizToday, fetchTodayLine, formatDay } from '../services/daily';
import AnimatedBackground from '../components/AnimatedBackground';

const BG = '#FFF8EC', INK = '#2B2118', SUB = '#6B5A49', FAINT = '#9C8064', BROWN = '#8A4B0F', AMBER = '#C77A1E', CHIP = '#FFF3DF';

export default function LineScreen({ navigation, route }: any) {
  const insets = useSafeAreaInsets();
  const lineId: string | undefined = route?.params?.id;
  const [line, setLine] = useState<DailyLine | null>(null);
  const [past, setPast] = useState<Awaited<ReturnType<typeof fetchPastLines>>>([]);
  const [streak, setStreak] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    const [l, p] = await Promise.all([lineId ? fetchLine(lineId) : fetchTodayLine(), fetchPastLines()]);
    setLine(l); setPast(p);
    try { setStreak((await fetchQuizToday()).streak); } catch { /* 퀴즈 SQL 전이면 0 */ }
    setLoading(false);
  }, [lineId]);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  const isToday = line?.publish_date === kstToday();

  return (
    <View style={[st.root, { paddingTop: insets.top }]}>
      <AnimatedBackground soft />
      <View style={st.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} hitSlop={12} accessibilityLabel="뒤로"><Text style={st.back}>‹</Text></TouchableOpacity>
        <Text style={st.headerTitle}>{lineId ? '지난 한 줄' : '오늘의 한 줄'}</Text>
        {streak > 0 ? <Text style={st.streak}>퀴즈 연속 {streak}일</Text> : <View style={{ width: 24 }} />}
      </View>

      {loading ? <ActivityIndicator color={BROWN} style={{ marginTop: 60 }} /> : !line ? (
        <View style={{ alignItems: 'center', marginTop: 80 }}>
          <Text style={st.emptyTitle}>오늘의 한 줄을 준비하고 있어요</Text>
          <Text style={st.emptySub}>매일 아침 새 문장이 올라와요</Text>
        </View>
      ) : (
        <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 40 }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={async () => { setRefreshing(true); await load(); setRefreshing(false); }} />}>
          <Text style={st.date}>{formatDay(line.publish_date)}</Text>

          {/* 영어 */}
          <View style={st.card}>
            <Text style={st.label}>ENGLISH</Text>
            <Text style={st.sentence}>{line.en_sentence}</Text>
            <Text style={st.meaning}>{line.en_meaning}</Text>
            <View style={st.speakRow}>
              <View style={st.speakBtn}><Text style={st.speakText}>발음 듣기</Text></View>
              <Text style={st.speakSoon}>다음 업데이트에 나와요</Text>
            </View>
            {(line.en_words.length > 0 || !!line.en_example) && (
              <View style={st.divider}>
                {line.en_words.length > 0 && (
                  <>
                    <Text style={st.smallLabel}>단어</Text>
                    <View style={st.wordRow}>
                      {line.en_words.map((w, i) => (
                        <Text key={i} style={st.word}><Text style={{ fontWeight: '800', color: INK }}>{w.w}</Text>  {w.m}</Text>
                      ))}
                    </View>
                  </>
                )}
                {!!line.en_example && (
                  <>
                    <Text style={[st.smallLabel, { marginTop: 10 }]}>이럴 때 써요</Text>
                    <Text style={st.example}>{line.en_example}</Text>
                  </>
                )}
              </View>
            )}
          </View>

          {/* 사자성어 */}
          <View style={[st.card, { marginTop: 14 }]}>
            <Text style={[st.label, { fontFamily: undefined, fontWeight: '800', letterSpacing: 0 }]}>오늘의 사자성어</Text>
            <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 12, flexWrap: 'wrap' }}>
              <Text style={st.hanja}>{line.idiom_hanja}</Text>
              <Text style={st.reading}>{line.idiom_reading}</Text>
            </View>
            <View style={st.charRow}>
              {line.idiom_chars.map((c, i) => (
                <View key={i} style={st.charBox}>
                  <Text style={st.char}>{c.c}</Text>
                  <Text style={st.charRead}>{c.r}</Text>
                </View>
              ))}
            </View>
            <Text style={st.idiomMeaning}>{line.idiom_meaning}</Text>
            {!!line.idiom_example && <Text style={st.idiomEx}>예) {line.idiom_example}</Text>}
          </View>

          {/* 내일 퀴즈 안내 */}
          {isToday && (
            <TouchableOpacity activeOpacity={0.85} style={st.quizBox} onPress={() => navigation.navigate('Quiz')}>
              <View style={{ flex: 1, gap: 4 }}>
                <Text style={st.quizTitle}>내일 퀴즈에 나와요</Text>
                <Text style={st.quizSub}>한 줄 문제는 맞히면 2P · 상식 문제는 1P · 오늘 퀴즈 풀러 가기 ›</Text>
              </View>
              <Text style={st.quizP}>2P</Text>
            </TouchableOpacity>
          )}

          {/* 지난 한 줄 */}
          {past.filter(p => p.id !== line.id).length > 0 && (
            <View style={{ paddingHorizontal: 18, marginTop: 26 }}>
              <Text style={st.pastTitle}>지난 한 줄</Text>
              {past.filter(p => p.id !== line.id).map(p => (
                <TouchableOpacity key={p.id} style={st.pastRow} onPress={() => navigation.push('Line', { id: p.id })}>
                  <Text style={st.pastDate}>{p.publish_date.slice(5).replace('-', '.').replace(/^0/, '')}</Text>
                  <Text style={st.pastEn} numberOfLines={1}>{p.en_sentence}</Text>
                  <Text style={st.pastIdiom}>{p.idiom_reading}</Text>
                </TouchableOpacity>
              ))}
            </View>
          )}
        </ScrollView>
      )}
    </View>
  );
}

const st = StyleSheet.create({
  root: { flex: 1, backgroundColor: BG },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, height: 52 },
  back: { fontSize: 32, color: INK, lineHeight: 34 },
  headerTitle: { fontSize: 18, fontWeight: '800', color: INK },
  streak: { fontSize: 12, fontWeight: '800', color: BROWN, backgroundColor: '#FFE7BF', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 12, overflow: 'hidden' },
  emptyTitle: { fontSize: 17, fontWeight: '800', color: INK },
  emptySub: { fontSize: 13, color: FAINT, marginTop: 6 },
  date: { paddingHorizontal: 20, paddingTop: 2, paddingBottom: 10, fontSize: 13, fontWeight: '700', color: FAINT },

  card: { marginHorizontal: 18, backgroundColor: '#FFFFFF', borderRadius: 22, padding: 20, gap: 12, shadowColor: BROWN, shadowOpacity: 0.08, shadowRadius: 10, shadowOffset: { width: 0, height: 2 }, elevation: 2 },
  label: { fontFamily: FONT.pixEN, fontSize: 13, color: AMBER, letterSpacing: 1 },
  sentence: { fontSize: 26, fontWeight: '800', color: INK, lineHeight: 34 },
  meaning: { fontSize: 15, color: SUB },
  speakRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  speakBtn: { height: 40, paddingHorizontal: 16, borderRadius: 12, backgroundColor: '#F1E6D6', alignItems: 'center', justifyContent: 'center' },
  speakText: { fontSize: 14, fontWeight: '800', color: '#B39C84' },
  speakSoon: { fontSize: 12, color: '#B39C84' },
  divider: { borderTopWidth: 1, borderTopColor: '#F3EADB', paddingTop: 12 },
  smallLabel: { fontSize: 12, fontWeight: '800', color: FAINT, marginBottom: 6 },
  wordRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  word: { fontSize: 13, color: SUB, backgroundColor: CHIP, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 10, overflow: 'hidden' },
  example: { fontSize: 13.5, lineHeight: 22, color: '#4A3D30' },

  hanja: { fontSize: 36, fontWeight: '700', color: INK, letterSpacing: 4 },
  reading: { fontSize: 18, fontWeight: '800', color: SUB },
  charRow: { flexDirection: 'row', gap: 6 },
  charBox: { flex: 1, backgroundColor: CHIP, borderRadius: 12, paddingVertical: 10, alignItems: 'center', gap: 4 },
  char: { fontSize: 22, fontWeight: '700', color: INK },
  charRead: { fontSize: 11.5, color: SUB },
  idiomMeaning: { fontSize: 15, lineHeight: 23, color: INK },
  idiomEx: { fontSize: 13, lineHeight: 20, color: SUB },

  quizBox: { marginHorizontal: 18, marginTop: 18, backgroundColor: '#EEF2FF', borderRadius: 16, padding: 16, flexDirection: 'row', alignItems: 'center', gap: 12 },
  quizTitle: { fontSize: 14.5, fontWeight: '800', color: '#1F2F8A' },
  quizSub: { fontSize: 12.5, color: '#4A5280', lineHeight: 18 },
  quizP: { fontFamily: FONT.pixEN, fontSize: 22, color: '#3046C5' },

  pastTitle: { fontSize: 17, fontWeight: '800', color: INK, marginBottom: 6 },
  pastRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 13, borderTopWidth: 1, borderTopColor: '#F0E4D2' },
  pastDate: { fontSize: 12, color: FAINT, width: 38 },
  pastEn: { flex: 1, fontSize: 14.5, fontWeight: '700', color: INK },
  pastIdiom: { fontSize: 12, color: FAINT },
});
