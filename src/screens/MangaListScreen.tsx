// 4컷 만화 목록: [전체·연재·단편·괴담의 날] → 최신 연재 상자 → 2칸 카드
import React, { useCallback, useState } from 'react';
import { ActivityIndicator, FlatList, Image, RefreshControl, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { MainStackParamList } from '../navigation/types';
import { supabase } from '../services/supabase';
import { fetchMyProfile } from '../services/profile';
import { KIND_LABEL, MangaKind, fetchNextEpisode, kstDate, longDay } from '../services/manga';
import { ago } from '../services/gameNews';
import AnimatedBackground from '../components/AnimatedBackground';

type Nav = StackNavigationProp<MainStackParamList>;
const INK = '#1F1B33', SUB = '#5E5780', FAINT = '#8A84A8', Y = '#8A5A00', YBG = '#FFF1C7';
const PAGE = 20;

type Manga = { id: string; title: string; thumbnail_url: string | null; likes: number; kind: MangaKind | null; episode: number | null; series_id: string | null; publish_at: string };
type Latest = { m: Manga; series: string; next: { episode: number | null; publish_at: string } | null };

const chip = (k: MangaKind | null, ep: number | null) =>
  k === 'series' ? { label: ep ? `연재 · ${ep}화` : '연재', bg: YBG, ink: Y }
  : k === 'horror' ? { label: '괴담의 날', bg: '#2D2550', ink: '#FFFFFF' }
  : { label: '단편', bg: '#F4F2FA', ink: SUB };

export default function MangaListScreen() {
  const navigation = useNavigation<Nav>();
  const [kind, setKind] = useState<MangaKind | null>(null);
  const [items, setItems] = useState<Manga[]>([]);
  const [latest, setLatest] = useState<Latest | null>(null);
  const [loading, setLoading] = useState(true);
  const [more, setMore] = useState(false);
  const [done, setDone] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);

  const fetchPage = useCallback(async (k: MangaKind | null, from: number) => {
    let q = supabase.from('mangas').select('id, title, thumbnail_url, likes, kind, episode, series_id, publish_at');
    if (k) q = q.eq('kind', k);
    const { data } = await q.order('publish_at', { ascending: false }).range(from, from + PAGE - 1);
    return (data as Manga[]) ?? [];
  }, []);

  const load = useCallback(async (k: MangaKind | null) => {
    const rows = await fetchPage(k, 0);
    setItems(rows); setDone(rows.length < PAGE); setLoading(false);
    const s = rows.find(r => r.kind === 'series' && r.series_id) ?? (k ? null : undefined);
    if (s && s.series_id) {
      const [{ data: se }, next] = await Promise.all([
        supabase.from('manga_series').select('title').eq('id', s.series_id).maybeSingle(),
        fetchNextEpisode(s.series_id),
      ]);
      setLatest({ m: s, series: (se as any)?.title ?? '연재', next });
    } else if (!k) setLatest(null);
  }, [fetchPage]);

  useFocusEffect(useCallback(() => {
    load(kind);
    fetchMyProfile().then(p => setIsAdmin(!!p?.is_admin));
  }, [load, kind]));

  async function loadMore() {
    if (more || done || loading) return;
    setMore(true);
    const rows = await fetchPage(kind, items.length);
    setItems(prev => [...prev, ...rows]); setDone(rows.length < PAGE); setMore(false);
  }

  const open = (m: Manga) => navigation.navigate('MangaViewer', { id: m.id, title: m.title });

  const header = (
    <View>
      {latest && (!kind || kind === 'series') && (
        <TouchableOpacity activeOpacity={0.85} style={s.latest} onPress={() => open(latest.m)}>
          <View style={s.latestThumb}>
            {latest.m.thumbnail_url ? <Image source={{ uri: latest.m.thumbnail_url }} style={StyleSheet.absoluteFill} resizeMode="cover" /> : null}
          </View>
          <View style={{ flex: 1, gap: 3 }}>
            <Text style={s.latestTag}>새로 올라온 연재</Text>
            <Text style={s.latestTitle} numberOfLines={1}>{latest.series} {latest.m.episode ? `${latest.m.episode}화` : ''}</Text>
            <Text style={s.latestSub}>{latest.next ? `다음 화 ${longDay(kstDate(latest.next.publish_at))} 공개` : latest.m.title}</Text>
          </View>
          <Text style={{ fontSize: 20, color: '#C9A44A' }}>›</Text>
        </TouchableOpacity>
      )}
    </View>
  );

  return (
    <View style={s.root}>
      <AnimatedBackground soft />
      <SafeAreaView style={{ flex: 1 }} edges={['top']}>
        <View style={s.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={s.back} accessibilityLabel="뒤로"><Text style={s.backIcon}>‹</Text></TouchableOpacity>
          <Text style={s.headerTitle}>4컷 만화</Text>
          {isAdmin && <TouchableOpacity onPress={() => navigation.navigate('MangaUpload')} style={s.writeBtn}><Text style={s.writeText}>+ 올리기</Text></TouchableOpacity>}
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0 }} contentContainerStyle={s.tabs}>
          {([null, 'series', 'short', 'horror'] as (MangaKind | null)[]).map(k => {
            const on = kind === k;
            return (
              <TouchableOpacity key={k ?? 'all'} onPress={() => { setKind(k); setLoading(true); }} style={[s.tab, on && s.tabOn]}>
                <Text style={[s.tabText, on && { color: '#fff', fontWeight: '800' }]}>{k ? KIND_LABEL[k] : '전체'}</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {loading ? <ActivityIndicator color={Y} style={{ marginTop: 40 }} /> : (
          <FlatList
            data={items}
            keyExtractor={m => m.id}
            numColumns={2}
            columnWrapperStyle={{ gap: 12 }}
            contentContainerStyle={{ paddingHorizontal: 18, paddingBottom: 40, gap: 16 }}
            ListHeaderComponent={header}
            onEndReached={loadMore}
            onEndReachedThreshold={0.4}
            refreshControl={<RefreshControl refreshing={refreshing} onRefresh={async () => { setRefreshing(true); await load(kind); setRefreshing(false); }} />}
            ListEmptyComponent={<Text style={s.empty}>아직 올라온 만화가 없어요</Text>}
            ListFooterComponent={more ? <ActivityIndicator color={Y} style={{ marginVertical: 16 }} /> : null}
            renderItem={({ item }) => {
              const c = chip(item.kind, item.episode);
              return (
                <TouchableOpacity activeOpacity={0.85} style={s.card} onPress={() => open(item)}>
                  <View style={s.thumb}>
                    {item.thumbnail_url ? <Image source={{ uri: item.thumbnail_url }} style={StyleSheet.absoluteFill} resizeMode="cover" /> : null}
                  </View>
                  <Text style={[s.chip, { backgroundColor: c.bg, color: c.ink }]}>{c.label}</Text>
                  <Text style={s.title} numberOfLines={1}>{item.title}</Text>
                  <Text style={s.meta}>♡ {item.likes} · {ago(item.publish_at)}</Text>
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
  header: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 6 },
  back: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  backIcon: { fontSize: 32, lineHeight: 34, marginTop: -3, color: INK },
  headerTitle: { flex: 1, fontSize: 18, fontWeight: '800', color: INK },
  writeBtn: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 12, backgroundColor: INK },
  writeText: { color: '#fff', fontSize: 13, fontWeight: '800' },
  tabs: { gap: 6, paddingHorizontal: 18, paddingBottom: 12 },
  tab: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 16, backgroundColor: '#F4F2FA' },
  tabOn: { backgroundColor: INK },
  tabText: { fontSize: 13.5, fontWeight: '700', color: SUB },
  latest: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#FFF6DC', borderRadius: 18, padding: 14, marginBottom: 4 },
  latestThumb: { width: 64, height: 64, borderRadius: 12, backgroundColor: '#FFE6A3', overflow: 'hidden' },
  latestTag: { fontSize: 11.5, fontWeight: '800', color: Y },
  latestTitle: { fontSize: 15, fontWeight: '800', color: INK },
  latestSub: { fontSize: 12, color: FAINT },
  card: { flex: 1, maxWidth: '48.5%', gap: 6 },
  thumb: { aspectRatio: 1, borderRadius: 16, backgroundColor: YBG, overflow: 'hidden' },
  chip: { alignSelf: 'flex-start', fontSize: 11, fontWeight: '800', paddingHorizontal: 7, paddingVertical: 2, borderRadius: 5, overflow: 'hidden' },
  title: { fontSize: 14.5, fontWeight: '800', color: INK },
  meta: { fontSize: 12, color: FAINT },
  empty: { textAlign: 'center', color: FAINT, marginTop: 40 },
});
