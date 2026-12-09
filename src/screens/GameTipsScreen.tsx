// 게임 소식 목록 (A-1): 게임 탭 → 오늘의 이슈 → "무엇이 궁금해?" 큰 버튼 4개 → 글 목록
import React, { useCallback, useState } from 'react';
import { ActivityIndicator, FlatList, RefreshControl, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import Svg, { Path } from 'react-native-svg';
import { MainStackParamList } from '../navigation/types';
import { supabase } from '../services/supabase';
import { fetchMyProfile } from '../services/profile';
import { NEWS_CATS, NewsCat, NewsItem, ago, catOf, fetchGames, fetchNewCounts, fetchNews } from '../services/gameNews';
import { toast } from '../components/Toast';
import { appAlert } from '../components/Dialog';
import AnimatedBackground from '../components/AnimatedBackground';

type Nav = StackNavigationProp<MainStackParamList>;
const INK = '#1F1B33', SUB = '#5E5780', FAINT = '#8A84A8', LINE = '#EFEDF5', BLUE = '#2F4F99';
const PAGE = 20;

export function CatIcon({ d, color, size = 22 }: { d: string; color: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <Path d={d} />
    </Svg>
  );
}

export default function GameTipsScreen() {
  const navigation = useNavigation<Nav>();
  const [games, setGames] = useState<string[]>([]);
  const [game, setGame] = useState<string | null>(null);
  const [cat, setCat] = useState<NewsCat | null>(null);
  const [items, setItems] = useState<NewsItem[]>([]);
  const [issue, setIssue] = useState<NewsItem | null>(null);
  const [newCounts, setNewCounts] = useState<Partial<Record<NewsCat, number>>>({});
  const [loading, setLoading] = useState(true);
  const [more, setMore] = useState(false);
  const [done, setDone] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);

  const load = useCallback(async (g: string | null, c: NewsCat | null) => {
    try {
      const [rows, counts] = await Promise.all([fetchNews(g, c, 0, PAGE), fetchNewCounts(g)]);
      setItems(rows); setDone(rows.length < PAGE); setNewCounts(counts);
      if (!c) {
        const latest = rows.find(r => !r.is_pinned && Date.now() - new Date(r.created_at).getTime() < 7 * 86400000);
        setIssue(latest ?? null);
      }
    } catch { toast('글을 불러오지 못했어요', 'error'); }
    setLoading(false);
  }, []);

  useFocusEffect(useCallback(() => {
    fetchGames().then(setGames);
    fetchMyProfile().then(p => setIsAdmin(!!p?.is_admin));
    load(game, cat);
  }, [load, game, cat]));

  const pickGame = (g: string | null) => { setGame(g); setCat(null); setLoading(true); };
  const pickCat = (c: NewsCat) => { setCat(cat === c ? null : c); setLoading(true); };

  async function loadMore() {
    if (more || done || loading) return;
    setMore(true);
    const rows = await fetchNews(game, cat, items.length, PAGE).catch(() => []);
    setItems(prev => [...prev, ...rows]); setDone(rows.length < PAGE); setMore(false);
  }

  function adminMenu(it: NewsItem) {
    if (!isAdmin) return;
    appAlert(it.title, '', [
      { text: it.is_pinned ? '고정 풀기' : '맨 위에 고정', onPress: async () => {
        const { error } = await supabase.from('game_tips').update({ is_pinned: !it.is_pinned }).eq('id', it.id);
        if (error) toast('처리하지 못했어요', 'error'); else { toast(it.is_pinned ? '고정을 풀었어요' : '고정했어요'); load(game, cat); }
      } },
      { text: '닫기', style: 'cancel' },
    ], { sheet: true });
  }

  const list = cat ? items : items.filter(i => i.id !== issue?.id);
  const total = items.length;

  const header = (
    <View>
      {!cat && issue && (
        <TouchableOpacity activeOpacity={0.9} style={s.issue} onPress={() => navigation.navigate('GameTipDetail', { id: issue.id })}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Text style={s.issueTag}>오늘의 이슈</Text>
            <Text style={s.issueMeta}>{issue.game_name ? `${issue.game_name} · ` : ''}{ago(issue.created_at)}</Text>
          </View>
          <Text style={s.issueTitle} numberOfLines={2}>{issue.title}</Text>
          {issue.summary?.length > 0 && <Text style={s.issueSum} numberOfLines={2}>{issue.summary.join(' · ')}</Text>}
        </TouchableOpacity>
      )}

      <View style={s.askRow}>
        <Text style={s.ask}>무엇이 궁금해?</Text>
        <TouchableOpacity onPress={() => { setCat(null); setLoading(true); }} hitSlop={8}>
          <Text style={[s.allBtn, !cat && s.allBtnOn]}>{cat ? '전체 보기' : '전체 보기 중'}</Text>
        </TouchableOpacity>
      </View>
      <View style={s.tiles}>
        {NEWS_CATS.map(c => {
          const on = cat === c.key, n = newCounts[c.key] ?? 0;
          return (
            <TouchableOpacity key={c.key} activeOpacity={0.85} onPress={() => pickCat(c.key)}
              style={[s.tile, { backgroundColor: c.bg, borderColor: on ? c.ink : 'transparent' }]}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <CatIcon d={c.icon} color={c.ink} />
                {n > 0 && <Text style={s.newBadge}>새 글 {n}</Text>}
              </View>
              <Text style={[s.tileLabel, { color: c.ink }]}>{c.label}</Text>
              <Text style={[s.tileDesc, { color: c.ink }]}>{c.desc}</Text>
            </TouchableOpacity>
          );
        })}
      </View>
      <Text style={s.caption}>{cat ? `${catOf(cat).label} 글` : '전체 글'}{done ? ` ${total}개` : ''} · 최신순{isAdmin ? ' · 길게 누르면 고정' : ''}</Text>
    </View>
  );

  return (
    <View style={s.root}>
      <AnimatedBackground soft />
      <SafeAreaView style={{ flex: 1 }} edges={['top']}>
        <View style={s.headerBar}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={s.back} accessibilityLabel="뒤로"><Text style={s.backIcon}>‹</Text></TouchableOpacity>
          <Text style={s.headerTitle}>게임 소식</Text>
          {isAdmin ? (
            <TouchableOpacity onPress={() => navigation.navigate('GameTipWrite')} style={s.writeBtn}><Text style={s.writeText}>+ 쓰기</Text></TouchableOpacity>
          ) : <View style={{ width: 40 }} />}
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0 }} contentContainerStyle={s.gameRow}>
          {[null, ...games].map(g => {
            const on = game === g;
            return (
              <TouchableOpacity key={g ?? 'all'} onPress={() => pickGame(g)} style={[s.gameChip, on && s.gameChipOn]}>
                <Text style={[s.gameText, on && { color: '#fff', fontWeight: '800' }]}>{g ?? '전체'}</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {loading && items.length === 0 ? <ActivityIndicator color={BLUE} style={{ marginTop: 40 }} /> : (
          <FlatList
            data={list}
            keyExtractor={i => i.id}
            ListHeaderComponent={header}
            contentContainerStyle={{ paddingBottom: 40 }}
            onEndReached={loadMore}
            onEndReachedThreshold={0.4}
            refreshControl={<RefreshControl refreshing={refreshing} onRefresh={async () => { setRefreshing(true); await load(game, cat); setRefreshing(false); }} />}
            ListEmptyComponent={<Text style={s.empty}>{cat ? '아직 이 종류의 글이 없어요' : '아직 글이 없어요'}</Text>}
            ListFooterComponent={more ? <ActivityIndicator color={BLUE} style={{ marginVertical: 16 }} /> : null}
            renderItem={({ item }) => {
              const c = catOf(item.category);
              return (
                <TouchableOpacity activeOpacity={0.7} style={s.row} onPress={() => navigation.navigate('GameTipDetail', { id: item.id })} onLongPress={() => adminMenu(item)}>
                  {item.is_pinned && <View style={s.pinBar} />}
                  <View style={{ flex: 1, gap: 5 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      {item.is_pinned && <Text style={[s.tag, { backgroundColor: BLUE, color: '#fff' }]}>고정</Text>}
                      {item.is_official && item.is_pinned && <Text style={[s.tag, { backgroundColor: '#E3ECFF', color: BLUE }]}>마카 공식</Text>}
                      {!item.is_pinned && <Text style={[s.tag, { backgroundColor: c.bg, color: c.ink }]}>{c.label}</Text>}
                      {!item.is_pinned && !!item.game_name && <Text style={s.game}>{item.game_name}</Text>}
                    </View>
                    <Text style={s.title} numberOfLines={2}>{item.title}</Text>
                    <Text style={s.meta}>{ago(item.created_at)} · ♡ {item.likes} · 조회 {item.views}</Text>
                  </View>
                </TouchableOpacity>
              );
            }}
          />
        )}
      </SafeAreaView>
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#FFFFFF' },
  headerBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 10, paddingVertical: 6 },
  back: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  backIcon: { fontSize: 32, lineHeight: 34, marginTop: -3, color: INK },
  headerTitle: { fontSize: 18, fontWeight: '800', color: INK },
  writeBtn: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 12, backgroundColor: INK },
  writeText: { color: '#fff', fontSize: 13, fontWeight: '800' },
  gameRow: { gap: 6, paddingHorizontal: 18, paddingBottom: 12 },
  gameChip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 16, backgroundColor: '#F4F2FA' },
  gameChipOn: { backgroundColor: INK },
  gameText: { fontSize: 13.5, fontWeight: '700', color: SUB },

  issue: { marginHorizontal: 18, backgroundColor: BLUE, borderRadius: 20, padding: 18, gap: 8 },
  issueTag: { fontSize: 11, fontWeight: '800', color: BLUE, backgroundColor: '#FFE08A', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6, overflow: 'hidden' },
  issueMeta: { fontSize: 12, color: '#C5D3FF' },
  issueTitle: { fontSize: 18.5, fontWeight: '800', color: '#fff', lineHeight: 26 },
  issueSum: { fontSize: 13, lineHeight: 20, color: '#DCE5FF' },

  askRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 18, paddingTop: 18, paddingBottom: 8 },
  ask: { fontSize: 15, fontWeight: '800', color: INK },
  allBtn: { fontSize: 12.5, fontWeight: '700', color: BLUE, paddingHorizontal: 10, paddingVertical: 4 },
  allBtnOn: { color: '#fff', backgroundColor: INK, borderRadius: 10, overflow: 'hidden', fontWeight: '800' },
  tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingHorizontal: 18 },
  tile: { width: '48.6%', borderRadius: 16, padding: 12, gap: 6, borderWidth: 2 },
  newBadge: { fontSize: 10.5, fontWeight: '800', color: '#fff', backgroundColor: '#FF5A7A', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 8, overflow: 'hidden' },
  tileLabel: { fontSize: 15, fontWeight: '800' },
  tileDesc: { fontSize: 11.5, opacity: 0.8 },
  caption: { fontSize: 12.5, color: FAINT, paddingHorizontal: 18, paddingTop: 10, paddingBottom: 4 },

  row: { flexDirection: 'row', gap: 12, marginHorizontal: 18, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: LINE },
  pinBar: { width: 4, borderRadius: 2, backgroundColor: BLUE },
  tag: { fontSize: 11, fontWeight: '800', paddingHorizontal: 7, paddingVertical: 2, borderRadius: 5, overflow: 'hidden' },
  game: { fontSize: 12, color: FAINT },
  title: { fontSize: 15.5, fontWeight: '800', color: INK, lineHeight: 22 },
  meta: { fontSize: 12, color: FAINT },
  empty: { textAlign: 'center', color: FAINT, marginTop: 30 },
});
