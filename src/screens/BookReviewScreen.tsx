import React, { useState, useCallback, useMemo } from 'react';
import { View, Text, TouchableOpacity, FlatList, ActivityIndicator, Platform, StyleSheet, TextInput } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { MainStackParamList } from '../navigation/types';
import { supabase } from '../services/supabase';
import AnimatedBackground from '../components/AnimatedBackground';
import { BookMonth, bookKey, fetchBookMonth } from '../services/bookMonth';
import { fetchMyProfile } from '../services/profile';
import { listStyles as s, LIST_COLORS, BOARD_SIG } from '../styles/listScreen';

type Nav = StackNavigationProp<MainStackParamList>;
const SIG = BOARD_SIG.book;
const SERIF = Platform.OS === 'ios' ? 'Georgia' : 'serif';

interface Review {
  id: string; book_title: string; rating: number;
  one_line: string | null; likes: number; created_at: string;
  profiles: { nickname: string }[];
}

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return '방금 전';
  if (mins < 60) return `${mins}분 전`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}시간 전`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}일 전`;
  const d = new Date(iso);
  return `${d.getFullYear()}.${d.getMonth() + 1}.${d.getDate()}`;
}

export default function BookReviewScreen() {
  const navigation = useNavigation<Nav>();
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState<'new' | 'likes' | 'month'>('new');
  const [month, setMonth] = useState<BookMonth | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const shown = useMemo(() => {
    const q = search.trim().toLowerCase();
    let list = q ? reviews.filter(r => r.book_title.toLowerCase().includes(q) || (r.one_line ?? '').toLowerCase().includes(q)) : reviews;
    if (sort === 'month') list = month ? list.filter(r => bookKey(r.book_title) === bookKey(month.title)) : [];
    if (sort === 'likes') list = [...list].sort((a, b) => (b.likes ?? 0) - (a.likes ?? 0));
    return list;
  }, [reviews, search, sort, month]);
  const isMonthBook = (t: string) => !!month && bookKey(t) === bookKey(month.title);

  useFocusEffect(useCallback(() => {
    fetchReviews();
    fetchBookMonth().then(setMonth);
    fetchMyProfile().then(p => setIsAdmin(!!p?.is_admin));
  }, []));

  async function fetchReviews() {
    setLoading(true); setError(null);
    const { data, error: dbErr } = await supabase
      .from('book_reviews')
      .select('id, book_title, rating, one_line, likes, created_at, profiles!book_reviews_author_id_profiles_fkey(nickname)')
      .order('created_at', { ascending: false });
    if (dbErr) { setError(dbErr.message); setLoading(false); return; }
    setReviews((data ?? []) as Review[]); setLoading(false);
  }

  const listHeader = (
    <View style={{ gap: 14, paddingBottom: 6 }}>
      {(month || isAdmin) && (
        <TouchableOpacity activeOpacity={0.9} disabled={!isAdmin && !month} style={local.month}
          onPress={() => isAdmin ? navigation.navigate('BookMonthAdmin') : setSort('month')}>
          <Text style={local.monthTag}>{Number(month?.month.slice(5) ?? new Date().getMonth() + 1)}월 이달의 책{isAdmin ? ' · 눌러서 정하기' : ''}</Text>
          <Text style={local.monthTitle}>{month ? month.title : '아직 안 정했어요'}</Text>
          {!!month && <Text style={local.monthSub}>{month.author ? `${month.author} · ` : ''}{month.intro ?? ''}</Text>}
          {!!month && <Text style={local.monthPoint}>이 책으로 독후감 쓰면 +5P 더</Text>}
        </TouchableOpacity>
      )}
      <View style={{ flexDirection: 'row', gap: 16 }}>
        {([['new', '최신'], ['likes', '공감 많은'], ['month', '이달의 책']] as const).map(([k, l]) => (
          <TouchableOpacity key={k} onPress={() => setSort(k)}>
            <Text style={[local.sort, sort === k && local.sortOn]}>{l}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );

  function renderItem({ item }: { item: Review }) {
    const safeRating = Number.isFinite(item.rating) ? Math.min(5, Math.max(1, item.rating)) : 1;
    return (
      <TouchableOpacity style={[s.item, { borderLeftColor: SIG }]} activeOpacity={0.7}
        onPress={() => navigation.navigate('BookReviewDetail', { id: item.id })}>
        <View style={s.row1}>
          <Text style={local.bookChip} numberOfLines={1}>{item.book_title}</Text>
          <Text style={local.stars}>
            {'★'.repeat(safeRating)}
            <Text style={local.starsEmpty}>{'★'.repeat(5 - safeRating)}</Text>
          </Text>
          {isMonthBook(item.book_title) && <Text style={local.monthChip}>이달의 책</Text>}
        </View>
        <Text style={s.itemTitle} numberOfLines={2}>{item.one_line ? `“${item.one_line}”` : item.book_title}</Text>
        <View style={s.row2}>
          <View style={s.metaLeft}>
            <Text style={s.metaText}>{item.profiles[0]?.nickname ?? '익명'}</Text>
            <Text style={s.metaDot}>·</Text>
            <Text style={s.metaText}>{timeAgo(item.created_at)}</Text>
          </View>
          <View style={s.statsRight}>
            <Text style={s.statLabel}>♡ {item.likes ?? 0}</Text>
          </View>
        </View>
      </TouchableOpacity>
    );
  }

  return (
    <View style={s.root}>
      <AnimatedBackground soft />
      <SafeAreaView style={s.safe} edges={['top', 'bottom']}>
        <View style={s.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={s.backBox}>
            <Text style={s.backIcon}>‹</Text>
          </TouchableOpacity>
          <Text style={s.headerTitle}>독후감</Text>
          <TouchableOpacity onPress={() => navigation.navigate('BookReviewWrite')} style={s.writeBtn}><Text style={s.writeText}>+ 쓰기</Text></TouchableOpacity>
        </View>
        <View style={[s.searchWrap, { paddingBottom: 8 }]}>
          <TextInput style={s.searchInput} placeholder="책 제목으로 찾기" placeholderTextColor={LIST_COLORS.meta}
            value={search} onChangeText={setSearch} returnKeyType="search" />
        </View>
        {loading && <View style={s.center}><ActivityIndicator size="large" color={LIST_COLORS.ink} /></View>}
        {!loading && error && <View style={s.center}><Text style={s.errorText}>{error}</Text></View>}
        {!loading && !error && (
          <FlatList data={shown} keyExtractor={i => i.id} renderItem={renderItem} ListHeaderComponent={listHeader}
            contentContainerStyle={s.list} showsVerticalScrollIndicator={false}
            onRefresh={fetchReviews} refreshing={loading}
            ListEmptyComponent={<Text style={[s.emptyText, { textAlign: 'center', marginTop: 40 }]}>{search ? '찾는 책이 없어요' : sort === 'month' ? '이달의 책 독후감을 처음으로 써 봐!' : '첫 독후감을 남겨봐요!'}</Text>} />
        )}
      </SafeAreaView>
    </View>
  );
}

const local = StyleSheet.create({
  stars: { fontSize: 11, color: '#D8A400', flexShrink: 0 },
  starsEmpty: { color: '#E0E0E0' },
  bookChip: { maxWidth: '55%', fontSize: 11, fontWeight: '800', color: '#1E6B45', backgroundColor: '#DDF3E6', paddingHorizontal: 7, paddingVertical: 2, borderRadius: 5, overflow: 'hidden' },
  monthChip: { fontSize: 11, fontWeight: '800', color: '#fff', backgroundColor: '#1E6B45', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 5, overflow: 'hidden' },
  month: { backgroundColor: '#1E6B45', borderRadius: 20, padding: 18, gap: 6 },
  monthTag: { alignSelf: 'flex-start', fontSize: 11.5, fontWeight: '800', color: '#1E6B45', backgroundColor: '#BFEBD3', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6, overflow: 'hidden' },
  monthTitle: { fontSize: 19, fontWeight: '800', color: '#fff' },
  monthSub: { fontSize: 13, lineHeight: 19, color: '#CFEFDD' },
  monthPoint: { fontSize: 12.5, fontWeight: '800', color: '#FFE08A' },
  sort: { fontSize: 13.5, fontWeight: '700', color: '#8A84A8', paddingBottom: 4 },
  sortOn: { color: '#1F1B33', fontWeight: '800', borderBottomWidth: 2, borderBottomColor: '#1F1B33' },
});
