import React, { useState, useMemo, useCallback } from 'react';
import { View, Text, TouchableOpacity, FlatList, ScrollView, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { MainStackParamList } from '../navigation/types';
import { supabase } from '../services/supabase';
import { listStyles as s, LIST_COLORS, CAT_COLORS, chipInk } from '../styles/listScreen';

type Nav = StackNavigationProp<MainStackParamList>;
const CC = CAT_COLORS.worry;
const CATEGORIES = ['전체', '학교생활', '친구관계', '가족', '공부', '기타'] as const;

interface Worry {
  id: string; title: string; category: string | null;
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
  return `${Math.floor(hours / 24)}일 전`;
}

export default function WorryScreen() {
  const navigation = useNavigation<Nav>();
  const [worries, setWorries] = useState<Worry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<string>('전체');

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
    if (activeTab === '전체') return worries;
    return worries.filter(w => w.category === activeTab);
  }, [worries, activeTab]);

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
      <SafeAreaView style={s.safe} edges={['top', 'bottom']}>
        <View style={s.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={s.backBox}>
            <Text style={s.backIcon}>◀</Text>
          </TouchableOpacity>
          <Text style={s.headerTitle}>고민 털어놓기</Text>
        </View>
        <View style={s.tabWrap}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.tabScroll}>
            {CATEGORIES.map(cat => (
              <TouchableOpacity key={cat}
                style={[s.tab, activeTab === cat && { borderBottomColor: CC[cat] ?? CC['전체'] }]}
                onPress={() => setActiveTab(cat)}>
                <Text style={[s.tabText, activeTab === cat && s.tabTextActive]}>{cat}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
        {loading && <View style={s.center}><ActivityIndicator size="large" color={LIST_COLORS.ink} /></View>}
        {!loading && error && <View style={s.center}><Text style={s.errorText}>{error}</Text></View>}
        {!loading && !error && filtered.length === 0 && (
          <View style={s.center}><Text style={s.emptyText}>아직 고민이 없어요</Text><Text style={s.emptySubText}>첫 번째 고민을 올려보세요!</Text></View>
        )}
        {!loading && !error && filtered.length > 0 && (
          <FlatList data={filtered} keyExtractor={i => i.id} renderItem={renderItem}
            contentContainerStyle={s.list} showsVerticalScrollIndicator={false}
            onRefresh={fetchWorries} refreshing={loading} />
        )}
        <TouchableOpacity style={s.fab} activeOpacity={0.85}
          onPress={() => navigation.navigate('WorryWrite')}>
          <Text style={s.fabText}>+</Text>
        </TouchableOpacity>
      </SafeAreaView>
    </View>
  );
}
