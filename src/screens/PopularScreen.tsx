import React, { useState, useCallback } from 'react';
import {
  View, Text, TouchableOpacity, FlatList, ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { MainStackParamList } from '../navigation/types';
import { supabase } from '../services/supabase';
import { listStyles as s, LIST_COLORS, BOARD_SIG, BOARD_CHIP_INK } from '../styles/listScreen';

type Nav = StackNavigationProp<MainStackParamList>;

type Category = 'worry' | 'tmi' | 'book' | 'game_friend' | 'game_tip' | 'tip' | 'fashion';

interface PopularItem {
  id: string;
  title: string;
  category: Category;
  likes: number;
  comments: number;
  score: number;
}

const CAT_LABEL: Record<Category, string> = {
  worry: '고민',
  tmi: 'TMI',
  book: '독후감',
  game_friend: '게임친구',
  game_tip: '게임팁',
  tip: '꿀팁',
  fashion: '패션',
};

const CAT_SIG: Record<Category, string> = {
  worry: BOARD_SIG.worry,
  tmi: BOARD_SIG.tmi,
  book: BOARD_SIG.book,
  game_friend: BOARD_SIG.game,
  game_tip: BOARD_SIG.game,
  tip: BOARD_SIG.tip,
  fashion: '#F49AC2',
};

const CAT_INK: Record<Category, string> = {
  worry: BOARD_CHIP_INK.worry,
  tmi: BOARD_CHIP_INK.tmi,
  book: BOARD_CHIP_INK.book,
  game_friend: BOARD_CHIP_INK.game,
  game_tip: BOARD_CHIP_INK.game,
  tip: BOARD_CHIP_INK.tip,
  fashion: '#7A1743',
};

const CAT_NAVIGATE: Record<Category, { screen: keyof MainStackParamList; paramKey?: string }> = {
  worry: { screen: 'WorryDetail', paramKey: 'id' },
  tmi: { screen: 'TMI' },
  book: { screen: 'BookReviewDetail', paramKey: 'id' },
  game_friend: { screen: 'GameFriendDetail', paramKey: 'id' },
  game_tip: { screen: 'GameTipDetail', paramKey: 'id' },
  tip: { screen: 'TipDetail', paramKey: 'id' },
  fashion: { screen: 'FashionDetail', paramKey: 'id' },
};

export default function PopularScreen() {
  const navigation = useNavigation<Nav>();
  const [items, setItems] = useState<PopularItem[]>([]);
  const [loading, setLoading] = useState(true);

  useFocusEffect(useCallback(() => { fetchPopular(); }, []));

  async function fetchPopular() {
    setLoading(true);

    const [worries, tmis, books, gameFriends, gameTips, tips, fashions] = await Promise.all([
      supabase.from('safe_worries').select('id, title, likes, comment_count').order('likes', { ascending: false }).limit(10),
      supabase.from('tmis').select('id, content, react_lol, react_wow, react_same').order('react_lol', { ascending: false }).limit(10),
      supabase.from('book_reviews').select('id, book_title, likes').order('likes', { ascending: false }).limit(10),
      supabase.from('game_friends').select('id, title').order('created_at', { ascending: false }).limit(10),
      supabase.from('game_tips').select('id, title, likes, views').order('likes', { ascending: false }).limit(10),
      supabase.from('tips').select('id, title, likes').order('likes', { ascending: false }).limit(10),
      supabase.from('fashion_posts').select('id, caption, likes').order('likes', { ascending: false }).limit(10),
    ]);

    const all: PopularItem[] = [];

    (worries.data ?? []).forEach((w: any) => {
      const c = w.comment_count ?? 0;
      all.push({ id: w.id, title: w.title, category: 'worry', likes: w.likes, comments: c, score: w.likes + c });
    });
    (tmis.data ?? []).forEach((t: any) => {
      const total = (t.react_lol ?? 0) + (t.react_wow ?? 0) + (t.react_same ?? 0);
      all.push({ id: t.id, title: t.content, category: 'tmi', likes: total, comments: 0, score: total });
    });
    (books.data ?? []).forEach((b: any) => {
      all.push({ id: b.id, title: b.book_title, category: 'book', likes: b.likes ?? 0, comments: 0, score: b.likes ?? 0 });
    });
    (gameFriends.data ?? []).forEach((g: any) => {
      all.push({ id: g.id, title: g.title, category: 'game_friend', likes: 0, comments: 0, score: 0 });
    });
    (gameTips.data ?? []).forEach((g: any) => {
      all.push({ id: g.id, title: g.title, category: 'game_tip', likes: g.likes ?? 0, comments: 0, score: (g.likes ?? 0) + (g.views ?? 0) });
    });
    (tips.data ?? []).forEach((t: any) => {
      all.push({ id: t.id, title: t.title, category: 'tip', likes: t.likes ?? 0, comments: 0, score: t.likes ?? 0 });
    });
    (fashions.data ?? []).forEach((f: any) => {
      all.push({ id: f.id, title: f.caption || '(사진)', category: 'fashion', likes: f.likes ?? 0, comments: 0, score: f.likes ?? 0 });
    });

    all.sort((a, b) => b.score - a.score);
    setItems(all.slice(0, 50));
    setLoading(false);
  }

  function handlePress(item: PopularItem) {
    const nav = CAT_NAVIGATE[item.category];
    if (nav.paramKey) {
      (navigation.navigate as any)(nav.screen, { [nav.paramKey]: item.id });
    } else {
      navigation.navigate(nav.screen as any);
    }
  }

  function renderItem({ item }: { item: PopularItem }) {
    const sig = CAT_SIG[item.category];
    const ink = CAT_INK[item.category];
    return (
      <TouchableOpacity style={[s.item, { borderLeftColor: sig }]} activeOpacity={0.7}
        onPress={() => handlePress(item)}>
        <View style={s.row1}>
          <View style={[s.tagBadge, { backgroundColor: sig }]}>
            <Text style={[s.tagText, { color: ink }]}>{CAT_LABEL[item.category]}</Text>
          </View>
          <Text style={s.itemTitle} numberOfLines={1}>{item.title}</Text>
        </View>
        <View style={s.row2}>
          <View style={s.statsRight}>
            <Text style={s.statLabel}>♡ {item.likes}</Text>
            {item.comments > 0 && <Text style={s.statLabel}>💬 {item.comments}</Text>}
          </View>
        </View>
      </TouchableOpacity>
    );
  }

  return (
    <View style={s.root}>
      <SafeAreaView style={s.safe} edges={['top']}>
        <View style={s.header}>
          <View style={{ width: 34 }} />
          <Text style={s.headerTitle}>인기 글</Text>
        </View>

        {loading && <View style={s.center}><ActivityIndicator size="large" color={LIST_COLORS.ink} /></View>}

        {!loading && items.length === 0 && (
          <View style={s.center}><Text style={s.emptyText}>아직 인기 글이 없어요</Text></View>
        )}

        {!loading && items.length > 0 && (
          <FlatList data={items} keyExtractor={(item, i) => `${item.category}-${item.id}-${i}`}
            renderItem={renderItem}
            contentContainerStyle={s.list} showsVerticalScrollIndicator={false}
            onRefresh={fetchPopular} refreshing={loading} />
        )}
      </SafeAreaView>
    </View>
  );
}
