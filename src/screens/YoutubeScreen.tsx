import React, { useEffect, useState, useMemo, useCallback } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import {
  View, Text, StyleSheet, TouchableOpacity,
  FlatList, Image, ScrollView, ActivityIndicator, Linking, Alert, Animated,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { MainStackParamList } from '../navigation/types';
import { supabase } from '../services/supabase';
import { fetchAndSaveTrendingVideos } from '../services/youtube';

type Nav = StackNavigationProp<MainStackParamList>;

const CATS = ['전체', '게임', '음악', '웃긴영상', '공부', '기타'] as const;
type Cat = typeof CATS[number];

import { CAT_COLORS as CC_MAP, chipInk } from '../styles/listScreen';

const CAT_COLORS: Record<string, string> = CC_MAP.youtube;

interface Video {
  id: string; title: string; url: string;
  thumbnail_url: string | null; category: string;
  likes: number;
}

const PAGE_SIZE = 20;

/* ── 스켈레톤 ── */
function SkeletonVideoCard() {
  const opacity = React.useRef(new Animated.Value(0.3)).current;
  React.useEffect(() => {
    const anim = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 1, duration: 600, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 0.3, duration: 600, useNativeDriver: true }),
      ]),
    );
    anim.start();
    return () => anim.stop();
  }, []);
  return (
    <View style={styles.card}>
      <Animated.View style={[styles.thumb, { backgroundColor: '#3a1515', opacity }]} />
      <View style={{ padding: 12, gap: 8 }}>
        <Animated.View style={{ height: 12, width: '40%', backgroundColor: '#3a1515', borderRadius: 4, opacity }} />
        <Animated.View style={{ height: 14, width: '90%', backgroundColor: '#3a1515', borderRadius: 4, opacity }} />
      </View>
    </View>
  );
}

function SkeletonList() {
  return (
    <View style={{ paddingHorizontal: 12, paddingTop: 12, gap: 14 }}>
      {[0,1,2].map(i => <SkeletonVideoCard key={i} />)}
    </View>
  );
}

function VideoCard({ item, onPress }: { item: Video; onPress: () => void }) {
  const catColor = CAT_COLORS[item.category] ?? '#ef9a9a';
  return (
    <TouchableOpacity style={styles.card} activeOpacity={0.88} onPress={onPress}>
      {item.thumbnail_url ? (
        <Image source={{ uri: item.thumbnail_url }} style={styles.thumb}
          resizeMode="cover" />
      ) : (
        <View style={[styles.thumb, styles.thumbPlaceholder]}>
          <Text style={styles.thumbEmoji}>▶️</Text>
        </View>
      )}
      <View style={styles.cardPlay} pointerEvents="none">
        <Text style={styles.playIcon}>▶</Text>
      </View>
      <View style={styles.cardBody}>
        <View style={styles.cardTop}>
          <View style={[styles.catTag, { backgroundColor: catColor }]}>
            <Text style={styles.catTagText}>{item.category}</Text>
          </View>
          <Text style={styles.likes}>❤️ {item.likes}</Text>
        </View>
        <Text style={styles.cardTitle} numberOfLines={2}>{item.title}</Text>
      </View>
    </TouchableOpacity>
  );
}

export default function YoutubeScreen() {
  const navigation = useNavigation<Nav>();
  const [videos, setVideos]   = useState<Video[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState<string | null>(null);
  const [cat, setCat]         = useState<Cat>('전체');
  const [isAdmin, setIsAdmin] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);

  useEffect(() => { checkAdmin(); }, []);

  useFocusEffect(
    useCallback(() => {
      autoFetchAndLoad();
    }, [])
  );

  async function checkAdmin() {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const { data } = await supabase.from('profiles').select('is_admin').eq('id', user.id).maybeSingle();
    setIsAdmin(data?.is_admin === true);
  }

  async function autoFetchAndLoad(reset = true) {
    if (reset) { setLoading(true); setError(null); setHasMore(true); }
    else { setLoadingMore(true); }

    if (reset) {
      try { await fetchAndSaveTrendingVideos(); } catch { /* DB fallback */ }
    }

    const from = reset ? 0 : videos.length;
    const { data, error: dbErr } = await supabase
      .from('youtube_videos')
      .select('id, title, url, thumbnail_url, category, likes')
      .order('created_at', { ascending: false })
      .range(from, from + PAGE_SIZE - 1);

    if (dbErr) setError(dbErr.message);
    else {
      const rows = (data ?? []) as Video[];
      setVideos(prev => reset ? rows : [...prev, ...rows]);
      if (rows.length < PAGE_SIZE) setHasMore(false);
    }
    setLoading(false);
    setLoadingMore(false);
  }

  function handleEndReached() {
    if (!loadingMore && hasMore && !loading) autoFetchAndLoad(false);
  }

  const filtered = useMemo(() =>
    cat === '전체' ? videos : videos.filter(v => v.category === cat), [videos, cat]);

  function openVideo(url: string) {
    Linking.openURL(url).catch(() =>
      Alert.alert('오류', '영상을 열 수 없어요. 유튜브 앱 또는 브라우저를 확인해주세요.')
    );
  }

  return (
    <View style={styles.root}>
      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>

        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <Text style={styles.backText}>← 뒤로</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>▶️ 유튜브 추천</Text>
          <View style={styles.headerRight} />
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false}
          style={styles.tabScroll} contentContainerStyle={styles.tabContent}>
          {CATS.map(c => {
            const tc = CAT_COLORS[c] ?? CAT_COLORS['전체'];
            return (
              <TouchableOpacity key={c}
                style={[styles.tab, cat === c && { backgroundColor: tc, borderColor: tc }]}
                activeOpacity={0.8} onPress={() => setCat(c)}>
                <Text style={[styles.tabText, cat === c && { color: chipInk(tc) }]}>{c}</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {loading && <SkeletonList />}
        {!loading && error && (
          <View style={styles.center}>
            <Text style={styles.stateEmoji}>😢</Text><Text style={styles.errorText}>{error}</Text>
          </View>
        )}
        {!loading && !error && filtered.length === 0 && (
          <View style={styles.center}>
            <Text style={styles.stateEmoji}>▶️</Text>
            <Text style={styles.emptyText}>아직 추천 영상이 없어요!</Text>
          </View>
        )}
        {!loading && !error && filtered.length > 0 && (
          <FlatList
            data={filtered}
            keyExtractor={i => i.id}
            renderItem={({ item }) =>
              <VideoCard item={item} onPress={() => openVideo(item.url)} />
            }
            contentContainerStyle={styles.list}
            showsVerticalScrollIndicator={false}
            onRefresh={() => autoFetchAndLoad(true)} refreshing={loading}
            onEndReached={handleEndReached}
            onEndReachedThreshold={0.5}
            ListFooterComponent={loadingMore ? (
              <View style={{ paddingVertical: 16, alignItems: 'center' }}>
                <ActivityIndicator size="small" color="#ff5252" />
              </View>
            ) : null}
            removeClippedSubviews
          />
        )}

      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#1a0a0a' },
  safe: { flex: 1, backgroundColor: 'transparent' },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderBottomWidth: 1.5, borderBottomColor: 'rgba(255,255,255,0.1)',
    paddingHorizontal: 14, paddingVertical: 10,
  },
  backBtn: { width: 60 },
  backText: { fontSize: 14, fontWeight: '900', color: '#ff5252' },
  headerTitle: { fontSize: 17, fontWeight: '900', color: '#fff', letterSpacing: 0.3 },
  headerRight: { width: 60 },
  fetchBtn: {
    backgroundColor: '#ff5252',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: '#fff',
    minWidth: 60,
    alignItems: 'center',
  },
  fetchBtnDisabled: { opacity: 0.5 },
  fetchBtnText: { fontSize: 11, fontWeight: '900', color: '#fff' },
  tabScroll: { maxHeight: 48, backgroundColor: 'rgba(255,255,255,0.04)',
    borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.08)' },
  tabContent: { paddingHorizontal: 12, paddingVertical: 8, gap: 8, flexDirection: 'row', alignItems: 'center' },
  tab: { paddingHorizontal: 14, paddingVertical: 5, borderRadius: 20,
    borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.2)' },
  tabActive: { backgroundColor: '#ff5252', borderColor: '#ff5252' },
  tabText: { fontSize: 13, fontWeight: '700', color: '#ff8a80' },
  tabTextActive: { color: '#fff' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 },
  stateEmoji: { fontSize: 48 },
  errorText: { fontSize: 13, fontWeight: '700', color: '#ff8a80' },
  emptyText: { fontSize: 13, fontWeight: '700', color: '#5a2020' },
  list: { paddingHorizontal: 12, paddingVertical: 12, paddingBottom: 90, gap: 14 },
  card: {
    backgroundColor: '#2a0a0a', borderRadius: 12,
    borderWidth: 1, borderColor: 'rgba(255,82,82,0.2)', overflow: 'hidden',
  },
  thumb: { width: '100%', height: 200, backgroundColor: '#0d0000' },
  thumbPlaceholder: { alignItems: 'center', justifyContent: 'center' },
  thumbEmoji: { fontSize: 48 },
  cardPlay: {
    position: 'absolute', top: 0, left: 0, right: 0, height: 200,
    alignItems: 'center', justifyContent: 'center',
  },
  playIcon: {
    fontSize: 40, color: 'rgba(255,255,255,0.8)',
    textShadowColor: 'rgba(0,0,0,0.8)', textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 6,
  },
  cardBody: { padding: 12, gap: 6 },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  catTag: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 5 },
  catTagText: { fontSize: 10, fontWeight: '900', color: '#1a0a0a' },
  likes: { fontSize: 12, fontWeight: '700', color: '#ff8a80' },
  cardTitle: { fontSize: 14, fontWeight: '800', color: '#fff', lineHeight: 20 },
  fab: {
    position: 'absolute', bottom: 28, right: 22,
    width: 52, height: 52, borderRadius: 26,
    backgroundColor: '#ff1744', borderWidth: 2.5, borderColor: '#fff',
    alignItems: 'center', justifyContent: 'center',
    shadowColor: '#ff1744', shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.5, shadowRadius: 8, elevation: 6,
  },
  fabText: { fontSize: 26, fontWeight: '900', color: '#fff', lineHeight: 30 },
});
