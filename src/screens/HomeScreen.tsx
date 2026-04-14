import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { MainStackParamList } from '../navigation/types';
import { supabase } from '../services/supabase';
import AnimatedBackground from '../components/AnimatedBackground';
import CardGrid from '../components/CardGrid';

const TICKER = '⭐ 비밀편지 11장 도착!   🎮 로블록스 친구 3명 대기 중   🔥 이번주 트렌드 업데이트   📚 새 4컷 만화 공개!   ';
const TICKER_DUR = 12000;

function LvBadge({ level }: { level: number | null }) {
  return (
    <View style={badge.outer}>
      <Text style={badge.text}>{level === null ? 'LV.?' : `LV.${level}`}</Text>
    </View>
  );
}

type Nav = StackNavigationProp<MainStackParamList>;

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<Nav>();
  const tickerX = useRef(new Animated.Value(0)).current;
  const tickerWidth = TICKER.length * 7;
  const [nickname, setNickname] = useState<string | null>(null);
  const [level, setLevel]       = useState<number | null>(null);

  // ── 웰컴 포인트 (최초 1회, 자동) ─────────────────────
  useEffect(() => {
    async function checkWelcome() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: welcomeRow } = await supabase
        .from('point_history')
        .select('id')
        .eq('user_id', user.id)
        .eq('action', 'welcome')
        .maybeSingle();

      if (!welcomeRow) {
        const { data: prof } = await supabase
          .from('profiles')
          .select('points')
          .eq('id', user.id)
          .single();
        await supabase.from('point_history').insert({
          user_id: user.id,
          action: 'welcome',
          points: 50,
        });
        await supabase
          .from('profiles')
          .update({ points: (prof?.points ?? 0) + 50 })
          .eq('id', user.id);
      }
    }
    checkWelcome();
  }, []);

  // ── 프로필 ─────────────────────────────────────────────
  useEffect(() => {
    async function fetchProfile() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      const { data } = await supabase
        .from('profiles')
        .select('nickname, level')
        .eq('id', user.id)
        .single();
      if (data) {
        setNickname(data.nickname ?? null);
        setLevel(data.level ?? null);
      }
    }
    fetchProfile();
  }, []);

  useEffect(() => {
    const loop = Animated.loop(
      Animated.timing(tickerX, {
        toValue: -tickerWidth,
        duration: TICKER_DUR,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
    );
    loop.start();
    return () => loop.stop();
  }, []);

  return (
    <View style={styles.root}>
      {/* 배경: 전체화면 (SafeAreaView 밖) */}
      <AnimatedBackground />

      {/* 콘텐츠: SafeAreaView로 안전 영역만 */}
      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>

        {/* 헤더 */}
        <View style={styles.header}>
          <TouchableOpacity style={styles.avatar} onPress={() => navigation.navigate('Profile')}>
            <Text style={styles.avatarEmoji}>🦉</Text>
          </TouchableOpacity>
          <View style={styles.titleWrap}>
            <Text style={styles.titleMain}>MAKA</Text>
            <Text style={styles.titleSub}>{nickname ?? '마카'}</Text>
          </View>
          <LvBadge level={level} />
        </View>

        {/* 스크롤 */}
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
        >
          <CardGrid />
        </ScrollView>

        {/* 마퀴 */}
        <View style={styles.ticker}>
          <Animated.Text
            style={[styles.tickerText, { transform: [{ translateX: tickerX }] }]}
            numberOfLines={1}
          >
            {TICKER.repeat(4)}
          </Animated.Text>
        </View>

      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#e0fdf4',
  },
  safe: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.75)',
    borderBottomWidth: 1.5,
    borderBottomColor: 'rgba(0,0,0,0.15)',
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  avatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#FF8C00',
    borderWidth: 2,
    borderColor: '#000000',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarEmoji: { fontSize: 17 },
  titleWrap: {
    flex: 1,
    alignItems: 'center',
  },
  titleMain: {
    fontFamily: 'sans-serif-condensed',
    fontSize: 20,
    fontWeight: '900',
    color: '#000000',
    letterSpacing: 2,
  },
  titleSub: {
    fontSize: 11,
    fontWeight: '600',
    color: '#666666',
    letterSpacing: 1.5,
    marginTop: -1,
  },
  scroll: { flex: 1 },
  content: {
    paddingHorizontal: 10,
    paddingVertical: 14,
  },
  ticker: {
    backgroundColor: 'rgba(255,255,255,0.75)',
    borderTopWidth: 1.5,
    borderTopColor: 'rgba(0,0,0,0.15)',
    paddingVertical: 7,
    overflow: 'hidden',
  },
  tickerText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#333333',
    letterSpacing: 0.3,
  } as any,
});

const badge = StyleSheet.create({
  outer: {
    backgroundColor: '#ff2d55',
    borderWidth: 2,
    borderColor: '#000000',
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    fontSize: 11,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: 0.5,
  },
});

