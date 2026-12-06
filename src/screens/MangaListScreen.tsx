import React, { useState, useRef, useCallback } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  FlatList, Image, ActivityIndicator, Dimensions, Animated,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { MainStackParamList } from '../navigation/types';
import { supabase } from '../services/supabase';
import AnimatedBackground from '../components/AnimatedBackground';
import { MK, FONT, SHADOW } from '../theme/arcade';

type Nav = StackNavigationProp<MainStackParamList>;

const LIST_PADDING  = 12;
const COLUMN_GAP    = 12;
const CARD_WIDTH    = (Dimensions.get('window').width - LIST_PADDING * 2 - COLUMN_GAP) / 2;
const PAGE_SIZE     = 20;

interface Manga {
  id: string;
  title: string;
  author: string;
  thumbnail_url: string | null;
  likes: number;
}

/* ── 스켈레톤 ── */
function SkeletonCard() {
  const opacity = useRef(new Animated.Value(0.3)).current;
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
      <Animated.View style={[styles.skelThumb, { opacity }]} />
      <Animated.View style={[styles.skelTitle, { opacity }]} />
      <Animated.View style={[styles.skelSub, { opacity }]} />
    </View>
  );
}

function SkeletonGrid() {
  return (
    <View style={styles.skelGrid}>
      {[0,1,2,3,4,5].map(i => <SkeletonCard key={i} />)}
    </View>
  );
}

export default function MangaListScreen() {
  const navigation = useNavigation<Nav>();
  const [mangas, setMangas]         = useState<Manga[]>([]);
  const [loading, setLoading]       = useState(true);
  const [error, setError]           = useState<string | null>(null);
  const [hasMore, setHasMore]       = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);

  useFocusEffect(
    useCallback(() => { fetchMangas(true); }, []),
  );

  async function fetchMangas(reset = false) {
    if (reset) { setLoading(true); setHasMore(true); }
    else { setLoadingMore(true); }

    const from = reset ? 0 : mangas.length;
    const { data, error: dbErr } = await supabase
      .from('mangas')
      .select('id, title, author, thumbnail_url, likes')
      .order('created_at', { ascending: false })
      .range(from, from + PAGE_SIZE - 1);

    if (dbErr) { setError(dbErr.message); }
    else {
      const rows = (data ?? []) as Manga[];
      setMangas(prev => reset ? rows : [...prev, ...rows]);
      if (rows.length < PAGE_SIZE) setHasMore(false);
    }
    setLoading(false);
    setLoadingMore(false);
  }

  function handleEndReached() {
    if (!loadingMore && hasMore && !loading) fetchMangas(false);
  }

  function renderItem({ item }: { item: Manga }) {
    return (
      <TouchableOpacity
        style={styles.card}
        activeOpacity={0.85}
        onPress={() => navigation.navigate('MangaViewer', { id: item.id, title: item.title })}
      >
        <View style={styles.thumbWrap}>
          {item.thumbnail_url ? (
            <Image
              source={{ uri: item.thumbnail_url }}
              style={styles.thumb}
              resizeMode="cover"
            />
          ) : (
            <View style={styles.thumbPlaceholder}>
              <Text style={styles.thumbEmoji}>📖</Text>
            </View>
          )}
        </View>
        <View style={styles.info}>
          <Text style={styles.cardTitle} numberOfLines={2}>{item.title}</Text>
          <Text style={styles.author} numberOfLines={1}>{item.author}</Text>
          <Text style={styles.likes}>❤️ {item.likes}</Text>
        </View>
      </TouchableOpacity>
    );
  }

  return (
    <View style={styles.root}>
      <AnimatedBackground soft />

      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>

        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn} accessibilityLabel="뒤로">
            <Text style={styles.backText}>‹</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>4컷 만화</Text>
          <View style={styles.headerRight} />
        </View>

        {loading && <SkeletonGrid />}

        {!loading && error && (
          <View style={styles.center}>
            <Text style={styles.errorEmoji}>😢</Text>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        )}

        {!loading && !error && mangas.length === 0 && (
          <View style={styles.center}>
            <Text style={styles.emptyEmoji}>📭</Text>
            <Text style={styles.emptyText}>아직 등록된 만화가 없어요</Text>
          </View>
        )}

        {!loading && !error && mangas.length > 0 && (
          <FlatList
            data={mangas}
            keyExtractor={item => item.id}
            renderItem={renderItem}
            numColumns={2}
            contentContainerStyle={styles.list}
            columnWrapperStyle={styles.row}
            showsVerticalScrollIndicator={false}
            onRefresh={() => fetchMangas(true)}
            refreshing={loading}
            onEndReached={handleEndReached}
            onEndReachedThreshold={0.5}
            ListFooterComponent={loadingMore ? (
              <View style={styles.footerLoader}><ActivityIndicator size="small" color="#f4a261" /></View>
            ) : null}
            removeClippedSubviews
          />
        )}

      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: MK.bg },
  safe: { flex: 1, backgroundColor: 'transparent' },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(255,255,255,0.85)',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(75,63,140,0.08)',
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  backBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#F1EEFF', alignItems: 'center', justifyContent: 'center' },
  backText: { fontSize: 28, lineHeight: 30, marginTop: -2, color: MK.primary },
  headerTitle: { flex: 1, fontFamily: FONT.kr, fontSize: 20, color: MK.ink },
  headerRight: { width: 0 },

  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 },
  errorEmoji: { fontSize: 48 },
  errorText: { fontSize: 14, fontWeight: '700', color: MK.danger, textAlign: 'center' },
  emptyEmoji: { fontSize: 48 },
  emptyText: { fontFamily: FONT.kr, fontSize: 17, color: MK.ink },

  list: { padding: LIST_PADDING, paddingBottom: 32 },
  row: { gap: COLUMN_GAP, marginBottom: COLUMN_GAP },

  card: {
    width: CARD_WIDTH,
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    overflow: 'hidden',
    ...SHADOW,
  },
  thumbWrap: { width: '100%', aspectRatio: 4 / 3 },
  thumb: { width: '100%', height: '100%' },
  thumbPlaceholder: {
    width: '100%', height: '100%',
    backgroundColor: MK.yellow,
    alignItems: 'center', justifyContent: 'center',
  },
  thumbEmoji: { fontSize: 40 },
  info: { padding: 10, gap: 3 },
  cardTitle: { fontFamily: FONT.kr, fontSize: 15, color: MK.ink, lineHeight: 20 },
  author: { fontSize: 11, fontWeight: '600', color: MK.sub },
  likes: { fontSize: 11, fontWeight: '700', color: MK.pinkInk, marginTop: 2 },

  /* 스켈레톤 */
  skelGrid: {
    flex: 1, flexDirection: 'row', flexWrap: 'wrap',
    padding: LIST_PADDING, gap: COLUMN_GAP,
  },
  skelThumb: {
    width: '100%', aspectRatio: 4 / 3,
    backgroundColor: '#ECE6FA', borderRadius: 4,
  },
  skelTitle: {
    height: 12, width: '70%',
    backgroundColor: '#ECE6FA', borderRadius: 4,
    marginHorizontal: 10, marginTop: 10,
  },
  skelSub: {
    height: 10, width: '40%',
    backgroundColor: '#ECE6FA', borderRadius: 4,
    marginHorizontal: 10, marginTop: 6, marginBottom: 10,
  },

  footerLoader: { paddingVertical: 16, alignItems: 'center' },
});
