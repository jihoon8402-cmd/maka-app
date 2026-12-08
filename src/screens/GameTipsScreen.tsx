import React, { useState, useMemo, useCallback } from 'react';
import { View, Text, TouchableOpacity, FlatList, ScrollView, ActivityIndicator, TextInput, StyleSheet, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { MainStackParamList } from '../navigation/types';
import { supabase } from '../services/supabase';
import AnimatedBackground from '../components/AnimatedBackground';
import { listStyles as s, LIST_COLORS, CAT_COLORS, chipInk } from '../styles/listScreen';
import { FONT } from '../theme/arcade';
import { toast } from '../components/Toast';
import { appAlert } from '../components/Dialog';

type Nav = StackNavigationProp<MainStackParamList>;
const CC = CAT_COLORS.game;
const TABS = ['전체', '마인크래프트', '브롤스타즈', '로블록스', '포트나이트', '기타'] as const;

const OFFICIAL_BG = '#FFF8E1';
const OFFICIAL_BORDER = '#FFD54F';
const OFFICIAL_BADGE_BG = '#FFD54F';
const OFFICIAL_BADGE_TEXT = '#5C4A00';
const PIN_COLOR = '#FF6F91';

interface GameTip {
  id: string; title: string; game_name: string;
  views: number; likes: number; created_at: string;
  is_pinned: boolean; is_official: boolean;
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

export default function GameTipsScreen() {
  const navigation = useNavigation<Nav>();
  const [tips, setTips] = useState<GameTip[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [isAdmin, setIsAdmin] = useState(false);
  const [activeTab, setActiveTab] = useState<string>('전체');

  useFocusEffect(useCallback(() => { fetchTips(); checkAdmin(); }, []));

  async function checkAdmin() {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const { data } = await supabase.from('profiles').select('is_admin').eq('id', user.id).maybeSingle();
    setIsAdmin(data?.is_admin === true);
  }

  async function fetchTips() {
    setLoading(true);
    const { data, error: dbErr } = await supabase
      .from('game_tips')
      .select('id, title, game_name, views, likes, created_at, is_pinned, is_official, profiles!game_tips_author_id_profiles_fkey(nickname)')
      .order('is_pinned', { ascending: false })
      .order('created_at', { ascending: false });
    if (dbErr) setError(dbErr.message);
    else setTips((data ?? []) as GameTip[]);
    setLoading(false);
  }

  async function handleTogglePin(item: GameTip) {
    const next = !item.is_pinned;
    const label = next ? '상단 고정' : '고정 해제';
    appAlert(label, `"${item.title}"을(를) ${label}하시겠습니까?`, [
      { text: '취소', style: 'cancel' },
      { text: label, onPress: async () => {
        const { error } = await supabase
          .from('game_tips').update({ is_pinned: next }).eq('id', item.id);
        if (error) toast('처리하지 못했어요. 잠시 후 다시 해 주세요', 'error');
        else fetchTips();
      }},
    ]);
  }

  const filtered = useMemo(() => {
    let result = tips;
    if (activeTab !== '전체') result = result.filter(t => t.game_name === activeTab);
    const q = search.trim().toLowerCase();
    if (q) result = result.filter(t => t.title.toLowerCase().includes(q) || t.game_name.toLowerCase().includes(q));
    return result;
  }, [tips, search, activeTab]);

  function renderItem({ item }: { item: GameTip }) {
    const c = CC[item.game_name] ?? CC['전체'];
    const official = item.is_official;
    const pinned = item.is_pinned;

    return (
      <TouchableOpacity
        style={[
          s.item,
          { borderLeftColor: official ? OFFICIAL_BORDER : c },
          official && local.officialItem,
          pinned && local.pinnedItem,
        ]}
        activeOpacity={0.7}
        onPress={() => navigation.navigate('GameTipDetail', { id: item.id })}
        onLongPress={isAdmin ? () => handleTogglePin(item) : undefined}
      >
        {/* Row 1: 배지들 + 제목 */}
        <View style={s.row1}>
          {pinned && (
            <View style={local.pinBadge}>
              <Text style={local.pinBadgeText}>PIN</Text>
            </View>
          )}
          {official && (
            <View style={local.officialBadge}>
              <Text style={local.officialBadgeText}>공식</Text>
            </View>
          )}
          <View style={[s.tagBadge, { backgroundColor: c }]}>
            <Text style={[s.tagText, { color: chipInk(c) }]}>{item.game_name}</Text>
          </View>
          <Text style={[s.itemTitle, official && local.officialTitle]} numberOfLines={1}>
            {item.title}
          </Text>
        </View>

        {/* Row 2: 메타 */}
        <View style={s.row2}>
          <View style={s.metaLeft}>
            <Text style={[s.metaText, official && local.officialMeta]}>
              {official ? '마카 운영팀' : (item.profiles[0]?.nickname ?? '익명')}
            </Text>
            <Text style={s.metaDot}>·</Text>
            <Text style={s.metaText}>{timeAgo(item.created_at)}</Text>
          </View>
          <View style={s.statsRight}>
            <Text style={s.statLabel}>♡ {item.likes}</Text>
            <Text style={s.statLabel}>👁 {item.views}</Text>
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
          <Text style={s.headerTitle}>게임 소식 · 팁</Text>
        </View>
        <View style={s.searchWrap}>
          <TextInput style={s.searchInput} placeholder="게임명 또는 제목 검색"
            placeholderTextColor={LIST_COLORS.meta} value={search} onChangeText={setSearch} returnKeyType="search" />
        </View>
        <View style={s.tabWrap}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.tabScroll}>
            {TABS.map(tab => (
              <TouchableOpacity key={tab}
                style={[s.tab, activeTab === tab && { backgroundColor: CC[tab] ?? CC['전체'], borderColor: CC[tab] ?? CC['전체'] }]}
                onPress={() => setActiveTab(tab)}>
                <Text style={[s.tabText, activeTab === tab && s.tabTextActive]}>{tab}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
        {loading && <View style={s.center}><ActivityIndicator size="large" color={LIST_COLORS.ink} /></View>}
        {!loading && error && <View style={s.center}><Text style={s.errorText}>{error}</Text></View>}
        {!loading && !error && filtered.length === 0 && (
          <View style={s.center}><Text style={s.emptyText}>{search ? '검색 결과가 없어요' : '아직 등록된 팁이 없어요'}</Text></View>
        )}
        {!loading && !error && filtered.length > 0 && (
          <FlatList data={filtered} keyExtractor={i => i.id} renderItem={renderItem}
            contentContainerStyle={s.list} showsVerticalScrollIndicator={false}
            onRefresh={fetchTips} refreshing={loading} />
        )}
        {/* 모든 유저에게 FAB 표시 */}
        <TouchableOpacity style={s.fab} activeOpacity={0.85} onPress={() => navigation.navigate('GameTipWrite')}>
          <Text style={s.fabText}>+</Text>
        </TouchableOpacity>
      </SafeAreaView>
    </View>
  );
}

const local = StyleSheet.create({
  searchWrap: { backgroundColor: '#FFFFFF', paddingHorizontal: 16, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: LIST_COLORS.border },
  searchInput: { height: 38, backgroundColor: LIST_COLORS.bg, borderWidth: 1, borderColor: LIST_COLORS.border, borderRadius: 8, paddingHorizontal: 12, fontSize: 14, color: LIST_COLORS.title },

  /* 공식 글 스타일 */
  officialItem: {
    backgroundColor: OFFICIAL_BG,
    borderLeftWidth: 4,
  },
  officialTitle: {
    fontWeight: '900' as const,
  },
  officialMeta: {
    fontWeight: '700' as const,
    color: OFFICIAL_BADGE_TEXT,
  },
  officialBadge: {
    flexShrink: 0,
    backgroundColor: OFFICIAL_BADGE_BG,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 4,
    borderWidth: 1.5,
    borderColor: '#E6BE00',
  },
  officialBadgeText: {
    fontFamily: FONT.pixKR,
    fontSize: 10,
    fontWeight: '900' as const,
    color: OFFICIAL_BADGE_TEXT,
  },

  /* 고정 글 스타일 */
  pinnedItem: {
    borderTopWidth: 2,
    borderTopColor: PIN_COLOR,
  },
  pinBadge: {
    flexShrink: 0,
    backgroundColor: PIN_COLOR,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  pinBadgeText: {
    fontFamily: FONT.pixEN,
    fontSize: 9,
    fontWeight: '900' as const,
    color: '#FFFFFF',
    letterSpacing: 0.5,
  },
});
