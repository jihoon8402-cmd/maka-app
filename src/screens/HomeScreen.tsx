import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Platform, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { MainStackParamList } from '../navigation/types';
import { supabase } from '../services/supabase';
import AnimatedBackground from '../components/AnimatedBackground';
import CardGrid from '../components/CardGrid';
import { PIX, FONT } from '../theme/arcade';
import { PixIcon, GRID_STAR, GRID_COIN } from '../components/pixel/PixIcon';

// ── 공지 마퀴 (나중에 DB 연동 가능하도록 구조화) ──
interface Notice { tag: string; text: string; tagColor: string }

// 더미 공지 — 나중에 supabase.from('notices')로 교체
const NOTICES: Notice[] = [
  { tag: 'EVENT',  text: '여름방학 4컷 공모전 접수중',       tagColor: PIX.coin },
  { tag: '공지',    text: 'MAKA 이용규칙이 업데이트 되었어요', tagColor: PIX.tones[0] },
  { tag: 'NEW',    text: '유튜브 추천 게시판이 새로 열렸어요',  tagColor: PIX.tones[1] },
  { tag: '점검',    text: '7/20(일) 02:00~04:00 서버 점검',  tagColor: PIX.coinH },
];

function LvBadge({ level }: { level: number | null }) {
  return (
    <View style={badge.outer}>
      <PixIcon grid={GRID_STAR} s={2} />
      <Text style={badge.text}>{level === null ? 'LV?' : `LV${level}`}</Text>
    </View>
  );
}

type Nav = StackNavigationProp<MainStackParamList>;

export default function HomeScreen() {
  const navigation = useNavigation<Nav>();
  const tickerX          = useRef(new Animated.Value(0)).current;
  const tickerCycleWidth = useRef(0);
  const tickerAnim       = useRef<Animated.CompositeAnimation | null>(null);
  const [nickname, setNickname] = useState<string | null>(null);
  const [level, setLevel]       = useState<number | null>(null);

  // ── 웰컴 포인트 (최초 1회, 자동) ─────────────────────
  useEffect(() => {
    async function checkWelcome() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      await supabase.rpc('add_points', { p_action: 'welcome', p_amount: 50 });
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
        .maybeSingle();
      if (data) {
        setNickname(data.nickname ?? null);
        setLevel(data.level ?? null);
      }
    }
    fetchProfile();
  }, []);

  // ── 공지 마퀴 ──
  function startTicker(cycleWidth: number) {
    tickerAnim.current?.stop();
    tickerX.setValue(0);
    const duration = Math.max(10000, cycleWidth * 14);
    tickerAnim.current = Animated.loop(
      Animated.timing(tickerX, {
        toValue: -cycleWidth,
        duration,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
    );
    tickerAnim.current.start();
  }

  useEffect(() => {
    const approxWidth = NOTICES.reduce((s, n) => s + (n.tag.length + n.text.length) * 8 + 40, 0);
    tickerCycleWidth.current = 0;
    if (approxWidth > 0) startTicker(approxWidth);
  }, []);

  useEffect(() => {
    return () => { tickerAnim.current?.stop(); };
  }, []);

  return (
    <View style={styles.root}>
      {/* 배경: 전체화면 (SafeAreaView 밖) */}
      <AnimatedBackground />

      {/* 콘텐츠: top만 SafeArea — bottom은 ticker가 직접 처리 */}
      <SafeAreaView style={styles.safe} edges={['top']}>

        {/* 헤더: 게임 HUD */}
        <View style={styles.header}>
          {/* 좌: 아바타 */}
          <TouchableOpacity style={styles.avatar} onPress={() => navigation.navigate('MainTabs', { screen: 'MyTab' } as any)}>
            <Text style={styles.avatarEmoji}>🦉</Text>
          </TouchableOpacity>

          {/* 중앙: 로고 + 닉네임 */}
          <View style={styles.titleWrap}>
            <Text style={styles.titleMain}>MAKA</Text>
            <Text style={styles.titleSub}>{nickname ?? '마카'}</Text>
          </View>

          {/* 우: LV 배지 */}
          <LvBadge level={level} />
        </View>

        {/* HUD 바: 코인 · 하트 · TIME */}
        <View style={styles.hud}>
          <View style={styles.hudItem}>
            <PixIcon grid={GRID_COIN} s={2} />
            <Text style={styles.hudText}>×{level != null ? level * 10 : '00'}</Text>
          </View>
          <View style={styles.hudDot} />
          <View style={styles.hudItem}>
            <Text style={styles.hudHeart}>♥</Text>
            <Text style={styles.hudText}>×03</Text>
          </View>
          <View style={styles.hudDot} />
          <View style={styles.hudItem}>
            <Text style={styles.hudLabel}>TIME</Text>
            <Text style={styles.hudText}>999</Text>
          </View>
        </View>

        {/* 스크롤 */}
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
        >
          <CardGrid />
        </ScrollView>

        {/* 마퀴 — 공지 전용 · 잉크색 배경 */}
        <View style={styles.ticker}>
          <Animated.View
            style={{ flexDirection: 'row', transform: [{ translateX: tickerX }] }}
            onLayout={e => {
              const w = e.nativeEvent.layout.width;
              const half = Math.round(w / 2);
              if (half > 0 && half !== tickerCycleWidth.current) {
                tickerCycleWidth.current = half;
                startTicker(half);
              }
            }}
          >
            {[0, 1].flatMap(rep =>
              NOTICES.map((n, i) => (
                <View key={`${rep}-${i}`} style={styles.tickerItem}>
                  <View style={[styles.tickerTag, { backgroundColor: n.tagColor }]}>
                    <Text style={styles.tickerTagText}>{n.tag}</Text>
                  </View>
                  <Text style={styles.tickerText}>{n.text}</Text>
                </View>
              ))
            )}
          </Animated.View>
        </View>

      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: PIX.skyTop,
  },
  safe: {
    flex: 1,
    backgroundColor: 'transparent',
  },

  /* ── 헤더 ── */
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(57,167,240,0.85)',
    borderBottomWidth: 3,
    borderBottomColor: PIX.ink,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  avatar: {
    width: 34,
    height: 34,
    borderRadius: 0,
    backgroundColor: PIX.coin,
    borderWidth: 3,
    borderColor: PIX.ink,
    alignItems: 'center',
    justifyContent: 'center',
    ...Platform.select({
      ios: { shadowColor: PIX.ink, shadowOffset: { width: 2, height: 2 }, shadowOpacity: 1, shadowRadius: 0 },
      android: { elevation: 4 },
    }),
  },
  avatarEmoji: { fontSize: 17 },
  titleWrap: {
    flex: 1,
    alignItems: 'center',
  },
  titleMain: {
    fontFamily: FONT.pixEN,
    fontSize: 22,
    color: PIX.cloud,
    letterSpacing: 3,
    ...Platform.select({
      ios: { textShadowColor: PIX.ink, textShadowOffset: { width: 2, height: 2 }, textShadowRadius: 0 },
      android: { textShadowColor: PIX.ink, textShadowOffset: { width: 2, height: 2 }, textShadowRadius: 1 },
    }),
  },
  titleSub: {
    fontFamily: FONT.pixKR,
    fontSize: 11,
    color: PIX.coinH,
    letterSpacing: 1,
    marginTop: 1,
  },

  /* ── HUD 바 ── */
  hud: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: PIX.ink,
    paddingVertical: 5,
    paddingHorizontal: 16,
    gap: 10,
  },
  hudItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  hudDot: {
    width: 3,
    height: 3,
    backgroundColor: PIX.cloud,
    opacity: 0.4,
  },
  hudHeart: {
    fontSize: 14,
    color: PIX.accent,
  },
  hudLabel: {
    fontFamily: FONT.pixEN,
    fontSize: 10,
    color: PIX.coin,
  },
  hudText: {
    fontFamily: FONT.pixEN,
    fontSize: 11,
    color: PIX.cloud,
  },

  /* ── 스크롤 ── */
  scroll: { flex: 1 },
  content: {
    paddingHorizontal: 10,
    paddingVertical: 14,
  },

  /* ── 마퀴 (잉크색 배경 · 공지 전용) ── */
  ticker: {
    backgroundColor: PIX.marqueeBar,
    borderTopWidth: 3,
    borderTopColor: PIX.ink,
    paddingVertical: 7,
    overflow: 'hidden',
  },
  tickerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingLeft: 14,
  } as any,
  tickerTag: {
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderWidth: 2,
    borderColor: PIX.tones[0],
  },
  tickerTagText: {
    fontFamily: FONT.pixKR,
    fontSize: 11,
    color: PIX.ink,
  },
  tickerText: {
    fontFamily: FONT.pixKR,
    fontSize: 11,
    color: PIX.tones[0],
  } as any,
});

const badge = StyleSheet.create({
  outer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: PIX.coin,
    borderWidth: 3,
    borderColor: PIX.ink,
    borderRadius: 0,
    paddingHorizontal: 8,
    paddingVertical: 4,
    ...Platform.select({
      ios: { shadowColor: PIX.ink, shadowOffset: { width: 2, height: 2 }, shadowOpacity: 1, shadowRadius: 0 },
      android: { elevation: 4 },
    }),
  },
  text: {
    fontFamily: FONT.pixEN,
    fontSize: 10,
    color: PIX.ink,
    letterSpacing: 0.5,
  },
});

