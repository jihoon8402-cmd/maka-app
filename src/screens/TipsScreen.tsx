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
const CC = CAT_COLORS.tip;
const CATS = ['전체', '공부', '생활', '요리', '게임', '기타'] as const;

interface Tip {
  id: string; title: string; content: string | null; category: string;
  likes: number; created_at: string;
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

export default function TipsScreen() {
  const navigation = useNavigation<Nav>();
  const [tips, setTips] = useState<Tip[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [cat, setCat] = useState<string>('전체');
  const [isAdmin, setIsAdmin] = useState(false);

  useFocusEffect(useCallback(() => { fetchTips(); checkAdmin(); }, []));

  async function checkAdmin() {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const { data } = await supabase.from('profiles').select('is_admin').eq('id', user.id).maybeSingle();
    setIsAdmin(data?.is_admin === true);
  }

  async function fetchTips() {
    setLoading(true); setError(null);
    const { data, error: dbErr } = await supabase
      .from('tips')
      .select('id, title, content, category, likes, created_at, profiles!tips_author_id_profiles_fkey(nickname)')
      .order('created_at', { ascending: false });
    if (dbErr) { setError(dbErr.message); setLoading(false); return; }
    setTips((data ?? []) as Tip[]); setLoading(false);
  }

  const [search, setSearch] = useState('');
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tips.filter(t =>
      (cat === '전체' || t.category === cat) &&
      (!q || t.title.toLowerCase().includes(q) || (t.content ?? '').toLowerCase().includes(q)));
  }, [tips, cat, search]);

  function renderItem({ item }: { item: Tip }) {
    const c = CC[item.category] ?? CC['전체'];
    return (
      <TouchableOpacity style={[s.item, { borderLeftColor: c }]} activeOpacity={0.7}
        onPress={() => navigation.navigate('TipDetail', { id: item.id })}>
        <View style={s.row1}>
          <View style={[s.tagBadge, { backgroundColor: c }]}>
            <Text style={[s.tagText, { color: chipInk(c) }]}>{item.category}</Text>
          </View>
          <Text style={s.itemTitle} numberOfLines={1}>{item.title}</Text>
        </View>
        {!!item.content && <Text style={s.preview} numberOfLines={2}>{item.content.replace(/\*\*/g, '')}</Text>}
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
          <Text style={s.headerTitle}>상식 · 꿀팁</Text>
          {isAdmin && <TouchableOpacity onPress={() => navigation.navigate('TipWrite')} style={s.writeBtn}><Text style={s.writeText}>+ 쓰기</Text></TouchableOpacity>}
        </View>
        <View style={s.searchWrap}>
          <TextInput style={s.searchInput} placeholder="궁금한 걸 찾아봐요" placeholderTextColor={LIST_COLORS.meta}
            value={search} onChangeText={setSearch} returnKeyType="search" />
        </View>
        <View style={s.tabWrap}>
          <KeyboardScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.tabScroll}>
            {CATS.map(c => (
              <TouchableOpacity key={c}
                style={[s.tab, cat === c && { backgroundColor: CC[c] ?? CC['전체'], borderColor: CC[c] ?? CC['전체'] }]}
                onPress={() => setCat(c)}>
                <Text style={[s.tabText, cat === c && s.tabTextActive]}>{c}</Text>
              </TouchableOpacity>
            ))}
          </KeyboardScrollView>
        </View>
        {loading && <View style={s.center}><ActivityIndicator size="large" color={LIST_COLORS.ink} /></View>}
        {!loading && error && <View style={s.center}><Text style={s.errorText}>{error}</Text></View>}
        {!loading && !error && filtered.length === 0 && (
          <View style={s.center}><Text style={s.emptyText}>아직 꿀팁이 없어요!</Text></View>
        )}
        {!loading && !error && filtered.length > 0 && (
          <FlatList data={filtered} keyExtractor={i => i.id} renderItem={renderItem}
            contentContainerStyle={s.list} showsVerticalScrollIndicator={false}
            onRefresh={fetchTips} refreshing={loading} />
        )}
      </SafeAreaView>
    </View>
  );
}
