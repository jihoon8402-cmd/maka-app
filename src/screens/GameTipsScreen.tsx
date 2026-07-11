import React, { useState, useMemo, useCallback } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  FlatList, TextInput, ActivityIndicator, ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { MainStackParamList } from '../navigation/types';
import { supabase } from '../services/supabase';
import AnimatedBackground from '../components/AnimatedBackground';

type Nav = StackNavigationProp<MainStackParamList>;

const TABS = ['전체', '마인크래프트', '브롤스타즈', '로블록스', '포트나이트', '기타'] as const;
type Tab = typeof TABS[number];

const GAME_TAG_COLORS: Record<string, string> = {
  '마인크래프트': '#4caf50',
  '브롤스타즈':   '#ff9800',
  '로블록스':     '#e53935',
  '포트나이트':   '#5c6bc0',
  '기타':         '#7986cb',
};
function gameTagColor(name: string): string {
  return GAME_TAG_COLORS[name] ?? '#7986cb';
}

interface GameTip {
  id: string;
  title: string;
  game_name: string;
  views: number;
  likes: number;
  created_at: string;
  profiles: { nickname: string }[];
}

function formatDate(iso: string): string {
  const d = new Date(iso);
  return `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`;
}

function TipItem({ item, onPress }: { item: GameTip; onPress: () => void }) {
  return (
    <TouchableOpacity style={styles.item} activeOpacity={0.85} onPress={onPress}>
      <View style={styles.itemTop}>
        <View style={[styles.gameTag, { backgroundColor: gameTagColor(item.game_name) }]}>
          <Text style={styles.gameTagText}>{item.game_name}</Text>
        </View>
      </View>
      <Text style={styles.itemTitle} numberOfLines={2}>{item.title}</Text>
      <View style={styles.itemMeta}>
        <Text style={styles.metaText}>{item.profiles[0]?.nickname ?? '익명'}</Text>
        <Text style={styles.metaDot}>·</Text>
        <Text style={styles.metaText}>👁 {item.views}</Text>
        <Text style={styles.metaDot}>·</Text>
        <Text style={styles.metaText}>❤️ {item.likes}</Text>
        <Text style={[styles.metaDot, { flex: 1 }]} />
        <Text style={styles.metaDate}>{formatDate(item.created_at)}</Text>
      </View>
    </TouchableOpacity>
  );
}

export default function GameTipsScreen() {
  const navigation = useNavigation<Nav>();
  const [tips, setTips]       = useState<GameTip[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState<string | null>(null);
  const [search, setSearch]   = useState('');
  const [isAdmin, setIsAdmin] = useState(false);
  const [activeTab, setActiveTab] = useState<Tab>('전체');

  useFocusEffect(useCallback(() => {
    fetchTips();
    checkAdmin();
  }, []));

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

  async function fetchTips() {
    setLoading(true);
    const { data, error: dbErr } = await supabase
      .from('game_tips')
      .select('id, title, game_name, views, likes, created_at, profiles!game_tips_author_id_profiles_fkey(nickname)')
      .order('created_at', { ascending: false });

    if (dbErr) setError(dbErr.message);
    else setTips((data ?? []) as GameTip[]);
    setLoading(false);
  }

  const filtered = useMemo(() => {
    let result = tips;
    if (activeTab !== '전체') {
      result = result.filter(t => t.game_name === activeTab);
    }
    const q = search.trim().toLowerCase();
    if (q) {
      result = result.filter(
        t => t.title.toLowerCase().includes(q) || t.game_name.toLowerCase().includes(q),
      );
    }
    return result;
  }, [tips, search, activeTab]);

  return (
    <View style={styles.root}>
      <AnimatedBackground bgColor="#f0f4ff" textColor="#c5d0e8" />

      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>

        {/* 헤더 */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <Text style={styles.backText}>← 뒤로</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>🎮 게임 팁</Text>
          <View style={styles.headerRight} />
        </View>

        {/* 검색창 */}
        <View style={styles.searchWrap}>
          <TextInput
            style={styles.searchInput}
            placeholder="게임명 또는 제목 검색"
            placeholderTextColor="#aaa"
            value={search}
            onChangeText={setSearch}
            returnKeyType="search"
          />
        </View>

        {/* 카테고리 탭 */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.tabBar}
          contentContainerStyle={styles.tabBarContent}
        >
          {TABS.map(tab => (
            <TouchableOpacity
              key={tab}
              style={[styles.tab, activeTab === tab && styles.tabActive]}
              onPress={() => setActiveTab(tab)}
              activeOpacity={0.75}
            >
              <Text style={[styles.tabText, activeTab === tab && styles.tabTextActive]}>
                {tab}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* 로딩 */}
        {loading && (
          <View style={styles.center}>
            <ActivityIndicator size="large" color="#00c853" />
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
            <Text style={styles.stateEmoji}>🎮</Text>
            <Text style={styles.emptyText}>
              {search ? '검색 결과가 없어요' : '아직 등록된 팁이 없어요'}
            </Text>
          </View>
        )}

        {/* 목록 */}
        {!loading && !error && filtered.length > 0 && (
          <FlatList
            data={filtered}
            keyExtractor={item => item.id}
            renderItem={({ item }) =>
              <TipItem
                item={item}
                onPress={() => navigation.navigate('GameTipDetail', { id: item.id })}
              />
            }
            contentContainerStyle={styles.list}
            showsVerticalScrollIndicator={false}
            ItemSeparatorComponent={() => <View style={styles.separator} />}
            onRefresh={fetchTips}
            refreshing={loading}
          />
        )}

        {/* 글쓰기 FAB — 어드민만 표시 */}
        {isAdmin && (
          <TouchableOpacity
            style={styles.fab}
            activeOpacity={0.85}
            onPress={() => navigation.navigate('GameTipWrite')}
          >
            <Text style={styles.fabText}>＋</Text>
          </TouchableOpacity>
        )}

      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#f0f4ff' },
  safe: { flex: 1, backgroundColor: 'transparent' },

  /* 헤더 */
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#5c6bc0',
    borderBottomWidth: 0,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  backBtn: { width: 60 },
  backText: { fontSize: 14, fontWeight: '900', color: '#ffffff' },
  headerTitle: { fontSize: 18, fontWeight: '900', color: '#ffffff', letterSpacing: 0.5 },
  headerRight: { width: 60 },

  /* 검색 */
  searchWrap: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: '#edf0fa',
    borderBottomWidth: 1,
    borderBottomColor: '#dde3f0',
  },
  searchInput: {
    height: 40,
    backgroundColor: '#ffffff',
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: '#dde3f0',
    paddingHorizontal: 16,
    fontSize: 14,
    fontWeight: '600',
    color: '#2c3060',
  },

  /* 카테고리 탭 */
  tabBar: {
    backgroundColor: '#e3e9f7',
    borderBottomWidth: 1,
    borderBottomColor: '#dde3f0',
    flexGrow: 0,
  },
  tabBarContent: {
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 8,
  },
  tab: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: '#c8d0e8',
    backgroundColor: '#ffffff',
  },
  tabActive: {
    backgroundColor: '#5c6bc0',
    borderColor: '#5c6bc0',
  },
  tabText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#8892b0',
  },
  tabTextActive: {
    color: '#ffffff',
  },

  /* 상태 */
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 },
  loadingText: { fontSize: 14, fontWeight: '700', color: '#5c6bc0' },
  stateEmoji: { fontSize: 48 },
  errorText: { fontSize: 14, fontWeight: '700', color: '#e53935', textAlign: 'center' },
  emptyText: { fontSize: 14, fontWeight: '700', color: '#8892b0' },

  /* 목록 */
  list: { paddingVertical: 8, paddingHorizontal: 12, paddingBottom: 80, gap: 8 },
  separator: { height: 0 },

  /* 아이템 */
  item: {
    backgroundColor: '#ffffff',
    paddingHorizontal: 14,
    paddingVertical: 10,
    gap: 4,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#dde3f0',
    shadowColor: '#8892b0',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.15,
    shadowRadius: 3,
    elevation: 2,
  },
  itemTop: { flexDirection: 'row' },
  gameTag: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 5,
    alignSelf: 'flex-start',
  },
  gameTagText: { fontSize: 10, fontWeight: '900', color: '#fff' },
  itemTitle: { fontSize: 13, fontWeight: '800', color: '#2c3060', lineHeight: 18 },
  itemMeta: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  metaText: { fontSize: 10, fontWeight: '600', color: '#6672a0' },
  metaDot: { fontSize: 10, color: '#c0c8e0' },
  metaDate: { fontSize: 10, fontWeight: '600', color: '#8892b0' },

  /* FAB */
  fab: {
    position: 'absolute',
    bottom: 28,
    right: 22,
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: '#5c6bc0',
    borderWidth: 2.5,
    borderColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#5c6bc0',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 6,
  },
  fabText: { fontSize: 26, fontWeight: '900', color: '#fff', lineHeight: 30 },
});
