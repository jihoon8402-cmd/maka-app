import React, { useState, useCallback, useRef } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  FlatList, ActivityIndicator, Image,
  Modal, Dimensions, Animated,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { MainStackParamList } from '../navigation/types';
import { supabase } from '../services/supabase';
import AnimatedBackground from '../components/AnimatedBackground';

type Nav = StackNavigationProp<MainStackParamList>;

interface FashionPost {
  id: string;
  image_url: string;
  caption: string;
  likes: number;
}

const LIST_PADDING = 10;
const COLUMN_GAP   = 6;
const CARD_WIDTH   = (Dimensions.get('window').width - LIST_PADDING * 2 - COLUMN_GAP) / 2;
const PAGE_SIZE    = 20;

const TIPS = [
  '📸 전신샷은 거울 앞에서!',
  '🎭 마스크 쓰면 더 쿨해요',
  '🕶️ 선글라스는 스타일 UP!',
  '🙈 뒤돌아 찍으면 신비로워요',
  '✂️ 옷만 나와도 충분해요',
  '🌅 자연광이 최고의 필터예요',
];

/* ── Supabase Storage 썸네일 URL 생성 ── */
function thumbUrl(url: string, width = 400): string {
  // Supabase Storage public URL 패턴:
  // .../storage/v1/object/public/bucket/path
  // → .../storage/v1/render/image/public/bucket/path?width=W&resize=contain
  if (url.includes('/storage/v1/object/public/')) {
    return url.replace(
      '/storage/v1/object/public/',
      '/storage/v1/render/image/public/',
    ) + `?width=${width}&resize=contain`;
  }
  return url;
}

/* ── 스켈레톤 카드 ── */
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
      <Animated.View style={[styles.skeletonImg, { opacity }]} />
      <Animated.View style={[styles.skeletonText, { opacity }]} />
    </View>
  );
}

function SkeletonGrid() {
  return (
    <View style={styles.skeletonGrid}>
      {[0,1,2,3,4,5].map(i => (
        <SkeletonCard key={i} />
      ))}
    </View>
  );
}

export default function FashionScreen() {
  const navigation = useNavigation<Nav>();
  const [posts, setPosts]         = useState<FashionPost[]>([]);
  const [loading, setLoading]     = useState(true);
  const [error, setError]         = useState<string | null>(null);
  const [tipModal, setTipModal]   = useState(false);
  const [hasMore, setHasMore]     = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);

  useFocusEffect(
    useCallback(() => {
      fetchPosts(true);
    }, []),
  );

  async function fetchPosts(reset = false) {
    if (reset) { setLoading(true); setHasMore(true); }
    else { setLoadingMore(true); }

    const from = reset ? 0 : posts.length;
    const { data, error: dbErr } = await supabase
      .from('fashion_posts')
      .select('id, image_url, caption, likes')
      .order('created_at', { ascending: false })
      .range(from, from + PAGE_SIZE - 1);

    if (dbErr) { setError(dbErr.message); }
    else {
      const newPosts = (data ?? []) as FashionPost[];
      setPosts(prev => reset ? newPosts : [...prev, ...newPosts]);
      if (newPosts.length < PAGE_SIZE) setHasMore(false);
    }
    setLoading(false);
    setLoadingMore(false);
  }

  function handleEndReached() {
    if (!loadingMore && hasMore && !loading) fetchPosts(false);
  }

  function renderItem({ item }: { item: FashionPost }) {
    return (
      <TouchableOpacity
        style={styles.card}
        activeOpacity={0.88}
        onPress={() => navigation.navigate('FashionDetail', { id: item.id })}
      >
        <Image
          source={{ uri: thumbUrl(item.image_url) }}
          style={styles.cardImage}
          resizeMode="cover"
        />
        {item.caption ? (
          <Text style={styles.caption} numberOfLines={1}>{item.caption}</Text>
        ) : null}
      </TouchableOpacity>
    );
  }

  function renderFooter() {
    if (!loadingMore) return null;
    return (
      <View style={styles.footerLoader}>
        <ActivityIndicator size="small" color="#ff85a1" />
      </View>
    );
  }

  return (
    <View style={styles.root}>
      <AnimatedBackground bgColor="#fff0f5" textColor="#ffb3c6" />

      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>

        {/* 헤더 */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <Text style={styles.backText}>← 뒤로</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>오늘 뭐 입었어? 👗</Text>
          <View style={styles.headerRight} />
        </View>

        {/* 꿀팁 배너 */}
        <TouchableOpacity style={styles.tipBanner} activeOpacity={0.8} onPress={() => setTipModal(true)}>
          <Text style={styles.tipBannerText}>💡 더 멋지게 찍는 꿀팁 보기 →</Text>
        </TouchableOpacity>

        {/* 스켈레톤 로딩 */}
        {loading && <SkeletonGrid />}

        {/* 에러 */}
        {!loading && error && (
          <View style={styles.center}>
            <Text style={styles.stateEmoji}>😢</Text>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        )}

        {/* 빈 상태 */}
        {!loading && !error && posts.length === 0 && (
          <View style={styles.center}>
            <Text style={styles.stateEmoji}>👗</Text>
            <Text style={styles.emptyText}>아직 올라온 스타일이 없어요</Text>
            <Text style={styles.emptySubText}>첫 번째로 스타일을 올려보세요!</Text>
          </View>
        )}

        {/* 그리드 */}
        {!loading && !error && posts.length > 0 && (
          <FlatList
            data={posts}
            keyExtractor={item => item.id}
            renderItem={renderItem}
            numColumns={2}
            contentContainerStyle={styles.list}
            columnWrapperStyle={styles.row}
            showsVerticalScrollIndicator={false}
            onRefresh={() => fetchPosts(true)}
            refreshing={loading}
            onEndReached={handleEndReached}
            onEndReachedThreshold={0.5}
            ListFooterComponent={renderFooter}
            removeClippedSubviews
          />
        )}

        <TouchableOpacity style={styles.fab} activeOpacity={0.85}
          onPress={() => navigation.navigate('FashionUpload')}>
          <Text style={styles.fabText}>+</Text>
        </TouchableOpacity>

      </SafeAreaView>

      {/* 꿀팁 모달 */}
      <Modal visible={tipModal} transparent animationType="fade" onRequestClose={() => setTipModal(false)}>
        <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPress={() => setTipModal(false)}>
          <View style={styles.modalBox}>
            <Text style={styles.modalTitle}>📸 이런 사진이 더 멋있어요!</Text>
            <View style={styles.modalDivider} />
            {TIPS.map((tip, i) => (
              <Text key={i} style={styles.modalTip}>{tip}</Text>
            ))}
            <TouchableOpacity style={styles.modalCloseBtn} onPress={() => setTipModal(false)}>
              <Text style={styles.modalCloseText}>확인!</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#fff0f5' },
  safe: { flex: 1, backgroundColor: 'transparent' },

  /* 헤더 */
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(255,255,255,0.78)',
    borderBottomWidth: 1.5,
    borderBottomColor: 'rgba(255,133,161,0.25)',
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  backBtn: { width: 60 },
  backText: { fontSize: 14, fontWeight: '900', color: '#ff2d55' },
  headerTitle: { fontSize: 17, fontWeight: '900', color: '#1a0010', letterSpacing: 0.3 },
  headerRight: { width: 60 },

  /* 꿀팁 배너 */
  tipBanner: {
    backgroundColor: 'rgba(255,133,161,0.18)',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,133,161,0.3)',
    paddingHorizontal: 16,
    paddingVertical: 9,
  },
  tipBannerText: { fontSize: 12, fontWeight: '700', color: '#c2185b' },

  /* 상태 */
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10 },
  loadingText: { fontSize: 14, fontWeight: '700', color: '#c2185b' },
  stateEmoji: { fontSize: 48 },
  errorText: { fontSize: 14, fontWeight: '700', color: '#ff2d55', textAlign: 'center' },
  emptyText: { fontSize: 15, fontWeight: '800', color: '#c2185b' },
  emptySubText: { fontSize: 12, fontWeight: '600', color: '#f48fb1' },

  /* 그리드 */
  list: { padding: LIST_PADDING, paddingBottom: 80 },
  row: { gap: COLUMN_GAP, marginBottom: COLUMN_GAP },

  /* 카드 */
  card: {
    width: CARD_WIDTH,
    backgroundColor: '#fff',
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: 'rgba(255,133,161,0.35)',
    shadowColor: '#ff85a1',
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 3,
  },
  cardImage: { width: '100%', aspectRatio: 1 },
  caption: {
    fontSize: 11,
    fontWeight: '600',
    color: '#555',
    paddingHorizontal: 8,
    paddingVertical: 6,
  },

  /* 스켈레톤 */
  skeletonGrid: {
    flex: 1, flexDirection: 'row', flexWrap: 'wrap',
    padding: LIST_PADDING, gap: COLUMN_GAP,
  },
  skeletonImg: {
    width: '100%', aspectRatio: 1,
    backgroundColor: '#f0d0d8', borderRadius: 4,
  },
  skeletonText: {
    height: 10, width: '60%',
    backgroundColor: '#f0d0d8', borderRadius: 4,
    marginHorizontal: 8, marginVertical: 8,
  },

  /* 더보기 로더 */
  footerLoader: { paddingVertical: 16, alignItems: 'center' },

  /* FAB */
  fab: {
    position: 'absolute',
    bottom: 28,
    right: 22,
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: '#ff85a1',
    borderWidth: 2.5,
    borderColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#ff2d55',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 6,
  },
  fabText: { fontSize: 26, fontWeight: '900', color: '#fff', lineHeight: 30 },

  /* 모달 */
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
  },
  modalBox: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 24,
    width: '100%',
    gap: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.18,
    shadowRadius: 16,
    elevation: 10,
  },
  modalTitle: { fontSize: 16, fontWeight: '900', color: '#1a0010' },
  modalDivider: { height: 1, backgroundColor: '#f8bbd0', marginVertical: 2 },
  modalTip: { fontSize: 14, fontWeight: '600', color: '#444', lineHeight: 22 },
  modalCloseBtn: {
    marginTop: 8,
    backgroundColor: '#ff85a1',
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: 'center',
  },
  modalCloseText: { fontSize: 14, fontWeight: '900', color: '#fff' },
});
