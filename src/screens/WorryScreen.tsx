import React, { useEffect, useState, useMemo, useCallback } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  FlatList, ScrollView, ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { MainStackParamList } from '../navigation/types';
import { supabase } from '../services/supabase';
import AnimatedBackground from '../components/AnimatedBackground';

type Nav = StackNavigationProp<MainStackParamList>;

const CATEGORIES = ['전체', '학교생활', '친구관계', '가족', '공부', '기타'] as const;

const CATEGORY_COLOR: Record<string, string> = {
  '학교생활': '#3b82f6',
  '친구관계': '#00c853',
  '가족':     '#ff9800',
  '공부':     '#9c27b0',
  '기타':     '#9e9e9e',
};

interface Worry {
  id: string;
  title: string;
  category: string | null;
  is_anonymous: boolean;
  likes: number;
  created_at: string;
  profiles: { nickname: string } | null;
  worry_comments: { count: number }[];
}

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1)  return '방금 전';
  if (mins < 60) return `${mins}분 전`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}시간 전`;
  return `${Math.floor(hours / 24)}일 전`;
}

function WorryItem({ item, onPress }: { item: Worry; onPress: () => void }) {
  const commentCount = item.worry_comments?.[0]?.count ?? 0;
  const catColor = item.category ? (CATEGORY_COLOR[item.category] ?? '#9e9e9e') : null;

  return (
    <TouchableOpacity style={styles.item} activeOpacity={0.85} onPress={onPress}>
      <View style={styles.itemTop}>
        {item.category && catColor && (
          <View style={[styles.catTag, { backgroundColor: catColor }]}>
            <Text style={styles.catTagText}>{item.category}</Text>
          </View>
        )}
        <Text style={styles.itemTime}>{timeAgo(item.created_at)}</Text>
      </View>
      <Text style={styles.itemTitle} numberOfLines={2}>{item.title}</Text>
      <View style={styles.itemBottom}>
        <Text style={styles.itemAuthor}>
          {item.is_anonymous ? '익명' : (item.profiles?.nickname ?? '알 수 없음')}
        </Text>
        <View style={styles.itemStats}>
          <Text style={styles.statText}>❤️ {item.likes}</Text>
          <Text style={styles.statText}>💬 {commentCount}</Text>
        </View>
      </View>
    </TouchableOpacity>
  );
}

export default function WorryScreen() {
  const navigation = useNavigation<Nav>();
  const [worries, setWorries]     = useState<Worry[]>([]);
  const [loading, setLoading]     = useState(true);
  const [error, setError]         = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<string>('전체');

  useFocusEffect(
    useCallback(() => { fetchWorries(); }, []),
  );

  async function fetchWorries() {
    setLoading(true);
    const { data, error: dbErr } = await supabase
      .from('worries')
      .select('id, title, category, is_anonymous, likes, created_at, profiles(nickname), worry_comments(count)')
      .order('created_at', { ascending: false });

    if (dbErr) setError(dbErr.message);
    else setWorries((data ?? []) as Worry[]);
    setLoading(false);
  }

  const filtered = useMemo(() => {
    if (activeTab === '전체') return worries;
    return worries.filter(w => w.category === activeTab);
  }, [worries, activeTab]);

  return (
    <View style={styles.root}>
      <AnimatedBackground bgColor="#f0e6ff" textColor="#c084fc" />

      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>

        {/* 헤더 */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <Text style={styles.backText}>← 뒤로</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>💬 고민 털어놓기</Text>
          <View style={styles.headerRight} />
        </View>

        {/* 카테고리 탭 */}
        <View style={styles.tabWrap}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabScroll}>
            {CATEGORIES.map(cat => (
              <TouchableOpacity
                key={cat}
                style={[styles.tab, activeTab === cat && styles.tabActive]}
                onPress={() => setActiveTab(cat)}
                activeOpacity={0.75}
              >
                <Text style={[styles.tabText, activeTab === cat && styles.tabTextActive]}>
                  {cat}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {/* 로딩 */}
        {loading && (
          <View style={styles.center}>
            <ActivityIndicator size="large" color="#9c27b0" />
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
            <Text style={styles.stateEmoji}>💭</Text>
            <Text style={styles.emptyText}>
              {activeTab === '전체' ? '아직 고민이 없어요' : `${activeTab} 고민이 없어요`}
            </Text>
            <Text style={styles.emptySubText}>첫 번째 고민을 올려보세요!</Text>
          </View>
        )}

        {/* 목록 */}
        {!loading && !error && filtered.length > 0 && (
          <FlatList
            data={filtered}
            keyExtractor={item => item.id}
            renderItem={({ item }) =>
              <WorryItem
                item={item}
                onPress={() => navigation.navigate('WorryDetail', { id: item.id })}
              />
            }
            contentContainerStyle={styles.list}
            showsVerticalScrollIndicator={false}
            ItemSeparatorComponent={() => <View style={styles.separator} />}
            onRefresh={fetchWorries}
            refreshing={loading}
          />
        )}

        {/* FAB */}
        <TouchableOpacity
          style={styles.fab}
          activeOpacity={0.85}
          onPress={() => navigation.navigate('WorryWrite')}
        >
          <Text style={styles.fabText}>＋</Text>
        </TouchableOpacity>

      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#f0e6ff' },
  safe: { flex: 1, backgroundColor: 'transparent' },

  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: 'rgba(255,255,255,0.75)',
    borderBottomWidth: 1.5, borderBottomColor: 'rgba(156,39,176,0.15)',
    paddingHorizontal: 14, paddingVertical: 10,
  },
  backBtn: { width: 60 },
  backText: { fontSize: 14, fontWeight: '900', color: '#9c27b0' },
  headerTitle: { fontSize: 17, fontWeight: '900', color: '#1a001a' },
  headerRight: { width: 60 },

  /* 탭 */
  tabWrap: {
    backgroundColor: 'rgba(255,255,255,0.6)',
    borderBottomWidth: 1, borderBottomColor: 'rgba(156,39,176,0.12)',
  },
  tabScroll: { paddingHorizontal: 12, paddingVertical: 8, gap: 8 },
  tab: {
    paddingHorizontal: 14, paddingVertical: 6,
    borderRadius: 16, borderWidth: 1.5, borderColor: 'rgba(156,39,176,0.3)',
    backgroundColor: 'transparent',
  },
  tabActive: { backgroundColor: '#9c27b0', borderColor: '#9c27b0' },
  tabText: { fontSize: 12, fontWeight: '700', color: '#9c27b0' },
  tabTextActive: { color: '#fff' },

  /* 상태 */
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10 },
  loadingText: { fontSize: 14, fontWeight: '700', color: '#9c27b0' },
  stateEmoji: { fontSize: 48 },
  errorText: { fontSize: 14, fontWeight: '700', color: '#ff2d55', textAlign: 'center' },
  emptyText: { fontSize: 15, fontWeight: '800', color: '#9c27b0' },
  emptySubText: { fontSize: 12, fontWeight: '600', color: '#c084fc' },

  /* 목록 */
  list: { paddingVertical: 6, paddingBottom: 80 },
  separator: { height: 1, backgroundColor: 'rgba(156,39,176,0.08)', marginHorizontal: 14 },

  /* 아이템 */
  item: {
    backgroundColor: 'rgba(255,255,255,0.88)',
    paddingHorizontal: 16, paddingVertical: 12, gap: 5,
  },
  itemTop: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  catTag: {
    paddingHorizontal: 8, paddingVertical: 2,
    borderRadius: 5,
  },
  catTagText: { fontSize: 10, fontWeight: '900', color: '#fff' },
  itemTime: { fontSize: 11, fontWeight: '600', color: '#bbb', marginLeft: 'auto' },
  itemTitle: { fontSize: 14, fontWeight: '800', color: '#1a001a', lineHeight: 20 },
  itemBottom: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  itemAuthor: { fontSize: 11, fontWeight: '600', color: '#888' },
  itemStats: { flexDirection: 'row', gap: 10 },
  statText: { fontSize: 11, fontWeight: '700', color: '#aaa' },

  /* FAB */
  fab: {
    position: 'absolute', bottom: 28, right: 22,
    width: 52, height: 52, borderRadius: 26,
    backgroundColor: '#9c27b0', borderWidth: 2.5, borderColor: '#fff',
    alignItems: 'center', justifyContent: 'center',
    shadowColor: '#9c27b0',
    shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.45, shadowRadius: 8, elevation: 6,
  },
  fabText: { fontSize: 26, fontWeight: '900', color: '#fff', lineHeight: 30 },
});
