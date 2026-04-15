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

const CATS = ['전체', '공부', '생활', '요리', '게임', '기타'] as const;
type Cat = typeof CATS[number];

const CAT_COLORS: Record<string, string> = {
  '공부': '#4dd0e1', '생활': '#aed581', '요리': '#ffcc80',
  '게임': '#80cbc4', '기타': '#ce93d8',
};

interface Tip {
  id: string;
  title: string;
  category: string;
  likes: number;
  created_at: string;
  author_id: string | null;
  nickname?: string;
}

function formatDate(iso: string) {
  const d = new Date(iso);
  return `${d.getMonth() + 1}.${d.getDate()}`;
}

function TipItem({ item, onPress }: { item: Tip; onPress: () => void }) {
  const color = CAT_COLORS[item.category] ?? '#80deea';
  return (
    <TouchableOpacity style={styles.item} activeOpacity={0.85} onPress={onPress}>
      <View style={styles.itemTop}>
        <View style={[styles.catTag, { backgroundColor: color }]}>
          <Text style={styles.catTagText}>{item.category}</Text>
        </View>
        <Text style={styles.likes}>👍 {item.likes ?? 0}</Text>
      </View>
      <Text style={styles.itemTitle} numberOfLines={2}>{item.title}</Text>
      <View style={styles.itemMeta}>
        <Text style={styles.metaText}>{item.nickname ?? '익명'}</Text>
        <Text style={styles.metaDot}>·</Text>
        <Text style={styles.metaDate}>{formatDate(item.created_at)}</Text>
      </View>
    </TouchableOpacity>
  );
}

export default function TipsScreen() {
  const navigation = useNavigation<Nav>();
  const [tips, setTips]       = useState<Tip[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState<string | null>(null);
  const [cat, setCat]         = useState<Cat>('전체');
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => { fetchTips(); checkAdmin(); }, []);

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
    setError(null);

    // 메인 쿼리 — profiles join 없이 단순하게
    const { data, error: dbErr } = await supabase
      .from('tips')
      .select('id, title, category, likes, created_at, author_id')
      .order('created_at', { ascending: false });

    if (dbErr) {
      setError(dbErr.message);
      setLoading(false);
      return;
    }

    const rows = (data ?? []) as Tip[];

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

    setTips(rows.map(r => ({ ...r, nickname: r.author_id ? nicknameMap[r.author_id] : undefined })));
    setLoading(false);
  }

  const filtered = useMemo(() =>
    cat === '전체' ? tips : tips.filter(t => t.category === cat),
    [tips, cat],
  );

  return (
    <View style={styles.root}>
      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>

        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <Text style={styles.backText}>← 뒤로</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>🍯 흔한 꿀팁</Text>
          <View style={styles.headerRight} />
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false}
          style={styles.tabScroll} contentContainerStyle={styles.tabContent}>
          {CATS.map(c => (
            <TouchableOpacity key={c}
              style={[styles.tab, cat === c && styles.tabActive]}
              activeOpacity={0.8}
              onPress={() => setCat(c)}>
              <Text style={[styles.tabText, cat === c && styles.tabTextActive]}>{c}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {loading && (
          <View style={styles.center}>
            <ActivityIndicator size="large" color="#4dd0e1" />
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
            <Text style={styles.stateEmoji}>🍯</Text>
            <Text style={styles.emptyText}>아직 꿀팁이 없어요!</Text>
          </View>
        )}
        {!loading && !error && filtered.length > 0 && (
          <FlatList
            data={filtered}
            keyExtractor={i => i.id}
            renderItem={({ item }) =>
              <TipItem item={item}
                onPress={() => navigation.navigate('TipDetail', { id: item.id })} />
            }
            contentContainerStyle={styles.list}
            showsVerticalScrollIndicator={false}
            ItemSeparatorComponent={() => <View style={styles.sep} />}
            onRefresh={fetchTips}
            refreshing={loading}
          />
        )}

        {isAdmin && (
          <TouchableOpacity style={styles.fab} activeOpacity={0.85}
            onPress={() => navigation.navigate('TipWrite')}>
            <Text style={styles.fabText}>＋</Text>
          </TouchableOpacity>
        )}

      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#1a3a4a' },
  safe: { flex: 1, backgroundColor: 'transparent' },

  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: 'rgba(255,255,255,0.07)',
    borderBottomWidth: 1.5, borderBottomColor: 'rgba(255,255,255,0.1)',
    paddingHorizontal: 14, paddingVertical: 10,
  },
  backBtn: { width: 60 },
  backText: { fontSize: 14, fontWeight: '900', color: '#4dd0e1' },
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
  },
  tabActive: { backgroundColor: '#4dd0e1', borderColor: '#4dd0e1' },
  tabText: { fontSize: 13, fontWeight: '700', color: '#80deea' },
  tabTextActive: { color: '#1a3a4a' },

  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 },
  stateEmoji: { fontSize: 48 },
  errorText: { fontSize: 13, fontWeight: '700', color: '#ff8a65', textAlign: 'center', paddingHorizontal: 20 },
  emptyText: { fontSize: 13, fontWeight: '700', color: '#4a8a9a' },

  list: { paddingVertical: 8, paddingBottom: 80 },
  sep: { height: 1, backgroundColor: 'rgba(255,255,255,0.06)', marginHorizontal: 14 },

  item: { backgroundColor: '#fff', paddingHorizontal: 14, paddingVertical: 10, gap: 4 },
  itemTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  catTag: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 5 },
  catTagText: { fontSize: 10, fontWeight: '900', color: '#1a3a4a' },
  likes: { fontSize: 11, fontWeight: '700', color: '#1a3a4a' },
  itemTitle: { fontSize: 14, fontWeight: '800', color: '#1a3a4a', lineHeight: 20 },
  itemMeta: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  metaText: { fontSize: 11, fontWeight: '600', color: '#4a6a7a' },
  metaDot: { fontSize: 11, color: '#aabbc4' },
  metaDate: { fontSize: 11, fontWeight: '600', color: '#6a8a9a' },

  fab: {
    position: 'absolute', bottom: 28, right: 22,
    width: 52, height: 52, borderRadius: 26,
    backgroundColor: '#00acc1', borderWidth: 2.5, borderColor: '#fff',
    alignItems: 'center', justifyContent: 'center',
    shadowColor: '#00acc1', shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.5, shadowRadius: 8, elevation: 6,
  },
  fabText: { fontSize: 26, fontWeight: '900', color: '#fff', lineHeight: 30 },
});
