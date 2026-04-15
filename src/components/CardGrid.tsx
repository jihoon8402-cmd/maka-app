import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { RootStackParamList } from '../navigation/types';
import MangaCard from './MangaCard';

type Nav = StackNavigationProp<RootStackParamList>;

// 너비 비율별 카드 사이즈
// 2/5 (flex:2 in 5) → emoji 40 / title 11
// 1/3 (flex:1 in 3) → emoji 38 / title 10
// 1/2 (flex:1 in 2) → emoji 48 / title 12
// 3/5 (flex:3 in 5) → emoji 54 / title 13
// 2/3 (flex:2 in 3) → emoji 58 / title 15
// wide (전체)       → emoji 64 / title 16
const SZ = {
  twoFifth:   { emoji: 40, title: 11 },
  third:      { emoji: 38, title: 10 },
  half:       { emoji: 48, title: 12 },
  threeFifth: { emoji: 54, title: 13 },
  twoThird:   { emoji: 58, title: 15 },
  wide:       { emoji: 64, title: 16 },
} as const;

/* ── 광고 컴포넌트 ── */

function AdCardWide() {
  return (
    <View style={styles.adWide}>
      <View style={styles.adBadge}>
        <Text style={styles.adBadgeText}>AD</Text>
      </View>
      <Text style={styles.adEmoji}>📢</Text>
      <Text style={styles.adTitle}>광고 준비 중</Text>
      <Text style={styles.adDesc}>이 자리에 광고가 들어올 예정이에요</Text>
    </View>
  );
}

function AdCardHalf() {
  return (
    <View style={styles.adHalf}>
      <View style={styles.adBadge}>
        <Text style={styles.adBadgeText}>AD</Text>
      </View>
      <Text style={styles.adEmoji}>📢</Text>
      <Text style={styles.adTitle}>광고 준비 중</Text>
    </View>
  );
}

/* ── 마니또 카드 (터치 비활성) ── */

function ManitoCard() {
  return (
    <View style={styles.manitoOuter}>
      <View style={styles.manitoInner}>
        <Text style={styles.manitoBgEmoji}>🎭</Text>
        <View style={styles.manitoOverlay} />
        <View style={styles.manitoBottom}>
          <Text style={styles.manitoTitle}>🎭 마니또 - 곧 만나요!</Text>
          <Text style={styles.manitoSub}>두근두근 마니또가 곧 시작돼요 👀</Text>
        </View>
        <View style={styles.soonBadge}>
          <Text style={styles.soonText}>SOON</Text>
        </View>
      </View>
    </View>
  );
}

/* ── 메인 그리드 ── */

export default function CardGrid() {
  const navigation = useNavigation<Nav>();

  return (
    <View style={styles.grid}>

      {/* Row 1: 4컷만화(2/3) + 게임팁(1/3) — 높이 220 */}
      <View style={[styles.row, { height: 220 }]}>
        <TouchableOpacity style={{ flex: 2 }} activeOpacity={0.85} onPress={() => navigation.navigate('MangaList')}>
          <MangaCard
            num={1} title="4컷 만화" emoji="📖" bgColor="#ff2d55" sfxText="번쩍!"
            emojiSize={SZ.twoThird.emoji} titleSize={SZ.twoThird.title}
          />
        </TouchableOpacity>
        <TouchableOpacity style={{ flex: 1 }} activeOpacity={0.85} onPress={() => navigation.navigate('GameTips')}>
          <MangaCard
            num={2} title="게임 팁" emoji="🎮" bgColor="#00c853" sfxText="꿀팁!"
            emojiSize={SZ.third.emoji} titleSize={SZ.third.title}
          />
        </TouchableOpacity>
      </View>

      {/* Row 2: 고민 털어놓기 (와이드) — 높이 160 */}
      <View style={[styles.row, { height: 160 }]}>
        <TouchableOpacity style={{ flex: 1 }} activeOpacity={0.85} onPress={() => navigation.navigate('Worry')}>
          <MangaCard
            num={3} title="고민 털어놓기" emoji="💬" bgColor="#0091ea" sfxText="익명!"
            emojiSize={SZ.wide.emoji} titleSize={SZ.wide.title}
          />
        </TouchableOpacity>
      </View>

      {/* 광고 슬롯 1 (와이드) */}
      <AdCardWide />

      {/* Row 3: 오늘뭐입었어?(1/2) + 게임친구구하기(1/2) — 높이 190 */}
      <View style={[styles.row, { height: 190 }]}>
        <TouchableOpacity style={{ flex: 1 }} activeOpacity={0.85} onPress={() => navigation.navigate('Fashion')}>
          <MangaCard
            num={4} title="오늘 뭐 입었어?" emoji="👗" bgColor="#aa00ff" sfxText="핫해!"
            emojiSize={SZ.half.emoji} titleSize={SZ.half.title}
          />
        </TouchableOpacity>
        <TouchableOpacity style={{ flex: 1 }} activeOpacity={0.85} onPress={() => navigation.navigate('Roblox')}>
          <MangaCard
            num={5} title="게임 친구 구하기" emoji="🎯" bgColor="#e53935"
            emojiSize={SZ.half.emoji} titleSize={SZ.half.title}
          />
        </TouchableOpacity>
      </View>

      {/* Row 4: 가볼까?(2/5) + 오늘의TMI(3/5) — 높이 210 */}
      <View style={[styles.row, { height: 210 }]}>
        <TouchableOpacity style={{ flex: 2 }} activeOpacity={0.85} onPress={() => navigation.navigate('Hotplace')}>
          <MangaCard
            num={6} title="가볼까?" emoji="🗺️" bgColor="#ff6d00" sfxText="고고!"
            emojiSize={SZ.twoFifth.emoji} titleSize={SZ.twoFifth.title}
          />
        </TouchableOpacity>
        <TouchableOpacity style={{ flex: 3 }} activeOpacity={0.85} onPress={() => navigation.navigate('TMI')}>
          <MangaCard
            num={7} title="오늘의 TMI" emoji="🤫" bgColor="#6a1b9a"
            emojiSize={SZ.threeFifth.emoji} titleSize={SZ.threeFifth.title}
          />
        </TouchableOpacity>
      </View>

      {/* 광고 슬롯 2+3 (1/2씩 나란히, 높이 130) */}
      <View style={[styles.row, { height: 130 }]}>
        <AdCardHalf />
        <AdCardHalf />
      </View>

      {/* Row 5: 독후감&책(3/5) + 흔한꿀팁(2/5) — 높이 210 */}
      <View style={[styles.row, { height: 210 }]}>
        <TouchableOpacity style={{ flex: 3 }} activeOpacity={0.85} onPress={() => navigation.navigate('BookReview')}>
          <MangaCard
            num={8} title="독후감 & 책" emoji="📚" bgColor="#2e7d32"
            emojiSize={SZ.threeFifth.emoji} titleSize={SZ.threeFifth.title}
          />
        </TouchableOpacity>
        <TouchableOpacity style={{ flex: 2 }} activeOpacity={0.85} onPress={() => navigation.navigate('HoneyTip')}>
          <MangaCard
            num={9} title="흔한 꿀팁" emoji="🍯" bgColor="#f57f17"
            emojiSize={SZ.twoFifth.emoji} titleSize={SZ.twoFifth.title}
          />
        </TouchableOpacity>
      </View>

      {/* Row 6: 유튜브 추천 (와이드) — 높이 160 */}
      <View style={[styles.row, { height: 160 }]}>
        <TouchableOpacity style={{ flex: 1 }} activeOpacity={0.85} onPress={() => navigation.navigate('YoutubePick')}>
          <MangaCard
            num={10} title="유튜브 추천" emoji="▶️" bgColor="#c62828" sfxText="HOT!"
            emojiSize={SZ.wide.emoji} titleSize={SZ.wide.title}
          />
        </TouchableOpacity>
      </View>

      {/* Row 7: 마니또 (와이드, 터치 비활성) — 높이 130 */}
      <ManitoCard />

    </View>
  );
}

const styles = StyleSheet.create({
  grid: { gap: 18 },
  row:  { flexDirection: 'row', gap: 5 },

  /* 광고 공통 */
  adBadge: {
    backgroundColor: '#bdbdbd',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  adBadgeText: { fontSize: 10, fontWeight: '900', color: '#fff' },
  adEmoji:     { fontSize: 24 },
  adTitle:     { fontSize: 13, fontWeight: '700', color: '#555' },

  /* 광고 슬롯 1 — 와이드 */
  adWide: {
    height: 80,
    borderRadius: 9,
    borderWidth: 2.5,
    borderColor: '#000',
    borderStyle: 'dashed',
    backgroundColor: 'rgba(255,255,255,0.7)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingHorizontal: 16,
  },
  adDesc: {
    fontSize: 10,
    color: '#999',
    position: 'absolute',
    bottom: 8,
    right: 12,
  },

  /* 광고 슬롯 2+3 — 하프 */
  adHalf: {
    flex: 1,
    borderRadius: 9,
    borderWidth: 2.5,
    borderColor: '#000',
    borderStyle: 'dashed',
    backgroundColor: 'rgba(255,255,255,0.7)',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 8,
  },

  /* 마니또 */
  manitoOuter: {
    height: 130,
    borderRadius: 9,
    borderWidth: 2.5,
    borderColor: '#000000',
    shadowColor: '#000000',
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 4,
  },
  manitoInner: {
    flex: 1,
    borderRadius: 7,
    overflow: 'hidden',
    backgroundColor: '#9b59b6',
  },
  manitoBgEmoji: {
    position: 'absolute',
    fontSize: 72,
    opacity: 0.22,
    alignSelf: 'center',
    top: '50%',
    marginTop: -40,
  },
  manitoOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 75,
    backgroundColor: 'rgba(0,0,0,0.45)',
  },
  manitoBottom: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: 12,
    gap: 3,
  },
  manitoTitle: {
    fontSize: 16,
    fontWeight: '900',
    color: '#ffffff',
    letterSpacing: 0.3,
    textShadowColor: 'rgba(0,0,0,0.8)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 3,
  },
  manitoSub: {
    fontSize: 12,
    fontWeight: '600',
    color: 'rgba(255,255,255,0.85)',
    textShadowColor: 'rgba(0,0,0,0.6)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 2,
  },
  soonBadge: {
    position: 'absolute',
    top: 10,
    right: 10,
    backgroundColor: '#FFE600',
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderWidth: 1.5,
    borderColor: '#000000',
  },
  soonText: {
    fontSize: 10,
    fontWeight: '900',
    fontStyle: 'italic',
    color: '#000000',
  },
});
