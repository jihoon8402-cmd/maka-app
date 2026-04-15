import React, { useEffect, useState, useMemo } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  FlatList, ScrollView, ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { MainStackParamList } from '../navigation/types';
import { supabase } from '../services/supabase';

type Nav = StackNavigationProp<MainStackParamList>;

const GAMES = ['전체', '로블록스', '마인크래프트', '브롤스타즈', '기타'] as const;
type GameTag = typeof GAMES[number];

const GAME_COLORS: Record<string, string> = {
  '로블록스':    '#ff7043',
  '마인크래프트': '#4dd0e1',
  '브롤스타즈':  '#ffd54f',
  '기타':       '#a5d6a7',
};

interface Post {
  id: string;
  title: string;
  game_name: string;
  created_at: string;
  author_id: string | null;
  nickname?: string;
}

function formatDate(iso: string) {
  const d = new Date(iso);
  return `${d.getMonth() + 1}.${d.getDate()}`;
}

function PostItem({ item, onPress }: { item: Post; onPress: () => void }) {
  const tagColor = GAME_COLORS[item.game_name] ?? '#80cbc4';
  return (
    <TouchableOpacity style={styles.item} activeOpacity={0.85} onPress={onPress}>
      <View style={styles.itemTop}>
        <View style={[styles.gameTag, { backgroundColor: tagColor }]}>
          <Text style={styles.gameTagText}>{item.game_name}</Text>
        </View>
      </View>
      <Text style={styles.itemTitle} numberOfLines={2}>{item.title}</Text>
      <View style={styles.itemMeta}>
        <Text style={styles.metaText}>{item.nickname ?? '익명'}</Text>
        <Text style={styles.metaDot}>·</Text>
        <Text style={styles.metaDate}>{formatDate(item.created_at)}</Text>
        <View style={{ flex: 1 }} />
        <Text style={styles.commentIcon}>💬</Text>
      </View>
    </TouchableOpacity>
  );
}

export default function GameFriendsScreen() {
  const navigation = useNavigation<Nav>();
  const [posts, setPosts]     = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState<string | null>(null);
  const [tab, setTab]         = useState<GameTag>('전체');

  useEffect(() => { fetchPosts(); }, []);

  async function fetchPosts() {
    setLoading(true);
    setError(null);

    // 메인 쿼리 — profiles join 없이 단순하게
    const { data, error: dbErr } = await supabase
      .from('game_friends')
      .select('id, title, game_name, created_at, author_id')
      .order('created_at', { ascending: false });

    if (dbErr) {
      setError(dbErr.message);
      setLoading(false);
      return;
    }

    const rows = (data ?? []) as Post[];

    // author_id 목록으로 닉네임 일괄 조회
    const authorIds = [...new Set(rows.map(r => r.author_id).filter(Boolean))] as string[];
    let nicknameMap: Record<string, string> = {};
    if (authorIds.length > 0) {
      const { data: profiles } = await supabase
        .from('profiles')
        .select('id, nickname')
        .in('id', authorIds);
      (profiles ?? []).forEach((p: any) => { nicknameMap[p.id] = p.nickname; });
    }

    setPosts(rows.map(r => ({ ...r, nickname: r.author_id ? nicknameMap[r.author_id] : undefined })));
    setLoading(false);
  }

  const filtered = useMemo(() =>
    tab === '전체' ? posts : posts.filter(p => p.game_name === tab),
    [posts, tab],
  );

  return (
    <View style={styles.root}>
      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>

        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <Text style={styles.backText}>← 뒤로</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>🎯 게임 친구 구하기</Text>
          <View style={styles.headerRight} />
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false}
          style={styles.tabScroll} contentContainerStyle={styles.tabContent}>
          {GAMES.map(g => (
            <TouchableOpacity key={g}
              style={[styles.tab, tab === g && styles.tabActive]}
              activeOpacity={0.8}
              onPress={() => setTab(g)}>
              <Text style={[styles.tabText, tab === g && styles.tabTextActive]}>{g}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {loading && (
          <View style={styles.center}>
            <ActivityIndicator size="large" color="#4a9eff" />
          </View>
        )}
        {!loading && error && (
          <View style={styles.center}>
            <Text style={styles.stateEmoji}>😢</Text>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        )}
        {!loading && !error && filtered.length === 0 && (
          <View style={styles.center}>
            <Text style={styles.stateEmoji}>🎮</Text>
            <Text style={styles.emptyText}>아직 글이 없어요. 첫 글을 남겨봐요!</Text>
          </View>
        )}
        {!loading && !error && filtered.length > 0 && (
          <FlatList
            data={filtered}
            keyExtractor={i => i.id}
            renderItem={({ item }) =>
              <PostItem item={item}
                onPress={() => navigation.navigate('GameFriendDetail', { id: item.id })} />
            }
            contentContainerStyle={styles.list}
            showsVerticalScrollIndicator={false}
            ItemSeparatorComponent={() => <View style={styles.sep} />}
            onRefresh={fetchPosts}
            refreshing={loading}
          />
        )}

        <TouchableOpacity style={styles.fab} activeOpacity={0.85}
          onPress={() => navigation.navigate('GameFriendWrite')}>
          <Text style={styles.fabText}>＋</Text>
        </TouchableOpacity>

      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#1a1a2e' },
  safe: { flex: 1, backgroundColor: 'transparent' },

  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: 'rgba(255,255,255,0.07)',
    borderBottomWidth: 1.5, borderBottomColor: 'rgba(255,255,255,0.1)',
    paddingHorizontal: 14, paddingVertical: 10,
  },
  backBtn: { width: 60 },
  backText: { fontSize: 14, fontWeight: '900', color: '#4a9eff' },
  headerTitle: { fontSize: 17, fontWeight: '900', color: '#fff', letterSpacing: 0.3 },
  headerRight: { width: 60 },

  tabScroll: {
    maxHeight: 48,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.08)',
  },
  tabContent: {
    paddingHorizontal: 12, paddingVertical: 8,
    gap: 8, flexDirection: 'row', alignItems: 'center',
  },
  tab: {
    paddingHorizontal: 14, paddingVertical: 5, borderRadius: 20,
    borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.2)',
    backgroundColor: 'transparent',
  },
  tabActive: { backgroundColor: '#4a9eff', borderColor: '#4a9eff' },
  tabText: { fontSize: 13, fontWeight: '700', color: '#aac4ff' },
  tabTextActive: { color: '#fff' },

  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 },
  stateEmoji: { fontSize: 48 },
  errorText: { fontSize: 13, fontWeight: '700', color: '#ff6b8a', textAlign: 'center', paddingHorizontal: 20 },
  emptyText: { fontSize: 13, fontWeight: '700', color: '#7a8bb0' },

  list: { paddingVertical: 8, paddingBottom: 80 },
  sep: { height: 1, backgroundColor: 'rgba(255,255,255,0.06)', marginHorizontal: 14 },

  item: { backgroundColor: '#ffffff', paddingHorizontal: 14, paddingVertical: 10, gap: 4 },
  itemTop: { flexDirection: 'row' },
  gameTag: { paddingHorizontal: 7, paddingVertical: 2, borderRadius: 5, alignSelf: 'flex-start' },
  gameTagText: { fontSize: 10, fontWeight: '900', color: '#1a1a2e' },
  itemTitle: { fontSize: 14, fontWeight: '800', color: '#1a1a2e', lineHeight: 20 },
  itemMeta: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  metaText: { fontSize: 11, fontWeight: '600', color: '#4a5a7a' },
  metaDot: { fontSize: 11, color: '#b0bcd4' },
  metaDate: { fontSize: 11, fontWeight: '600', color: '#7a8bb0' },
  commentIcon: { fontSize: 12 },

  fab: {
    position: 'absolute', bottom: 28, right: 22,
    width: 52, height: 52, borderRadius: 26,
    backgroundColor: '#4a9eff', borderWidth: 2.5, borderColor: '#fff',
    alignItems: 'center', justifyContent: 'center',
    shadowColor: '#4a9eff', shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.5, shadowRadius: 8, elevation: 6,
  },
  fabText: { fontSize: 26, fontWeight: '900', color: '#fff', lineHeight: 30 },
});
