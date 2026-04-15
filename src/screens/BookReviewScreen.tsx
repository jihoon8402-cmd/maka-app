import React, { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  FlatList, ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { MainStackParamList } from '../navigation/types';
import { supabase } from '../services/supabase';

type Nav = StackNavigationProp<MainStackParamList>;

interface Review {
  id: string;
  book_title: string;
  rating: number;
  one_line: string | null;
  likes: number;
  created_at: string;
  author_id: string | null;
  nickname?: string;
}

function Stars({ n }: { n: number }) {
  const safeN = Number.isFinite(n) ? Math.min(5, Math.max(1, n)) : 1;
  return (
    <Text style={styles.stars}>
      {'⭐'.repeat(safeN)}{'☆'.repeat(5 - safeN)}
    </Text>
  );
}

function ReviewItem({ item, onPress }: { item: Review; onPress: () => void }) {
  return (
    <TouchableOpacity style={styles.item} activeOpacity={0.85} onPress={onPress}>
      <View style={styles.itemTop}>
        <Stars n={item.rating} />
        <Text style={styles.likes}>❤️ {item.likes ?? 0}</Text>
      </View>
      <Text style={styles.bookTitle} numberOfLines={1}>📚 {item.book_title}</Text>
      {item.one_line ? (
        <Text style={styles.oneLine} numberOfLines={2}>"{item.one_line}"</Text>
      ) : null}
      <Text style={styles.meta}>{item.nickname ?? '익명'}</Text>
    </TouchableOpacity>
  );
}

export default function BookReviewScreen() {
  const navigation = useNavigation<Nav>();
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState<string | null>(null);

  useEffect(() => { fetchReviews(); }, []);

  async function fetchReviews() {
    setLoading(true);
    setError(null);

    // 메인 쿼리 — profiles join 없이 단순하게
    const { data, error: dbErr } = await supabase
      .from('book_reviews')
      .select('id, book_title, rating, one_line, likes, created_at, author_id')
      .order('created_at', { ascending: false });

    if (dbErr) {
      setError(dbErr.message);
      setLoading(false);
      return;
    }

    const rows = (data ?? []) as Review[];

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

    setReviews(rows.map(r => ({ ...r, nickname: r.author_id ? nicknameMap[r.author_id] : undefined })));
    setLoading(false);
  }

  return (
    <View style={styles.root}>
      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>

        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <Text style={styles.backText}>← 뒤로</Text>
          </TouchableOpacity>
          {/* &amp; → & 수정 (React Native는 HTML 엔티티 미지원) */}
          <Text style={styles.headerTitle}>📚 독후감 & 책</Text>
          <View style={styles.headerRight} />
        </View>

        {loading && (
          <View style={styles.center}>
            <ActivityIndicator size="large" color="#66bb6a" />
          </View>
        )}
        {!loading && error && (
          <View style={styles.center}>
            <Text style={styles.stateEmoji}>😢</Text>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        )}
        {!loading && !error && reviews.length === 0 && (
          <View style={styles.center}>
            <Text style={styles.stateEmoji}>📖</Text>
            <Text style={styles.emptyText}>첫 독후감을 남겨봐요!</Text>
          </View>
        )}
        {!loading && !error && reviews.length > 0 && (
          <FlatList
            data={reviews}
            keyExtractor={i => i.id}
            renderItem={({ item }) =>
              <ReviewItem item={item}
                onPress={() => navigation.navigate('BookReviewDetail', { id: item.id })} />
            }
            contentContainerStyle={styles.list}
            showsVerticalScrollIndicator={false}
            ItemSeparatorComponent={() => <View style={styles.sep} />}
            onRefresh={fetchReviews}
            refreshing={loading}
          />
        )}

        <TouchableOpacity style={styles.fab} activeOpacity={0.85}
          onPress={() => navigation.navigate('BookReviewWrite')}>
          <Text style={styles.fabText}>＋</Text>
        </TouchableOpacity>

      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#2d4a1e' },
  safe: { flex: 1, backgroundColor: 'transparent' },

  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: 'rgba(255,255,255,0.07)',
    borderBottomWidth: 1.5, borderBottomColor: 'rgba(255,255,255,0.1)',
    paddingHorizontal: 14, paddingVertical: 10,
  },
  backBtn: { width: 60 },
  backText: { fontSize: 14, fontWeight: '900', color: '#a5d6a7' },
  headerTitle: { fontSize: 17, fontWeight: '900', color: '#fff', letterSpacing: 0.3 },
  headerRight: { width: 60 },

  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 },
  stateEmoji: { fontSize: 48 },
  errorText: { fontSize: 13, fontWeight: '700', color: '#ef9a9a', textAlign: 'center', paddingHorizontal: 20 },
  emptyText: { fontSize: 13, fontWeight: '700', color: '#81c784' },

  list: { paddingVertical: 8, paddingBottom: 80 },
  sep: { height: 1, backgroundColor: 'rgba(255,255,255,0.06)', marginHorizontal: 14 },

  item: { backgroundColor: '#fff', paddingHorizontal: 16, paddingVertical: 12, gap: 5 },
  itemTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  stars: { fontSize: 14 },
  likes: { fontSize: 12, fontWeight: '700', color: '#c62828' },
  bookTitle: { fontSize: 15, fontWeight: '900', color: '#1b2e15' },
  oneLine: { fontSize: 13, fontWeight: '500', color: '#3e5c38', lineHeight: 19, fontStyle: 'italic' },
  meta: { fontSize: 11, fontWeight: '600', color: '#6a9966' },

  fab: {
    position: 'absolute', bottom: 28, right: 22,
    width: 52, height: 52, borderRadius: 26,
    backgroundColor: '#388e3c', borderWidth: 2.5, borderColor: '#fff',
    alignItems: 'center', justifyContent: 'center',
    shadowColor: '#388e3c', shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.5, shadowRadius: 8, elevation: 6,
  },
  fabText: { fontSize: 26, fontWeight: '900', color: '#fff', lineHeight: 30 },
});
