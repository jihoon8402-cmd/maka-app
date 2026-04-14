import React, { useEffect, useState, useMemo } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  FlatList, TextInput, ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { MainStackParamList } from '../navigation/types';
import { supabase } from '../services/supabase';
import AnimatedBackground from '../components/AnimatedBackground';

type Nav = StackNavigationProp<MainStackParamList>;

interface GameTip {
  id: string;
  title: string;
  game_name: string;
  views: number;
  likes: number;
  created_at: string;
  profiles: { nickname: string } | null;
}

function formatDate(iso: string): string {
  const d = new Date(iso);
  return `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`;
}

function TipItem({ item, onPress }: { item: GameTip; onPress: () => void }) {
  return (
    <TouchableOpacity style={styles.item} activeOpacity={0.85} onPress={onPress}>
      <View style={styles.itemTop}>
        <View style={styles.gameTag}>
          <Text style={styles.gameTagText}>{item.game_name}</Text>
        </View>
      </View>
      <Text style={styles.itemTitle} numberOfLines={2}>{item.title}</Text>
      <View style={styles.itemMeta}>
        <Text style={styles.metaText}>{item.profiles?.nickname ?? '익명'}</Text>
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

  useEffect(() => {
    fetchTips();
    checkAdmin();
  }, []);

  async function checkAdmin() {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const { data } = await supabase
      .from('profiles')
      .select('is_admin')
      .eq('id', user.id)
      .single();
    setIsAdmin(data?.is_admin === true);
  }

  async function fetchTips() {
    setLoading(true);
    const { data, error: dbErr } = await supabase
      .from('game_tips')
      .select('id, title, game_name, views, likes, created_at, profiles(nickname)')
      .order('created_at', { ascending: false });

    if (dbErr) setError(dbErr.message);
    else setTips((data ?? []) as GameTip[]);
    setLoading(false);
  }

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return tips;
    return tips.filter(
      t => t.title.toLowerCase().includes(q) || t.game_name.toLowerCase().includes(q),
    );
  }, [tips, search]);

  return (
    <View style={styles.root}>
      <AnimatedBackground bgColor="#1a1a2e" textColor="#4a9eff" />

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
  root: { flex: 1, backgroundColor: '#1a1a2e' },
  safe: { flex: 1, backgroundColor: 'transparent' },

  /* 헤더 */
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(255,255,255,0.07)',
    borderBottomWidth: 1.5,
    borderBottomColor: 'rgba(255,255,255,0.1)',
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  backBtn: { width: 60 },
  backText: { fontSize: 14, fontWeight: '900', color: '#4a9eff' },
  headerTitle: { fontSize: 18, fontWeight: '900', color: '#ffffff', letterSpacing: 0.5 },
  headerRight: { width: 60 },

  /* 검색 */
  searchWrap: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.08)',
  },
  searchInput: {
    height: 40,
    backgroundColor: '#ffffff',
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 16,
    fontSize: 14,
    fontWeight: '600',
    color: '#1a1a2e',
  },

  /* 상태 */
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 },
  loadingText: { fontSize: 14, fontWeight: '700', color: '#aac4ff' },
  stateEmoji: { fontSize: 48 },
  errorText: { fontSize: 14, fontWeight: '700', color: '#ff6b8a', textAlign: 'center' },
  emptyText: { fontSize: 14, fontWeight: '700', color: '#7a8bb0' },

  /* 목록 */
  list: { paddingVertical: 8, paddingBottom: 80 },
  separator: { height: 1, backgroundColor: 'rgba(255,255,255,0.06)', marginHorizontal: 14 },

  /* 아이템 */
  item: {
    backgroundColor: '#ffffff',
    paddingHorizontal: 14,
    paddingVertical: 8,
    gap: 3,
  },
  itemTop: { flexDirection: 'row' },
  gameTag: {
    backgroundColor: '#00c853',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 5,
    alignSelf: 'flex-start',
  },
  gameTagText: { fontSize: 10, fontWeight: '900', color: '#fff' },
  itemTitle: { fontSize: 13, fontWeight: '800', color: '#1a1a2e', lineHeight: 18 },
  itemMeta: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  metaText: { fontSize: 10, fontWeight: '600', color: '#4a5a7a' },
  metaDot: { fontSize: 10, color: '#b0bcd4' },
  metaDate: { fontSize: 10, fontWeight: '600', color: '#7a8bb0' },

  /* FAB */
  fab: {
    position: 'absolute',
    bottom: 28,
    right: 22,
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: '#4a9eff',
    borderWidth: 2.5,
    borderColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#4a9eff',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.5,
    shadowRadius: 8,
    elevation: 6,
  },
  fabText: { fontSize: 26, fontWeight: '900', color: '#fff', lineHeight: 30 },
});
