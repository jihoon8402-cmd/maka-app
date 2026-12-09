// 토론 메인: 주제 → 입장별 현황 → 내 글 쓰기/고치기 → 베스트 3 → 글 목록(무한 스크롤) → 지난 토론
import React, { useCallback, useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, RefreshControl,
  NativeScrollEvent, NativeSyntheticEvent,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MK, FONT } from '../theme/arcade';
import {
  DebateTopic, DebateSummary, DebatePostItem, DebatePast, Stance,
  STANCE_LABEL, STANCE_COLOR, DEBATE_COLOR,
  fetchLatestTopic, fetchTopic, fetchSummary, fetchPosts, fetchPast, formatRange, isOpen,
} from '../services/debate';
import AnimatedBackground from '../components/AnimatedBackground';

const PAGE = 20;

function timeAgo(iso: string) {
  const m = Math.floor((Date.now() - new Date(iso).getTime()) / 60000);
  if (m < 1) return '방금';
  if (m < 60) return `${m}분 전`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}시간 전`;
  return `${Math.floor(h / 24)}일 전`;
}

export function StanceTag({ stance }: { stance: Stance | null }) {
  if (!stance) return null;
  const c = STANCE_COLOR[stance];
  return (
    <View style={[s.tag, { backgroundColor: c.bg }]}>
      <Text style={[s.tagText, { color: c.ink }]}>{STANCE_LABEL[stance]}</Text>
    </View>
  );
}

export default function DebateScreen({ navigation, route }: any) {
  const insets = useSafeAreaInsets();
  const topicId: string | undefined = route?.params?.id;

  const [topic, setTopic] = useState<DebateTopic | null>(null);
  const [sum, setSum] = useState<DebateSummary | null>(null);
  const [filter, setFilter] = useState<Stance | null>(null);
  const [order, setOrder] = useState<'likes' | 'new'>('likes');
  const [posts, setPosts] = useState<DebatePostItem[]>([]);
  const [past, setPast] = useState<DebatePast[]>([]);
  const [loading, setLoading] = useState(true);
  const [more, setMore] = useState(false);
  const [done, setDone] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const loadPosts = useCallback(async (t: DebateTopic, f: Stance | null, o: 'likes' | 'new') => {
    const rows = await fetchPosts(t.id, f, o, 0, PAGE);
    setPosts(rows);
    setDone(rows.length < PAGE);
  }, []);

  const loadAll = useCallback(async () => {
    const t = topicId ? await fetchTopic(topicId) : await fetchLatestTopic();
    setTopic(t);
    if (t) {
      const [sm] = await Promise.all([fetchSummary(t.id), loadPosts(t, filter, order)]);
      setSum(sm);
    }
    setPast(await fetchPast());
    setLoading(false);
  }, [topicId, filter, order, loadPosts]);

  useFocusEffect(useCallback(() => { loadAll(); }, [loadAll]));

  const changeView = async (f: Stance | null, o: 'likes' | 'new') => {
    setFilter(f); setOrder(o);
    if (topic) await loadPosts(topic, f, o);
  };

  const loadMore = async () => {
    if (!topic || more || done) return;
    setMore(true);
    const rows = await fetchPosts(topic.id, filter, order, posts.length, PAGE);
    setPosts(prev => [...prev, ...rows]);
    setDone(rows.length < PAGE);
    setMore(false);
  };

  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const { layoutMeasurement, contentOffset, contentSize } = e.nativeEvent;
    if (layoutMeasurement.height + contentOffset.y >= contentSize.height - 300) loadMore();
  };

  const onRefresh = async () => { setRefreshing(true); await loadAll(); setRefreshing(false); };

  const open = topic ? isOpen(topic) : false;
  const total = sum ? sum.pro + sum.con + sum.mid : 0;
  const pct = (n: number) => (total ? Math.round((n / total) * 100) : 0);

  // 베스트 3: 공감순 + 전체 보기일 때, 공감 1개 이상
  const showBest = order === 'likes' && filter === null;
  const best = showBest ? posts.filter(p => p.likes > 0 && p.is_long).slice(0, 3) : [];
  const rest = showBest ? posts.filter(p => !best.includes(p)) : posts;

  return (
    <View style={[s.wrap, { paddingTop: insets.top }]}>
      <AnimatedBackground soft />
      <View style={s.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} hitSlop={12}>
          <Text style={s.back}>‹</Text>
        </TouchableOpacity>
        <Text style={s.headerTitle}>토론</Text>
        <View style={{ width: 24 }} />
      </View>

      {loading ? (
        <ActivityIndicator style={{ marginTop: 60 }} color={DEBATE_COLOR} />
      ) : (
        <ScrollView
          contentContainerStyle={{ paddingBottom: insets.bottom + 40 }}
          onScroll={onScroll}
          scrollEventThrottle={200}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        >
          {!topic ? (
            <View style={s.empty}>
              <Text style={s.emptyTitle}>아직 열린 토론이 없어요</Text>
              <Text style={s.emptySub}>토론은 수·목, 토·일에 열려요</Text>
            </View>
          ) : (
            <>
              {/* 주제 */}
              <View style={s.topicBox}>
                <View style={s.topicTop}>
                  <Text style={s.topicDate}>{formatRange(topic.start_date, topic.end_date)}</Text>
                  <View style={[s.state, !open && { backgroundColor: 'rgba(255,255,255,0.15)' }]}>
                    <Text style={[s.stateText, !open && { color: '#fff' }]}>{open ? '진행 중' : '마감'}</Text>
                  </View>
                </View>
                <Text style={s.topic}>{topic.topic}</Text>
                {!!topic.description && <Text style={s.desc}>{topic.description}</Text>}

                {/* 입장 현황 */}
                {sum && total > 0 && (
                  <View style={{ marginTop: 16 }}>
                    <View style={s.bar}>
                      {sum.pro > 0 && <View style={{ flex: sum.pro, backgroundColor: '#5FD3B0' }} />}
                      {sum.mid > 0 && <View style={{ flex: sum.mid, backgroundColor: '#C9C3E3' }} />}
                      {sum.con > 0 && <View style={{ flex: sum.con, backgroundColor: '#FF8FA8' }} />}
                    </View>
                    <View style={s.barLabels}>
                      <Text style={s.barLabel}>찬성 {pct(sum.pro)}%</Text>
                      <Text style={s.barLabel}>잘 모르겠어 {pct(sum.mid)}%</Text>
                      <Text style={s.barLabel}>반대 {pct(sum.con)}%</Text>
                    </View>
                  </View>
                )}
                <Text style={s.count}>글 {total}개</Text>
              </View>

              {/* 내 글 */}
              {open ? (
                <TouchableOpacity
                  style={s.writeBtn}
                  activeOpacity={0.85}
                  onPress={() => navigation.navigate('DebateWrite', { topicId: topic.id })}
                >
                  <Text style={s.writeText}>{sum?.mine ? '내 글 고치기' : '내 생각 쓰기'}</Text>
                </TouchableOpacity>
              ) : sum?.mine ? (
                <TouchableOpacity
                  style={[s.writeBtn, { backgroundColor: '#fff', borderWidth: 1, borderColor: MK.line }]}
                  onPress={() => navigation.navigate('DebateRead', { id: sum.mine })}
                >
                  <Text style={[s.writeText, { color: DEBATE_COLOR }]}>내 글 보기</Text>
                </TouchableOpacity>
              ) : null}
              {open && <Text style={s.rule}>한 사람당 글 1개 · 마감 전까지 고칠 수 있어요 · 50자 이상이면 +5P</Text>}

              {/* 필터 + 정렬 */}
              <View style={s.filterRow}>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
                  {([null, 'pro', 'con', 'mid'] as (Stance | null)[]).map(f => (
                    <TouchableOpacity
                      key={f ?? 'all'}
                      style={[s.chip, filter === f && s.chipOn]}
                      onPress={() => changeView(f, order)}
                    >
                      <Text style={[s.chipText, filter === f && s.chipTextOn]}>{f ? STANCE_LABEL[f] : '전체'}</Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
                <TouchableOpacity onPress={() => changeView(filter, order === 'likes' ? 'new' : 'likes')} hitSlop={8}>
                  <Text style={s.order}>{order === 'likes' ? '공감순 ▾' : '최신순 ▾'}</Text>
                </TouchableOpacity>
              </View>

              {/* 베스트 3 */}
              {best.length > 0 && (
                <View style={s.section}>
                  <Text style={s.sectionTitle}>베스트 {best.length}</Text>
                  {best.map((p, i) => (
                    <PostRow key={p.id} p={p} rank={i + 1} onPress={() => navigation.navigate('DebateRead', { id: p.id })} />
                  ))}
                </View>
              )}

              {/* 목록 */}
              <View style={s.section}>
                {best.length > 0 && rest.length > 0 && <Text style={s.sectionTitle}>모든 글</Text>}
                {posts.length === 0 ? (
                  <Text style={s.none}>{open ? '첫 번째로 생각을 남겨봐!' : '글이 없어요'}</Text>
                ) : (
                  rest.map(p => (
                    <PostRow key={p.id} p={p} onPress={() => navigation.navigate('DebateRead', { id: p.id })} />
                  ))
                )}
                {more && <ActivityIndicator style={{ marginVertical: 16 }} color={DEBATE_COLOR} />}
              </View>
            </>
          )}

          {/* 지난 토론 */}
          {past.filter(p => p.id !== topic?.id).length > 0 && (
            <View style={s.section}>
              <Text style={s.sectionTitle}>지난 토론</Text>
              {past.filter(p => p.id !== topic?.id).map(p => (
                <TouchableOpacity key={p.id} style={s.pastRow} onPress={() => navigation.push('Debate', { id: p.id })}>
                  <Text style={s.pastDate}>{p.start_date.slice(5).replace('-', '.')}</Text>
                  <Text style={s.pastTopic} numberOfLines={1}>{p.topic}</Text>
                  <Text style={s.pastCount}>{p.posts}</Text>
                </TouchableOpacity>
              ))}
            </View>
          )}
        </ScrollView>
      )}
    </View>
  );
}

function PostRow({ p, rank, onPress }: { p: DebatePostItem; rank?: number; onPress: () => void }) {
  return (
    <TouchableOpacity style={[s.post, rank ? s.postBest : null]} activeOpacity={0.8} onPress={onPress}>
      <View style={s.postTop}>
        {rank ? <Text style={s.rank}>{rank}위</Text> : null}
        <StanceTag stance={p.stance} />
        {p.mine && <Text style={s.mine}>내 글</Text>}
      </View>
      <Text style={s.postTitle} numberOfLines={1}>{p.title}</Text>
      <Text style={s.postPreview} numberOfLines={2}>{p.preview}</Text>
      <View style={s.postMeta}>
        <Text style={s.meta}>{p.nickname} · {timeAgo(p.created_at)}</Text>
        <Text style={s.meta}>♥ {p.likes}   💬 {p.comments}</Text>
      </View>
    </TouchableOpacity>
  );
}

const s = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: MK.bg },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, height: 52 },
  back: { fontSize: 32, color: MK.ink, lineHeight: 34 },
  headerTitle: { fontWeight: '800', fontSize: 20, color: MK.ink },

  empty: { alignItems: 'center', marginTop: 80 },
  emptyTitle: { fontWeight: '800', fontSize: 18, color: MK.ink },
  emptySub: { fontSize: 13, color: MK.faint, marginTop: 6 },

  topicBox: { margin: 16, marginTop: 4, padding: 20, borderRadius: 20, backgroundColor: DEBATE_COLOR },
  topicTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  topicDate: { fontSize: 12, color: 'rgba(255,255,255,0.75)' },
  state: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: 10, backgroundColor: '#5FD3B0' },
  stateText: { fontSize: 11, fontWeight: '700', color: DEBATE_COLOR },
  topic: { fontWeight: '800', fontSize: 22, lineHeight: 30, color: '#fff', marginTop: 12 },
  desc: { fontSize: 13, lineHeight: 19, color: 'rgba(255,255,255,0.8)', marginTop: 8 },
  bar: { flexDirection: 'row', height: 10, borderRadius: 5, overflow: 'hidden', backgroundColor: 'rgba(255,255,255,0.2)' },
  barLabels: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 6 },
  barLabel: { fontSize: 11, color: 'rgba(255,255,255,0.85)' },
  count: { fontSize: 12, color: 'rgba(255,255,255,0.7)', marginTop: 12 },

  writeBtn: { marginHorizontal: 16, height: 50, borderRadius: 14, backgroundColor: MK.primary, alignItems: 'center', justifyContent: 'center' },
  writeText: { color: '#fff', fontSize: 15, fontWeight: '700' },
  rule: { fontSize: 11, color: MK.faint, textAlign: 'center', marginTop: 8 },

  filterRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, marginTop: 22, gap: 8 },
  chip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 14, backgroundColor: '#fff', borderWidth: 1, borderColor: MK.line },
  chipOn: { backgroundColor: DEBATE_COLOR, borderColor: DEBATE_COLOR },
  chipText: { fontSize: 13, color: MK.sub },
  chipTextOn: { color: '#fff', fontWeight: '700' },
  order: { fontSize: 13, color: MK.sub },

  section: { paddingHorizontal: 16, marginTop: 16 },
  sectionTitle: { fontWeight: '800', fontSize: 16, color: MK.ink, marginBottom: 8 },
  none: { textAlign: 'center', color: MK.faint, marginVertical: 30 },

  post: { backgroundColor: '#fff', borderRadius: 16, padding: 14, marginBottom: 10 },
  postBest: { borderWidth: 1.5, borderColor: '#5FD3B0' },
  postTop: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  rank: { fontSize: 13, fontWeight: '800', color: DEBATE_COLOR },
  mine: { fontSize: 11, color: MK.primary, fontWeight: '700' },
  postTitle: { fontSize: 15, fontWeight: '700', color: MK.ink, marginTop: 8 },
  postPreview: { fontSize: 13, lineHeight: 19, color: MK.sub, marginTop: 4 },
  postMeta: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 10 },
  meta: { fontSize: 12, color: MK.faint },

  tag: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 8 },
  tagText: { fontSize: 11, fontWeight: '700' },

  pastRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderRadius: 12, padding: 12, marginBottom: 8, gap: 10 },
  pastDate: { fontSize: 12, color: MK.faint, width: 40 },
  pastTopic: { flex: 1, fontSize: 14, color: MK.ink },
  pastCount: { fontSize: 12, color: MK.faint },
});
