import React, { useEffect, useState, useMemo } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  FlatList, TextInput, Image, ActivityIndicator,
  Dimensions, ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { MainStackParamList } from '../navigation/types';
import { supabase } from '../services/supabase';

type Nav = StackNavigationProp<MainStackParamList>;

const SCREEN_WIDTH = Dimensions.get('window').width;
const CARD_IMG_HEIGHT = 160;

const REGIONS = ['전체', '서울', '충청', '경상', '전라', '제주'] as const;
type Region = typeof REGIONS[number];

interface Hotplace {
  id: string;
  name: string;
  region: string;
  address: string | null;
  description: string | null;
  image_url: string | null;
  likes: number;
}

function HotplaceCard({ item, onPress }: { item: Hotplace; onPress: () => void }) {
  return (
    <TouchableOpacity style={styles.card} activeOpacity={0.88} onPress={onPress}>
      {item.image_url ? (
        <Image source={{ uri: item.image_url }} style={styles.cardImage} resizeMode="cover" />
      ) : (
        <View style={[styles.cardImage, styles.cardImagePlaceholder]}>
          <Text style={styles.cardImagePlaceholderEmoji}>🗺️</Text>
        </View>
      )}
      <View style={styles.cardBody}>
        <View style={styles.cardTop}>
          <View style={styles.regionTag}>
            <Text style={styles.regionTagText}>{item.region}</Text>
          </View>
          <View style={styles.likeChip}>
            <Text style={styles.likeChipText}>❤️ {item.likes}</Text>
          </View>
        </View>
        <Text style={styles.cardName} numberOfLines={1}>{item.name}</Text>
        {item.description ? (
          <Text style={styles.cardDesc} numberOfLines={2}>{item.description}</Text>
        ) : null}
      </View>
    </TouchableOpacity>
  );
}

export default function HotplaceScreen() {
  const navigation = useNavigation<Nav>();
  const [places, setPlaces]     = useState<Hotplace[]>([]);
  const [loading, setLoading]   = useState(true);
  const [error, setError]       = useState<string | null>(null);
  const [search, setSearch]     = useState('');
  const [region, setRegion]     = useState<Region>('전체');
  const [isAdmin, setIsAdmin]   = useState(false);

  useEffect(() => {
    fetchPlaces();
    checkAdmin();
  }, []);

  async function checkAdmin() {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const { data } = await supabase
      .from('profiles')
      .select('is_admin')
      .eq('id', user.id)
      .maybeSingle();
    setIsAdmin(data?.is_admin === true);
  }

  async function fetchPlaces() {
    setLoading(true);
    const { data, error: dbErr } = await supabase
      .from('hotplaces')
      .select('id, name, region, address, description, image_url, likes')
      .order('created_at', { ascending: false });

    if (dbErr) setError(dbErr.message);
    else setPlaces((data ?? []) as Hotplace[]);
    setLoading(false);
  }

  const filtered = useMemo(() => {
    let list = places;
    if (region !== '전체') list = list.filter(p => p.region === region);
    const q = search.trim().toLowerCase();
    if (q) list = list.filter(p =>
      p.name.toLowerCase().includes(q) ||
      (p.description ?? '').toLowerCase().includes(q),
    );
    return list;
  }, [places, region, search]);

  return (
    <View style={styles.root}>
      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>

        {/* 헤더 */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <Text style={styles.backText}>← 뒤로</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>🗺️ 핫플 &amp; 여행</Text>
          <View style={styles.headerRight} />
        </View>

        {/* 검색창 */}
        <View style={styles.searchWrap}>
          <TextInput
            style={styles.searchInput}
            placeholder="장소명 또는 설명 검색"
            placeholderTextColor="#8ab4d8"
            value={search}
            onChangeText={setSearch}
            returnKeyType="search"
          />
        </View>

        {/* 지역 탭 */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.tabScroll}
          contentContainerStyle={styles.tabContent}
        >
          {REGIONS.map(r => (
            <TouchableOpacity
              key={r}
              style={[styles.tab, region === r && styles.tabActive]}
              activeOpacity={0.8}
              onPress={() => setRegion(r)}
            >
              <Text style={[styles.tabText, region === r && styles.tabTextActive]}>{r}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* 로딩 */}
        {loading && (
          <View style={styles.center}>
            <ActivityIndicator size="large" color="#4a90d9" />
            <Text style={styles.loadingText}>불러오는 중...</Text>
          </View>
        )}

        {/* 에러 */}
        {!loading && error && (
          <View style={styles.center}>
            <Text style={styles.stateEmoji}>😢</Text>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        )}

        {/* 빈 상태 */}
        {!loading && !error && filtered.length === 0 && (
          <View style={styles.center}>
            <Text style={styles.stateEmoji}>🗺️</Text>
            <Text style={styles.emptyText}>
              {search || region !== '전체' ? '검색 결과가 없어요' : '아직 등록된 핫플이 없어요'}
            </Text>
          </View>
        )}

        {/* 목록 */}
        {!loading && !error && filtered.length > 0 && (
          <FlatList
            data={filtered}
            keyExtractor={item => item.id}
            renderItem={({ item }) => (
              <HotplaceCard
                item={item}
                onPress={() => navigation.navigate('HotplaceDetail', { id: item.id })}
              />
            )}
            contentContainerStyle={styles.list}
            showsVerticalScrollIndicator={false}
            ItemSeparatorComponent={() => <View style={styles.separator} />}
            onRefresh={fetchPlaces}
            refreshing={loading}
          />
        )}

        {/* 관리자 FAB */}
        {isAdmin && (
          <TouchableOpacity style={styles.fab} activeOpacity={0.85}>
            <Text style={styles.fabText}>＋</Text>
          </TouchableOpacity>
        )}

      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#e6f3ff' },
  safe: { flex: 1, backgroundColor: 'transparent' },

  /* 헤더 */
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(255,255,255,0.85)',
    borderBottomWidth: 1.5,
    borderBottomColor: '#b8d8f0',
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  backBtn: { width: 60 },
  backText: { fontSize: 14, fontWeight: '900', color: '#2e86c1' },
  headerTitle: { fontSize: 18, fontWeight: '900', color: '#1a3a5c', letterSpacing: 0.5 },
  headerRight: { width: 60 },

  /* 검색 */
  searchWrap: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: 'rgba(255,255,255,0.7)',
    borderBottomWidth: 1,
    borderBottomColor: '#d0e8f8',
  },
  searchInput: {
    height: 40,
    backgroundColor: '#ffffff',
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: '#90c5e8',
    paddingHorizontal: 16,
    fontSize: 14,
    fontWeight: '600',
    color: '#1a3a5c',
  },

  /* 지역 탭 */
  tabScroll: {
    backgroundColor: 'rgba(255,255,255,0.7)',
    borderBottomWidth: 1,
    borderBottomColor: '#d0e8f8',
    maxHeight: 48,
  },
  tabContent: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    gap: 8,
    flexDirection: 'row',
    alignItems: 'center',
  },
  tab: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: '#90c5e8',
    backgroundColor: '#ffffff',
  },
  tabActive: {
    backgroundColor: '#2e86c1',
    borderColor: '#2e86c1',
  },
  tabText: { fontSize: 13, fontWeight: '700', color: '#2e86c1' },
  tabTextActive: { color: '#ffffff' },

  /* 상태 */
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 },
  loadingText: { fontSize: 14, fontWeight: '700', color: '#2e86c1' },
  stateEmoji: { fontSize: 48 },
  errorText: { fontSize: 14, fontWeight: '700', color: '#e74c3c', textAlign: 'center' },
  emptyText: { fontSize: 14, fontWeight: '700', color: '#6a9bbf' },

  /* 목록 */
  list: { paddingVertical: 12, paddingHorizontal: 12, paddingBottom: 90, gap: 12 },
  separator: { height: 0 },

  /* 카드 */
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: '#b8d8f0',
    overflow: 'hidden',
    shadowColor: '#4a90d9',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.12,
    shadowRadius: 6,
    elevation: 3,
  },
  cardImage: {
    width: '100%',
    height: CARD_IMG_HEIGHT,
  },
  cardImagePlaceholder: {
    backgroundColor: '#d0eaf8',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardImagePlaceholderEmoji: { fontSize: 48 },
  cardBody: {
    padding: 12,
    gap: 6,
  },
  cardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  regionTag: {
    backgroundColor: '#2e86c1',
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 6,
  },
  regionTagText: { fontSize: 11, fontWeight: '900', color: '#ffffff' },
  likeChip: {
    backgroundColor: '#fff0f3',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#ffb3c1',
  },
  likeChipText: { fontSize: 11, fontWeight: '700', color: '#c0392b' },
  cardName: { fontSize: 16, fontWeight: '900', color: '#1a3a5c' },
  cardDesc: { fontSize: 13, fontWeight: '500', color: '#4a6a8a', lineHeight: 19 },

  /* FAB */
  fab: {
    position: 'absolute',
    bottom: 28,
    right: 22,
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: '#2e86c1',
    borderWidth: 2.5,
    borderColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#2e86c1',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.5,
    shadowRadius: 8,
    elevation: 6,
  },
  fabText: { fontSize: 26, fontWeight: '900', color: '#fff', lineHeight: 30 },
});
