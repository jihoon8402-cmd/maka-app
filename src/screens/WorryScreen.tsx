import React, { useState, useMemo, useCallback } from 'react';
import { View, Text, TouchableOpacity, FlatList, ScrollView, ActivityIndicator, TextInput } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { MainStackParamList } from '../navigation/types';
import { supabase } from '../services/supabase';
import AnimatedBackground from '../components/AnimatedBackground';
import { listStyles as s, LIST_COLORS, CAT_COLORS, chipInk } from '../styles/listScreen';
import { KeyboardScrollView } from '../components/KeyboardView';

type Nav = StackNavigationProp<MainStackParamList>;
const CC = CAT_COLORS.worry;
const CATEGORIES = ['전체', '아무말', '학교생활', '친구관계', '가족', '공부', '기타'] as const;

interface Worry {
  id: string; title: string; content: string | null; category: string | null;
  is_anonymous: boolean; likes: number; created_at: string;
  author_nickname: string; comment_count: number;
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

export default function WorryScreen() {
  const navigation = useNavigation<Nav>();
  const [worries, setWorries] = useState<Worry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<string>('전체');
  const [search, setSearch] = useState('');

  useFocusEffect(useCallback(() => { fetchWorries(); }, []));

  async function fetchWorries() {
    setLoading(true);
    const { data, error: dbErr } = await supabase
      .from('safe_worries').select('*').order('created_at', { ascending: false });
    if (dbErr) setError(dbErr.message);
    else setWorries((data ?? []) as Worry[]);
    setLoading(false);
  }

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return worries.filter(w =>
      (activeTab === '전체' || w.category === activeTab) &&
      (!q || w.title.toLowerCase().includes(q) || (w.content ?? '').toLowerCase().includes(q)));
  }, [worries, activeTab, search]);

  function renderItem({ item }: { item: Worry }) {
    const c = CC[item.category ?? ''] ?? CC['전체'];
    return (
      <TouchableOpacity style={[s.item, { borderLeftColor: c }]} activeOpacity={0.7}
        onPress={() => navigation.navigate('WorryDetail', { id: item.id })}>
        <View style={s.row1}>
          {item.category && (
            <View style={[s.tagBadge, { backgroundColor: c }]}>
              <Text style={[s.tagText, { color: chipInk(c) }]}>{item.category}</Text>
            </View>
          )}
          <Text style={s.itemTitle} numberOfLines={1}>{item.title}</Text>
        </View>
        {!!item.content && <Text style={s.preview} numberOfLines={2}>{item.content}</Text>}
        <View style={s.row2}>
          <View style={s.metaLeft}>
            <Text style={s.metaText}>{item.author_nickname ?? '익명'}</Text>
            <Text style={s.metaDot}>·</Text>
            <Text style={s.metaText}>{timeAgo(item.created_at)}</Text>
          </View>
          <View style={s.statsRight}>
            <Text style={s.statLabel}>♡ {item.likes}</Text>
            <Text style={[s.statLabel, s.statBold]}>💬 {item.comment_count ?? 0}</Text>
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
          <Text style={s.headerTitle}>자유 이야기</Text>
          <TouchableOpacity onPress={() => navigation.navigate('WorryWrite')} style={s.writeBtn}><Text style={s.writeText}>+ 쓰기</Text></TouchableOpacity>
        </View>
        <View style={s.searchWrap}>
          <TextInput style={s.searchInput} placeholder="제목이나 내용으로 찾기" placeholderTextColor={LIST_COLORS.meta}
            value={search} onChangeText={setSearch} returnKeyType="search" />
        </View>
        <View style={s.tabWrap}>
          <KeyboardScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.tabScroll}>
            {CATEGORIES.map(cat => (
              <TouchableOpacity key={cat}
                style={[s.tab, activeTab === cat && { backgroundColor: CC[cat] ?? CC['전체'], borderColor: CC[cat] ?? CC['전체'] }]}
                onPress={() => setActiveTab(cat)}>
                <Text style={[s.tabText, activeTab === cat && s.tabTextActive]}>{cat}</Text>
              </TouchableOpacity>
            ))}
          </KeyboardScrollView>
        </View>
        {loading && <View style={s.center}><ActivityIndicator size="large" color={LIST_COLORS.ink} /></View>}
        {!loading && error && <View style={s.center}><Text style={s.errorText}>{error}</Text></View>}
        {!loading && !error && filtered.length === 0 && (
          <View style={s.center}><Text style={s.emptyText}>{search ? '찾는 이야기가 없어요' : '아직 이야기가 없어요'}</Text><Text style={s.emptySubText}>첫 번째 이야기를 써 보세요!</Text></View>
        )}
        {!loading && !error && filtered.length > 0 && (
          <FlatList data={filtered} keyExtractor={i => i.id} renderItem={renderItem}
            contentContainerStyle={s.list} showsVerticalScrollIndicator={false}
            onRefresh={fetchWorries} refreshing={loading} />
        )}
      </SafeAreaView>
    </View>
  );
}
