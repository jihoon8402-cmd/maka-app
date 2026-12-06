import React, { useState, useCallback, useMemo } from 'react';
import { View, Text, TouchableOpacity, FlatList, ActivityIndicator, Platform, StyleSheet, TextInput } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { MainStackParamList } from '../navigation/types';
import { supabase } from '../services/supabase';
import AnimatedBackground from '../components/AnimatedBackground';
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
  const shown = useMemo(() => {
    const q = search.trim().toLowerCase();
    return q ? reviews.filter(r => r.book_title.toLowerCase().includes(q) || (r.one_line ?? '').toLowerCase().includes(q)) : reviews;
  }, [reviews, search]);

  useFocusEffect(useCallback(() => { fetchReviews(); }, []));

  async function fetchReviews() {
    setLoading(true); setError(null);
    const { data, error: dbErr } = await supabase
      .from('book_reviews')
      .select('id, book_title, rating, one_line, likes, created_at, profiles!book_reviews_author_id_profiles_fkey(nickname)')
      .order('created_at', { ascending: false });
    if (dbErr) { setError(dbErr.message); setLoading(false); return; }
    setReviews((data ?? []) as Review[]); setLoading(false);
  }

  function renderItem({ item }: { item: Review }) {
    const safeRating = Number.isFinite(item.rating) ? Math.min(5, Math.max(1, item.rating)) : 1;
    return (
      <TouchableOpacity style={[s.item, { borderLeftColor: SIG }]} activeOpacity={0.7}
        onPress={() => navigation.navigate('BookReviewDetail', { id: item.id })}>
        <View style={s.row1}>
          <Text style={local.stars}>
            {'★'.repeat(safeRating)}
            <Text style={local.starsEmpty}>{'★'.repeat(5 - safeRating)}</Text>
          </Text>
          <Text style={s.itemTitle} numberOfLines={1}>{item.book_title}</Text>
        </View>
        {!!item.one_line && <Text style={s.preview} numberOfLines={2}>“{item.one_line}”</Text>}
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
        </View>
        <View style={[s.searchWrap, { paddingBottom: 8 }]}>
          <TextInput style={s.searchInput} placeholder="책 제목으로 찾기" placeholderTextColor={LIST_COLORS.meta}
            value={search} onChangeText={setSearch} returnKeyType="search" />
        </View>
        {loading && <View style={s.center}><ActivityIndicator size="large" color={LIST_COLORS.ink} /></View>}
        {!loading && error && <View style={s.center}><Text style={s.errorText}>{error}</Text></View>}
        {!loading && !error && shown.length === 0 && (
          <View style={s.center}><Text style={s.emptyText}>{search ? '찾는 책이 없어요' : '첫 독후감을 남겨봐요!'}</Text></View>
        )}
        {!loading && !error && shown.length > 0 && (
          <FlatList data={shown} keyExtractor={i => i.id} renderItem={renderItem}
            contentContainerStyle={s.list} showsVerticalScrollIndicator={false}
            onRefresh={fetchReviews} refreshing={loading} />
        )}
        <TouchableOpacity style={s.fab} activeOpacity={0.85}
          onPress={() => navigation.navigate('BookReviewWrite')}>
          <Text style={s.fabText}>+</Text>
        </TouchableOpacity>
      </SafeAreaView>
    </View>
  );
}

const local = StyleSheet.create({
  stars: { fontSize: 11, color: '#D8A400', flexShrink: 0 },
  starsEmpty: { color: '#E0E0E0' },
});
