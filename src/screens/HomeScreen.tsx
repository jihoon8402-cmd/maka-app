import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { MainStackParamList } from '../navigation/types';
import { supabase } from '../services/supabase';
import AnimatedBackground from '../components/AnimatedBackground';
import CardGrid from '../components/CardGrid';

interface TickerSeg { text: string; color: string }
interface TopUser   { nickname: string; level: number }

const STATIC_SEGS: TickerSeg[] = [
  { text: '⭐ 비밀편지 11장 도착!   ',        color: '#333333' },
  { text: '🎮 게임 친구 3명 대기 중   ',       color: '#333333' },
  { text: '🔥 이번주 트렌드 업데이트   ',      color: '#333333' },
  { text: '📚 새 4컷 만화 공개!   ',           color: '#333333' },
];
const MEDALS       = ['🏆', '🥈', '🥉'];
const MEDAL_COLORS = ['#FFD700', '#C0C0C0', '#CD7F32'];
const RANK_LABELS  = ['1위', '2위', '3위'];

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
  const tickerX          = useRef(new Animated.Value(0)).current;
  const tickerCycleWidth = useRef(0);
  const tickerAnim       = useRef<{ stop: () => void } | null>(null);
  const [nickname, setNickname] = useState<string | null>(null);
  const [level, setLevel]       = useState<number | null>(null);
  const [top3, setTop3]         = useState<TopUser[]>([]);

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

  // TOP3 조회
  useEffect(() => {
    async function fetchTop3() {
      const { data } = await supabase
        .from('profiles')
        .select('nickname, level, points')
        .order('points', { ascending: false })
        .limit(3);
      setTop3((data ?? []) as TopUser[]);
    }
    fetchTop3();
  }, []);

  // 마퀴 세그먼트: 정적 내용 + TOP3 인터리브
  const tickerSegs: TickerSeg[] = useMemo(() => {
    const rankSegs: TickerSeg[] = top3.map((u, i) => ({
      text:  `${MEDALS[i]} ${RANK_LABELS[i]} ${u.nickname} LV.${u.level}   `,
      color: MEDAL_COLORS[i],
    }));
    // STATIC_SEGS 사이에 rankSegs를 한 개씩 끼워 넣음
    const result: TickerSeg[] = [];
    STATIC_SEGS.forEach((s, i) => {
      result.push(s);
      if (rankSegs[i]) result.push(rankSegs[i]);
    });
    return result;
  }, [top3]);

  function startTicker(cycleWidth: number) {
    tickerAnim.current?.stop();
    tickerX.setValue(0);
    const duration = Math.max(10000, cycleWidth * 14); // ~70 px/s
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

  // tickerSegs가 바뀔 때마다 추정 너비로 즉시 시작
  // (onLayout이 정확한 너비로 재보정)
  useEffect(() => {
    const approxWidth = tickerSegs.reduce((s, seg) => s + seg.text.length * 8, 0);
    tickerCycleWidth.current = 0; // onLayout 재트리거 허용
    if (approxWidth > 0) startTicker(approxWidth);
  }, [tickerSegs]);

  // 언마운트 시 정리
  useEffect(() => {
    return () => { tickerAnim.current?.stop(); };
  }, []);

  return (
    <View style={styles.root}>
      {/* 배경: 전체화면 (SafeAreaView 밖) */}
      <AnimatedBackground />

      {/* 콘텐츠: top만 SafeArea — bottom은 ticker가 직접 처리 */}
      <SafeAreaView style={styles.safe} edges={['top']}>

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

        {/* 마퀴 — 하단 Safe Area 포함 (최소 34pt 확보) */}
        <View style={[styles.ticker, { paddingBottom: Math.max(insets.bottom, 34) }]}>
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
            {/* 세그먼트를 2번 반복해 끊김 없는 루프 구현 */}
            {[0, 1].flatMap(rep =>
              tickerSegs.map((seg, i) => (
                <Text key={`${rep}-${i}`} style={[styles.tickerText, { color: seg.color }]}>
                  {seg.text}
                </Text>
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
    paddingTop: 7,
    overflow: 'hidden',
  },
  tickerText: {
    fontSize: 13,
    fontWeight: '700',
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

