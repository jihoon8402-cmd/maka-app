import React, { useState, useMemo, useCallback } from 'react';
import { View, Text, TouchableOpacity, FlatList, ScrollView, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { MainStackParamList } from '../navigation/types';
import { supabase } from '../services/supabase';
import { listStyles as s, LIST_COLORS, CAT_COLORS, chipInk } from '../styles/listScreen';

type Nav = StackNavigationProp<MainStackParamList>;
const CC = CAT_COLORS.gameFriend;
const GAMES = ['전체', '로블록스', '마인크래프트', '브롤스타즈', '기타'] as const;

interface Post {
  id: string; title: string; game_name: string;
  created_at: string; profiles: { nickname: string }[];
}

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return '방금 전';
  if (mins < 60) return `${mins}분 전`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}시간 전`;
  return `${Math.floor(hours / 24)}일 전`;
}

export default function GameFriendsScreen() {
  const navigation = useNavigation<Nav>();
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<string>('전체');

  useFocusEffect(useCallback(() => { fetchPosts(); }, []));

  async function fetchPosts() {
    setLoading(true); setError(null);
    const { data, error: dbErr } = await supabase
      .from('game_friends')
      .select('id, title, game_name, created_at, profiles!game_friends_author_id_profiles_fkey(nickname)')
      .order('created_at', { ascending: false });
    if (dbErr) { setError(dbErr.message); setLoading(false); return; }
    setPosts((data ?? []) as Post[]); setLoading(false);
  }

  const filtered = useMemo(() =>
    tab === '전체' ? posts : posts.filter(p => p.game_name === tab), [posts, tab]);

  function renderItem({ item }: { item: Post }) {
    const c = CC[item.game_name] ?? CC['전체'];
    return (
      <TouchableOpacity style={[s.item, { borderLeftColor: c }]} activeOpacity={0.7}
        onPress={() => navigation.navigate('GameFriendDetail', { id: item.id })}>
        <View style={s.row1}>
          <View style={[s.tagBadge, { backgroundColor: c }]}>
            <Text style={[s.tagText, { color: chipInk(c) }]}>{item.game_name}</Text>
          </View>
          <Text style={s.itemTitle} numberOfLines={1}>{item.title}</Text>
        </View>
        <View style={s.row2}>
          <View style={s.metaLeft}>
            <Text style={s.metaText}>{item.profiles[0]?.nickname ?? '익명'}</Text>
            <Text style={s.metaDot}>·</Text>
            <Text style={s.metaText}>{timeAgo(item.created_at)}</Text>
          </View>
          <View style={s.statsRight}>
            <Text style={s.statLabel}>💬 0</Text>
          </View>
        </View>
      </TouchableOpacity>
    );
  }

  return (
    <View style={s.root}>
      <SafeAreaView style={s.safe} edges={['top', 'bottom']}>
        <View style={s.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={s.backBox}>
            <Text style={s.backIcon}>◀</Text>
          </TouchableOpacity>
          <Text style={s.headerTitle}>게임 친구 구하기</Text>
        </View>
        <View style={s.tabWrap}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.tabScroll}>
            {GAMES.map(g => (
              <TouchableOpacity key={g}
                style={[s.tab, tab === g && { borderBottomColor: CC[g] ?? CC['전체'] }]}
                onPress={() => setTab(g)}>
                <Text style={[s.tabText, tab === g && s.tabTextActive]}>{g}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
        {loading && <View style={s.center}><ActivityIndicator size="large" color={LIST_COLORS.ink} /></View>}
        {!loading && error && <View style={s.center}><Text style={s.errorText}>{error}</Text></View>}
        {!loading && !error && filtered.length === 0 && (
          <View style={s.center}><Text style={s.emptyText}>아직 글이 없어요</Text><Text style={s.emptySubText}>첫 글을 남겨봐요!</Text></View>
        )}
        {!loading && !error && filtered.length > 0 && (
          <FlatList data={filtered} keyExtractor={i => i.id} renderItem={renderItem}
            contentContainerStyle={s.list} showsVerticalScrollIndicator={false}
            onRefresh={fetchPosts} refreshing={loading} />
        )}
        <TouchableOpacity style={s.fab} activeOpacity={0.85}
          onPress={() => navigation.navigate('GameFriendWrite')}>
          <Text style={s.fabText}>+</Text>
        </TouchableOpacity>
      </SafeAreaView>
    </View>
  );
}
