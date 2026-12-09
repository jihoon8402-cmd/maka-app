// 밸런스 게임 — 오늘 질문(또는 지난 질문) 보기 · 투표 · 이유 한 줄
import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator, NativeScrollEvent, NativeSyntheticEvent, Platform,
  ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { RouteProp, useFocusEffect, useNavigation, useRoute } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { MainStackParamList } from '../navigation/types';
import { supabase } from '../services/supabase';
import {
  BalanceComment, BalancePast, BalanceQuestion, BalanceSummary, addComment, fetchComments, fetchLatestQuestion,
  fetchPast, fetchQuestion, fetchSummary, formatQDate, kstToday, likeComment, vote,
} from '../services/balance';
import { checkContent } from '../utils/contentFilter';
import { showReportDialog } from '../utils/report';
import { FONT } from '../theme/arcade';
import { toast } from '../components/Toast';
import { appAlert } from '../components/Dialog';
import { KeyboardView } from '../components/KeyboardView';
import AnimatedBackground from '../components/AnimatedBackground';

type Nav = StackNavigationProp<MainStackParamList>;
const INK = '#1F1B33', SUB = '#6B6585', FAINT = '#8A84A8', LINE = '#EFEDF5', PURPLE = '#4B3F8C', DEEP = '#2E2660', PINK = '#FF8FA8';
const PAGE = 20;

export default function BalanceScreen() {
  const navigation = useNavigation<Nav>();
  const route = useRoute<RouteProp<MainStackParamList, 'Balance'>>();
  const qid = route.params?.id;

  const [q, setQ] = useState<BalanceQuestion | null>(null);
  const [sum, setSum] = useState<BalanceSummary>({ a: 0, b: 0, mine: null });
  const [order, setOrder] = useState<'likes' | 'new'>('likes');
  const [comments, setComments] = useState<BalanceComment[]>([]);
  const [hasMore, setHasMore] = useState(true);
  const [moreLoading, setMoreLoading] = useState(false);
  const [past, setPast] = useState<BalancePast[]>([]);
  const [loading, setLoading] = useState(true);
  const [voting, setVoting] = useState(false);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);

  const isToday = !!q && q.publish_date === kstToday();
  const total = sum.a + sum.b;
  const pctA = total ? Math.round((sum.a / total) * 100) : 0;
  const pctB = total ? 100 - pctA : 0;
  const showResult = !!sum.mine || !isToday;

  const loadComments = useCallback(async (id: string, ord: 'likes' | 'new') => {
    const list = await fetchComments(id, ord, PAGE, 0);
    setComments(list); setHasMore(list.length === PAGE);
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    const question = qid ? await fetchQuestion(qid) : await fetchLatestQuestion();
    setQ(question);
    if (question) {
      const [s, p] = await Promise.all([fetchSummary(question.id), fetchPast(10)]);
      setSum(s); setPast(p.filter(x => x.id !== question.id));
      await loadComments(question.id, order);
    }
    setLoading(false);
  }, [qid, order, loadComments]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  async function onVote(choice: 'A' | 'B') {
    if (!q || voting) return;
    setVoting(true);
    const { error } = await vote(q.id, choice);
    setVoting(false);
    if (error) { toast(error.message.includes('마감') ? '투표가 마감됐어요.' : '투표하지 못했어요. 다시 해 볼래?', 'error'); return; }
    setSum(await fetchSummary(q.id));
    await loadComments(q.id, order);
  }

  async function onSend() {
    if (!q || sending) return;
    const v = text.trim();
    if (v.length < 2) return;
    const chk = checkContent(v);
    if (!chk.ok) { toast(chk.reason ?? '쓸 수 없는 표현이 있어요.', 'error'); return; }
    setSending(true);
    const { error } = await addComment(q.id, v);
    setSending(false);
    if (error) { toast('등록하지 못했어요. 다시 해 볼래?', 'error'); return; }
    setText('');
    await loadComments(q.id, order);
  }

  async function onLike(c: BalanceComment) {
    if (c.liked || c.mine) return;
    setComments(list => list.map(x => x.id === c.id ? { ...x, liked: true, likes: x.likes + 1 } : x));
    const { data } = await likeComment(c.id);
    if (data && data.success === false) setComments(list => list.map(x => x.id === c.id ? { ...x, liked: true, likes: x.likes - 1 } : x));
  }

  function onLongPress(c: BalanceComment) {
    if (c.mine) {
      appAlert('내 이유', '이 글을 지울까요?', [
        { text: '취소', style: 'cancel' },
        { text: '지우기', style: 'destructive', onPress: async () => {
          await supabase.from('balance_comments').delete().eq('id', c.id);
          setComments(list => list.filter(x => x.id !== c.id));
        } },
      ]);
    } else {
      showReportDialog('balance_comment', c.id);
    }
  }

  async function changeOrder(o: 'likes' | 'new') {
    if (!q || o === order) return;
    setOrder(o);
    await loadComments(q.id, o);
  }

  async function loadMore() {
    if (!q || !hasMore || moreLoading) return;
    setMoreLoading(true);
    const list = await fetchComments(q.id, order, PAGE, comments.length);
    setComments(prev => [...prev, ...list]); setHasMore(list.length === PAGE); setMoreLoading(false);
  }

  function onScroll(e: NativeSyntheticEvent<NativeScrollEvent>) {
    const { layoutMeasurement, contentOffset, contentSize } = e.nativeEvent;
    if (layoutMeasurement.height + contentOffset.y >= contentSize.height - 400) loadMore();
  }

  const best = order === 'likes' ? comments.filter(c => c.likes > 0).slice(0, 3) : [];
  const rest = comments.filter(c => !best.includes(c));

  return (
    <View style={st.root}>
      <AnimatedBackground soft />
      <StatusBar style="dark" />
      <SafeAreaView style={{ flex: 1 }} edges={['top', 'bottom']}>
        <View style={st.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={st.back} accessibilityLabel="뒤로"><Text style={st.backIcon}>‹</Text></TouchableOpacity>
          <Text style={st.headerTitle}>밸런스 게임</Text>
        </View>

        {loading && <View style={st.center}><ActivityIndicator color={PURPLE} size="large" /></View>}
        {!loading && !q && (
          <View style={st.center}>
            <Text style={st.emptyBig}>첫 밸런스 게임을 준비하고 있어요</Text>
            <Text style={st.emptySmall}>월 · 화 · 금마다 새 질문이 올라와요</Text>
          </View>
        )}

        {!loading && q && (
          <KeyboardView style={{ flex: 1 }}>
            <ScrollView contentContainerStyle={{ paddingBottom: 30 }} onScroll={onScroll} scrollEventThrottle={300} keyboardShouldPersistTaps="handled">
              {/* 질문 카드 */}
              <View style={st.card}>
                <Text style={st.cardTag}>{formatQDate(q.publish_date)} · {isToday ? '오늘의 밸런스 게임' : '지난 밸런스 게임'}</Text>
                <Text style={st.cardQ}>{q.question}</Text>

                {!showResult ? (
                  <>
                    <TouchableOpacity style={[st.pick, { backgroundColor: '#FFFFFF' }]} onPress={() => onVote('A')} disabled={voting}>
                      <View style={[st.pickDot, { backgroundColor: '#ECE8F7' }]}><Text style={[st.pickDotText, { color: DEEP }]}>A</Text></View>
                      <Text style={[st.pickText, { color: DEEP }]}>{q.option_a}</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={[st.pick, { backgroundColor: PINK }]} onPress={() => onVote('B')} disabled={voting}>
                      <View style={[st.pickDot, { backgroundColor: 'rgba(255,255,255,0.6)' }]}><Text style={[st.pickDotText, { color: '#3B0A1C' }]}>B</Text></View>
                      <Text style={[st.pickText, { color: '#3B0A1C' }]}>{q.option_b}</Text>
                    </TouchableOpacity>
                    <Text style={st.cardNote}>고르면 +2P · 친구들 선택 비율이 보여요 · 한 번 고르면 못 바꿔요</Text>
                  </>
                ) : (
                  <>
                    <ResultBar label={`A · ${q.option_a}`} pct={pctA} mine={sum.mine === 'A'} color="rgba(255,255,255,0.28)" ink="#FFFFFF" />
                    <ResultBar label={`B · ${q.option_b}`} pct={pctB} mine={sum.mine === 'B'} color={PINK} ink="#3B0A1C" />
                    <Text style={st.cardNote}>
                      {total}명 참여 · {isToday ? '오늘 자정에 투표 마감' : '투표 마감'}{sum.mine ? ' · 내 선택은 바꿀 수 없어요' : ''}
                    </Text>
                  </>
                )}
              </View>

              {/* 이유 */}
              {isToday && !sum.mine ? (
                <View style={st.lock}>
                  <Text style={st.lockBig}>고르고 나면 친구들 이유가 보여요</Text>
                  <Text style={st.lockSmall}>먼저 고르면 결과를 미리 볼 수 없게 했어요</Text>
                </View>
              ) : (
                <View style={st.section}>
                  <View style={st.rowBetween}>
                    <Text style={st.sectionTitle}>왜 골랐어?</Text>
                    <View style={{ flexDirection: 'row', gap: 10 }}>
                      <TouchableOpacity onPress={() => changeOrder('likes')}><Text style={[st.order, order === 'likes' && st.orderOn]}>공감순</Text></TouchableOpacity>
                      <TouchableOpacity onPress={() => changeOrder('new')}><Text style={[st.order, order === 'new' && st.orderOn]}>최신순</Text></TouchableOpacity>
                    </View>
                  </View>

                  {sum.mine ? (
                    <View style={st.inputRow}>
                      <TextInput style={st.input} value={text} onChangeText={setText} maxLength={200} multiline
                        placeholder={`${sum.mine}를 고른 이유를 한 줄로 (최대 200자 · +3P)`} placeholderTextColor="#A9A4C2" />
                      <TouchableOpacity style={[st.send, (!text.trim() || sending) && { opacity: 0.4 }]} onPress={onSend} disabled={!text.trim() || sending}>
                        {sending ? <ActivityIndicator color="#fff" size="small" /> : <Text style={st.sendText}>등록</Text>}
                      </TouchableOpacity>
                    </View>
                  ) : (
                    <Text style={st.hint}>이 질문엔 투표하지 않아서 이유를 쓸 수 없어요</Text>
                  )}

                  {best.length > 0 && <Text style={st.bestLabel}>베스트 · 공감 1위는 마감 때 +10P</Text>}
                  {best.map((c, i) => <CommentRow key={c.id} c={c} rank={i + 1} onLike={onLike} onLong={onLongPress} />)}

                  {rest.length > 0 && best.length > 0 && <Text style={st.allLabel}>전체 이유</Text>}
                  {rest.map(c => <CommentRow key={c.id} c={c} onLike={onLike} onLong={onLongPress} />)}

                  {comments.length === 0 && <Text style={st.hint}>아직 이유가 없어요. 첫 번째로 써 볼래?</Text>}
                  {moreLoading && <ActivityIndicator color={PURPLE} style={{ paddingVertical: 12 }} />}
                  {comments.length > 0 && <Text style={st.tip}>내 글은 길게 눌러 지우고, 다른 글은 길게 눌러 신고할 수 있어요</Text>}
                </View>
              )}

              {/* 지난 밸런스 게임 */}
              {past.length > 0 && (
                <View style={st.section}>
                  <Text style={st.sectionTitle}>지난 밸런스 게임</Text>
                  <Text style={st.hint}>투표는 마감됐지만, 들어가서 이야기는 계속할 수 있어요</Text>
                  {past.map(p => {
                    const t = p.a + p.b; const a = t ? Math.round((p.a / t) * 100) : 50;
                    return (
                      <TouchableOpacity key={p.id} style={st.pastRow} onPress={() => navigation.push('Balance', { id: p.id })}>
                        <Text style={st.pastDate}>{formatQDate(p.publish_date)}</Text>
                        <Text style={st.pastQ} numberOfLines={1}>{p.question}</Text>
                        <View style={st.pastBar}>
                          <View style={{ width: `${a}%`, backgroundColor: PURPLE }} />
                          <View style={{ flex: 1, backgroundColor: PINK }} />
                        </View>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              )}
            </ScrollView>
          </KeyboardView>
        )}
      </SafeAreaView>
    </View>
  );
}

function ResultBar({ label, pct, mine, color, ink }: { label: string; pct: number; mine: boolean; color: string; ink: string }) {
  return (
    <View style={[st.result, mine && { borderColor: PINK, borderWidth: 2 }]}>
      <View style={[StyleSheet.absoluteFillObject, { width: `${pct}%`, backgroundColor: color }]} />
      <Text style={[st.resultText, { color: pct > 40 ? ink : '#FFFFFF' }]} numberOfLines={1}>{label}{mine ? '  ✓ 내 선택' : ''}</Text>
      <Text style={[st.resultPct, { color: pct > 85 ? ink : '#FFFFFF' }]}>{pct}%</Text>
    </View>
  );
}

function CommentRow({ c, rank, onLike, onLong }: { c: BalanceComment; rank?: number; onLike: (c: BalanceComment) => void; onLong: (c: BalanceComment) => void }) {
  const isA = c.side === 'A';
  return (
    <TouchableOpacity activeOpacity={0.8} onLongPress={() => onLong(c)} style={[st.cmt, rank ? st.cmtBest : null]}>
      {rank ? <Text style={st.rank}>{rank}</Text> : null}
      <View style={[st.side, { backgroundColor: isA ? '#ECE8F7' : '#FFD6E0' }]}><Text style={[st.sideText, { color: isA ? PURPLE : '#9A2A4A' }]}>{c.side}</Text></View>
      <View style={{ flex: 1, gap: 3 }}>
        <Text style={st.cmtText}>{c.content}</Text>
        <Text style={st.cmtName}>{c.nickname}{c.mine ? ' (나)' : ''}</Text>
      </View>
      <TouchableOpacity onPress={() => onLike(c)} disabled={c.liked || c.mine} accessibilityLabel={`공감 ${c.likes}`}
        style={[st.like, c.liked && st.likeOn]}>
        <Text style={[st.likeText, c.liked && { color: '#fff' }]}>♡ {c.likes}</Text>
      </TouchableOpacity>
    </TouchableOpacity>
  );
}

const st = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#FFFFFF' },
  header: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 6 },
  back: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  backIcon: { fontSize: 32, lineHeight: 34, marginTop: -3, color: INK },
  headerTitle: { fontSize: 18, fontWeight: '800', color: INK },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 6, padding: 24 },
  emptyBig: { fontSize: 17, fontWeight: '800', color: INK },
  emptySmall: { fontSize: 13, color: FAINT },

  card: { marginHorizontal: 18, marginTop: 4, borderRadius: 22, backgroundColor: DEEP, padding: 20, gap: 12 },
  cardTag: { fontSize: 12, fontWeight: '800', color: '#FFE08A' },
  cardQ: { fontSize: 22, fontWeight: '800', color: '#FFFFFF', lineHeight: 30, marginBottom: 4 },
  pick: { minHeight: 72, borderRadius: 16, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 12 },
  pickDot: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  pickDotText: { fontSize: 14, fontWeight: '800' },
  pickText: { flex: 1, fontSize: 17, fontWeight: '800' },
  cardNote: { fontSize: 12, color: 'rgba(255,255,255,0.72)', lineHeight: 18 },
  result: { height: 60, borderRadius: 16, overflow: 'hidden', backgroundColor: 'rgba(255,255,255,0.1)', flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, gap: 8 },
  resultText: { flex: 1, fontSize: 15, fontWeight: '800' },
  resultPct: { fontFamily: FONT.en, fontSize: 20 },

  lock: { marginHorizontal: 18, marginTop: 18, borderRadius: 18, backgroundColor: '#F6F5FA', padding: 22, alignItems: 'center', gap: 6 },
  lockBig: { fontSize: 15, fontWeight: '800', color: '#3A3552' },
  lockSmall: { fontSize: 13, color: FAINT },

  section: { paddingHorizontal: 18, paddingTop: 24, gap: 10 },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  sectionTitle: { fontSize: 17, fontWeight: '800', color: INK },
  order: { fontSize: 13, fontWeight: '700', color: '#A9A4C2' },
  orderOn: { color: PURPLE },
  inputRow: { flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 14, backgroundColor: '#F4F2FA', paddingLeft: 14, paddingRight: 6, paddingVertical: 6 },
  input: { flex: 1, fontSize: 15, color: INK, maxHeight: 96, paddingVertical: 6 },
  send: { height: 38, paddingHorizontal: 14, borderRadius: 10, backgroundColor: PURPLE, alignItems: 'center', justifyContent: 'center' },
  sendText: { fontSize: 14, fontWeight: '800', color: '#FFFFFF' },
  hint: { fontSize: 13, color: FAINT },
  bestLabel: { fontSize: 12, fontWeight: '800', color: '#9A2A4A', marginTop: 6 },
  allLabel: { fontSize: 12, fontWeight: '800', color: FAINT, marginTop: 8 },
  tip: { fontSize: 11.5, color: '#A9A4C2', textAlign: 'center', paddingVertical: 8 },

  cmt: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, paddingVertical: 12, borderTopWidth: 1, borderTopColor: LINE },
  cmtBest: { borderTopWidth: 0, backgroundColor: '#FFF7F9', borderRadius: 14, paddingHorizontal: 12 },
  rank: { width: 14, fontFamily: FONT.en, fontSize: 16, color: '#FF6F91' },
  side: { width: 24, height: 24, borderRadius: 7, alignItems: 'center', justifyContent: 'center' },
  sideText: { fontSize: 12, fontWeight: '800' },
  cmtText: { fontSize: 14.5, lineHeight: 21, color: '#2E2A40' },
  cmtName: { fontSize: 12, color: FAINT },
  like: { minWidth: 54, height: 32, borderRadius: 16, borderWidth: 1.5, borderColor: '#FFC2CF', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 10, backgroundColor: '#fff' },
  likeOn: { backgroundColor: PINK, borderColor: PINK },
  likeText: { fontSize: 12.5, fontWeight: '800', color: '#9A2A4A' },

  pastRow: { gap: 6, paddingVertical: 12, borderTopWidth: 1, borderTopColor: LINE },
  pastDate: { fontSize: 12, color: FAINT },
  pastQ: { fontSize: 15, fontWeight: '700', color: INK },
  pastBar: { flexDirection: 'row', height: 8, borderRadius: 4, overflow: 'hidden' },
});
