import React, { useEffect, useRef } from 'react';
import { Animated, Easing, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { supabase } from '../services/supabase';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import AnimatedBackground from '../components/AnimatedBackground';
import CardGrid from '../components/CardGrid';

const TICKER = '⭐ 비밀편지 11장 도착!   🎮 로블록스 친구 3명 대기 중   🔥 이번주 트렌드 업데이트   📚 새 4컷 만화 공개!   ';
const TICKER_DUR = 12000;

function LvBadge() {
  return (
    <View style={badge.outer}>
      <Text style={badge.text}>LV.1</Text>
    </View>
  );
}

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const tickerX = useRef(new Animated.Value(0)).current;
  const tickerWidth = TICKER.length * 7;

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
          <View style={styles.avatar}>
            <Text style={styles.avatarEmoji}>🦉</Text>
          </View>
          <View style={styles.titleWrap}>
            <Text style={styles.titleMain}>MAKA</Text>
            <Text style={styles.titleSub}>마카</Text>
          </View>
          <LvBadge />
          {/* TODO: 개발 테스트용 로그아웃 버튼 — 출시 전 제거 */}
          <TouchableOpacity style={devStyle.logoutBtn} onPress={() => supabase.auth.signOut()}>
            <Text style={devStyle.logoutText}>🚪 로그아웃</Text>
          </TouchableOpacity>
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

// ⚠️ 개발 테스트용 스타일 — 출시 전 제거
const devStyle = StyleSheet.create({
  logoutBtn: {
    marginLeft: 8,
    backgroundColor: '#ff9800',
    borderWidth: 2,
    borderColor: '#000',
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 5,
    shadowColor: '#000',
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 3,
  },
  logoutText: {
    fontSize: 10,
    fontWeight: '900',
    color: '#000',
  },
});
