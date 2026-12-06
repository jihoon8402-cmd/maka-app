import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Animated, Easing, FlatList, Image, NativeScrollEvent, NativeSyntheticEvent,
  ScrollView, StyleSheet, Text, TouchableOpacity, View, useWindowDimensions,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { MainStackParamList } from '../navigation/types';
import { supabase } from '../services/supabase';
import { fetchMyProfile, MyProfile } from '../services/profile';
import AnimatedBackground from '../components/AnimatedBackground';
import CardGrid from '../components/CardGrid';
import { MK, FONT, SHADOW } from '../theme/arcade';
import { MASCOT, avatarSource, AVATAR_BG, AvatarKey } from '../theme/mascot';
import { badgeName } from '../theme/badges';

type Nav = StackNavigationProp<MainStackParamList>;

// ── 하단 공지 (나중에 supabase.from('notices')로 교체) ──
const NOTICES = [
  { tag: '공지', text: 'MAKA 이용규칙을 꼭 읽어주세요' },
  { tag: '이벤트', text: '매일 출석하면 10P를 받아요' },
];

// ── 상단 배너 슬라이드 ──
// kind: today(오늘의 마카, 항상 첫 장) / event(마카 이벤트) / ad(광고 — 판매되면 추가, '광고' 표시 필수)
interface Slide { id: string; kind: 'today' | 'event' | 'ad'; label: string; title: string; onPress?: () => void }

const PAD = 16;
const BANNER_H = 176;

export default function HomeScreen() {
  const navigation = useNavigation<Nav>();
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [me, setMe] = useState<MyProfile | null>(null);

  // 웰컴 포인트 (최초 1회 — 서버에서 중복 지급 막음)
  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (user) supabase.rpc('add_points', { p_action: 'welcome', p_amount: 50 });
    });
  }, []);

  // 화면에 돌아올 때마다 프로필 새로고침 (대표 배지·캐릭터 바뀐 것 반영)
  useFocusEffect(useCallback(() => { fetchMyProfile().then(setMe); }, []));

  const slides: Slide[] = [
    { id: 'today', kind: 'today', label: '오늘의 마카', title: '오늘도 새 소식이 도착했어요' },
    { id: 'event', kind: 'event', label: '마카 이벤트', title: '매일 출석하면\n10P 받아요!',
      onPress: () => navigation.navigate('MainTabs', { screen: 'MyTab' } as any) },
  ];

  const badge = badgeName(me?.rep_badge);
  const avKey = (me?.avatar ?? 'cat') as AvatarKey;

  return (
    <View style={st.root}>
      <AnimatedBackground />
      <SafeAreaView style={{ flex: 1 }} edges={['top']}>

        {/* 헤더: 캐릭터 · 아이디 · 대표 배지 | LV · 포인트 */}
        <View style={st.header}>
          <TouchableOpacity onPress={() => navigation.navigate('MainTabs', { screen: 'MyTab' } as any)}
            accessibilityLabel="내 프로필" style={[st.avatar, { backgroundColor: AVATAR_BG[avKey] ?? '#FFF4DC' }]}>
            <Image source={avatarSource(me?.avatar)} style={st.avatarImg} resizeMode="contain" />
          </TouchableOpacity>
          <View style={{ flex: 1, gap: 3 }}>
            <Text style={st.nick} numberOfLines={1}>{me?.nickname ?? ' '}</Text>
            {badge ? (
              <View style={st.badge}><Text style={st.badgeText}>{badge}</Text></View>
            ) : (
              <Text style={st.noBadge}>마카</Text>
            )}
          </View>
          <View style={st.lv}>
            <Text style={st.lvText}>LV{me?.level ?? 1} · {(me?.points ?? 0).toLocaleString()}P</Text>
          </View>
        </View>

        <ScrollView contentContainerStyle={st.content} showsVerticalScrollIndicator={false}>
          <Banner slides={slides} width={width - PAD * 2} />
          <CardGrid />
        </ScrollView>

        <Ticker bottomInset={0} />
      </SafeAreaView>
    </View>
  );
}

/* ── 배너 슬라이드 (4.5초마다 자동으로 넘어감, 손으로 넘겨도 됨) ── */
function Banner({ slides, width }: { slides: Slide[]; width: number }) {
  const ref = useRef<FlatList<Slide>>(null);
  const [idx, setIdx] = useState(0);

  useEffect(() => {
    if (slides.length < 2) return;
    const t = setInterval(() => {
      setIdx(prev => {
        const next = (prev + 1) % slides.length;
        ref.current?.scrollToOffset({ offset: next * width, animated: true });
        return next;
      });
    }, 4500);
    return () => clearInterval(t);
  }, [slides.length, width]);

  function onEnd(e: NativeSyntheticEvent<NativeScrollEvent>) {
    setIdx(Math.round(e.nativeEvent.contentOffset.x / width));
  }

  return (
    <View style={[st.banner, { width }]}>
      <FlatList
        ref={ref}
        data={slides}
        keyExtractor={s => s.id}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={onEnd}
        getItemLayout={(_, i) => ({ length: width, offset: width * i, index: i })}
        renderItem={({ item }) => (
          <TouchableOpacity activeOpacity={0.9} onPress={item.onPress} disabled={!item.onPress}
            style={{ width, height: BANNER_H }}>
            {item.kind === 'today' ? (
              <View style={{ flex: 1, backgroundColor: '#BFE3FF' }}>
                <Image source={MASCOT.bannerToday} style={StyleSheet.absoluteFillObject} resizeMode="cover" />
                <View style={st.bannerStrip}>
                  <View style={st.bannerLabel}><Text style={st.bannerLabelText}>{item.label}</Text></View>
                  <Text style={st.bannerTitle} numberOfLines={1}>{item.title}</Text>
                </View>
              </View>
            ) : (
              <View style={[st.slideRow, { backgroundColor: item.kind === 'ad' ? MK.mint : MK.yellow }]}>
                <View style={{ flex: 1, gap: 6, paddingLeft: 18 }}>
                  <View style={[st.bannerLabel, { backgroundColor: '#fff' }]}>
                    <Text style={[st.bannerLabelText, { color: item.kind === 'ad' ? '#1E6B45' : '#8A4A12' }]}>
                      {item.kind === 'ad' ? '광고' : item.label}
                    </Text>
                  </View>
                  <Text style={st.slideTitle}>{item.title}</Text>
                </View>
                {item.kind === 'event' && <Image source={MASCOT.eventBoy} style={st.slideImg} resizeMode="contain" />}
              </View>
            )}
          </TouchableOpacity>
        )}
      />
      {slides.length > 1 && (
        <View style={st.dots}>
          {slides.map((s, i) => (
            <View key={s.id} style={[st.dot, i === idx && st.dotOn]} />
          ))}
        </View>
      )}
    </View>
  );
}

/* ── 하단 공지 (옆으로 흘러감) ── */
function Ticker({ bottomInset }: { bottomInset: number }) {
  const x = useRef(new Animated.Value(0)).current;
  const anim = useRef<Animated.CompositeAnimation | null>(null);
  const cycle = useRef(0);

  function start(w: number) {
    anim.current?.stop();
    x.setValue(0);
    anim.current = Animated.loop(Animated.timing(x, {
      toValue: -w, duration: Math.max(10000, w * 16), easing: Easing.linear, useNativeDriver: true,
    }));
    anim.current.start();
  }
  useEffect(() => () => anim.current?.stop(), []);

  return (
    <View style={[st.ticker, { paddingBottom: 8 + bottomInset }]}>
      <Animated.View style={{ flexDirection: 'row', transform: [{ translateX: x }] }}
        onLayout={e => {
          const half = Math.round(e.nativeEvent.layout.width / 2);
          if (half > 0 && half !== cycle.current) { cycle.current = half; start(half); }
        }}>
        {[0, 1].flatMap(r => NOTICES.map((n, i) => (
          <View key={`${r}-${i}`} style={st.tickerItem}>
            <View style={st.tickerTag}><Text style={st.tickerTagText}>{n.tag}</Text></View>
            <Text style={st.tickerText}>{n.text}</Text>
          </View>
        )))}
      </Animated.View>
    </View>
  );
}

const st = StyleSheet.create({
  root: { flex: 1, backgroundColor: MK.bg },
  header: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    paddingHorizontal: 16, paddingVertical: 10,
    backgroundColor: 'rgba(255,255,255,0.82)', borderBottomWidth: 1, borderBottomColor: 'rgba(75,63,140,0.08)',
  },
  avatar: { width: 46, height: 46, borderRadius: 23, borderWidth: 2, borderColor: '#fff', alignItems: 'center', justifyContent: 'center', ...SHADOW },
  avatarImg: { width: 38, height: 38 },
  nick: { fontFamily: FONT.kr, fontSize: 19, color: MK.ink },
  badge: { alignSelf: 'flex-start', backgroundColor: '#FFE08A', borderWidth: 1, borderColor: '#E8B93A', borderRadius: 9, paddingHorizontal: 8, paddingVertical: 1 },
  badgeText: { fontSize: 11, fontWeight: '700', color: '#6B4A00' },
  noBadge: { fontSize: 11, fontWeight: '600', color: MK.faint },
  lv: { height: 34, paddingHorizontal: 12, borderRadius: 17, backgroundColor: MK.yellow, justifyContent: 'center' },
  lvText: { fontFamily: FONT.kr, fontSize: 14, color: '#6B4A00' },

  content: { padding: PAD, gap: 12, paddingBottom: 24 },

  banner: { height: BANNER_H, borderRadius: 22, overflow: 'hidden', ...SHADOW, backgroundColor: '#BFE3FF' },
  bannerStrip: {
    position: 'absolute', left: 0, right: 0, bottom: 0,
    flexDirection: 'row', alignItems: 'center', gap: 8,
    paddingHorizontal: 14, paddingVertical: 10, backgroundColor: 'rgba(255,255,255,0.86)',
  },
  bannerLabel: { alignSelf: 'flex-start', backgroundColor: MK.primary, borderRadius: 10, paddingHorizontal: 8, paddingVertical: 3 },
  bannerLabelText: { fontSize: 11, fontWeight: '700', color: '#fff' },
  bannerTitle: { flex: 1, fontFamily: FONT.kr, fontSize: 16, color: MK.ink },
  slideRow: { flex: 1, flexDirection: 'row', alignItems: 'center' },
  slideTitle: { fontFamily: FONT.kr, fontSize: 20, lineHeight: 26, color: MK.ink },
  slideImg: { width: 150, height: 160, marginTop: 30 },
  dots: { position: 'absolute', top: 10, right: 10, flexDirection: 'row', gap: 5, paddingHorizontal: 8, height: 22, alignItems: 'center', borderRadius: 11, backgroundColor: 'rgba(255,255,255,0.85)' },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: '#B9B2D8' },
  dotOn: { width: 14, backgroundColor: MK.primary },

  ticker: { overflow: 'hidden', paddingTop: 8, backgroundColor: 'rgba(255,255,255,0.85)', borderTopWidth: 1, borderTopColor: MK.line },
  tickerItem: { flexDirection: 'row', alignItems: 'center', gap: 8, marginRight: 28 },
  tickerTag: { backgroundColor: MK.primary, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 2 },
  tickerTagText: { fontSize: 11, fontWeight: '700', color: '#fff' },
  tickerText: { fontSize: 12.5, fontWeight: '600', color: MK.primary },
});
