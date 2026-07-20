import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Platform } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { RootStackParamList } from '../navigation/types';
import { PIX, FONT } from '../theme/arcade';
import { PixIcon, ICONS, GRID_COIN } from './pixel/PixIcon';

type Nav = StackNavigationProp<RootStackParamList>;

// ── 카드별 미니 정보 (더미, 나중에 실제 데이터로 교체) ──
const CARD_INFO = {
  manga:    '♥ 12,840',
  gameTip:  '공략 328개',
  worry:    '익명 2,841명',
  fashion:  '오늘 +47장',
  friends:  '듀오 대기 3',
  hotplace: '핫 스팟 12곳',
  tmi:      '새 TMI 89개',
  book:     '리뷰 461건',
  tip:      '꿀팁 203개',
} as const;

// ── 스테이지 카드 ──

interface StageCardProps {
  bg: string;
  icon: readonly string[];
  iconScale?: number;
  title: string;
  titleSize?: number;
  tag?: string;
  info?: string;
  no?: string;
  onPress?: () => void;
  disabled?: boolean;
}

function StageCard({
  bg, icon, iconScale = 4, title, titleSize = 14,
  tag, info, no, onPress, disabled,
}: StageCardProps) {
  const Wrapper = onPress && !disabled ? TouchableOpacity : View;
  const wrapperProps = onPress && !disabled
    ? { activeOpacity: 0.85, onPress }
    : {};

  return (
    <Wrapper style={styles.cardOuter} {...(wrapperProps as any)}>
      <View style={[styles.cardInner, { backgroundColor: bg }]}>
        {/* 좌상단 번호 */}
        {no && (
          <View style={styles.cardNo}>
            <Text style={styles.cardNoText}>{no}</Text>
          </View>
        )}

        {/* 우상단 태그 */}
        {tag && (
          <View style={styles.cardTag}>
            <Text style={styles.cardTagText}>{tag}</Text>
          </View>
        )}

        {/* 중앙 아이콘 */}
        <View style={styles.cardIconWrap}>
          <PixIcon grid={icon} s={iconScale} />
        </View>

        {/* 하단 밴드 */}
        <View style={styles.cardBand}>
          <Text style={[styles.cardTitle, { fontSize: titleSize }]} numberOfLines={1}>
            {title}
          </Text>
          {info && (
            <Text style={styles.cardInfo} numberOfLines={1}>{info}</Text>
          )}
        </View>

        {/* SOON 오버레이 */}
        {disabled && (
          <View style={styles.soonOverlay}>
            <View style={styles.soonBadge}>
              <Text style={styles.soonText}>SOON</Text>
            </View>
          </View>
        )}
      </View>
    </Wrapper>
  );
}

// ── 광고 슬롯 ──

function AdSlot({ wide }: { wide?: boolean }) {
  return (
    <View style={[styles.adOuter, wide && styles.adOuterWide]}>
      <View style={styles.adInner}>
        <View style={styles.adBadge}>
          <Text style={styles.adBadgeText}>AD</Text>
        </View>
        <PixIcon grid={GRID_COIN} s={4} />
        <View style={styles.adTextWrap}>
          <Text style={styles.adLabel}>광고 배너 자리</Text>
          <Text style={styles.adSub}>320 × 100 이상 · 이 자리에 광고가 들어와요</Text>
        </View>
      </View>
    </View>
  );
}

// ── 메인 그리드 ──

export default function CardGrid() {
  const navigation = useNavigation<Nav>();
  const t = PIX.tones;

  return (
    <View style={styles.grid}>

      {/* Row 1: 4컷만화(2/3) + 게임팁(1/3) */}
      <View style={styles.shelf}>
        <View style={{ flex: 2 }}>
          <StageCard
            bg={t[0]} icon={ICONS.comic} iconScale={5}
            title="4컷 만화" titleSize={16} tag="번쩍!" no="01"
            info={CARD_INFO.manga}
            onPress={() => navigation.navigate('MangaList')}
          />
        </View>
        <View style={{ flex: 1 }}>
          <StageCard
            bg={t[1]} icon={ICONS.controller} iconScale={4}
            title="게임 팁" titleSize={13} tag="꿀팁!" no="02"
            info={CARD_INFO.gameTip}
            onPress={() => navigation.navigate('GameTips')}
          />
        </View>
      </View>

      {/* Row 2: 고민 (와이드) */}
      <View style={styles.shelf}>
        <View style={{ flex: 1 }}>
          <StageCard
            bg={t[2]} icon={ICONS.chat} iconScale={5}
            title="고민 털어놓기" titleSize={16} tag="익명!" no="03"
            info={CARD_INFO.worry}
            onPress={() => navigation.navigate('Worry')}
          />
        </View>
      </View>

      {/* 광고 1 */}
      <AdSlot wide />

      {/* Row 3: 패션(1/2) + 게임친구(1/2) */}
      <View style={styles.shelf}>
        <View style={{ flex: 1.3 }}>
          <StageCard
            bg={t[3]} icon={ICONS.shirt} iconScale={5}
            title="오늘 뭐 입었어?" titleSize={14} tag="핫해!" no="04"
            info={CARD_INFO.fashion}
            onPress={() => navigation.navigate('Fashion')}
          />
        </View>
        <View style={{ flex: 1 }}>
          <StageCard
            bg={t[4]} icon={ICONS.friends} iconScale={5}
            title="게임 친구 구하기" titleSize={13} no="05"
            info={CARD_INFO.friends}
            onPress={() => navigation.navigate('Roblox')}
          />
        </View>
      </View>

      {/* Row 4: 가볼까(2/5) + TMI(3/5) */}
      <View style={styles.shelf}>
        <View style={{ flex: 2 }}>
          <StageCard
            bg={t[2]} icon={ICONS.pin} iconScale={4}
            title="가볼까?" titleSize={14} tag="고고!" no="06"
            info={CARD_INFO.hotplace}
            onPress={() => navigation.navigate('Hotplace')}
          />
        </View>
        <View style={{ flex: 3 }}>
          <StageCard
            bg={t[0]} icon={ICONS.tmi} iconScale={4}
            title="오늘의 TMI" titleSize={14} no="07"
            info={CARD_INFO.tmi}
            onPress={() => navigation.navigate('TMI')}
          />
        </View>
      </View>

      {/* 광고 2+3 */}
      <View style={styles.shelf}>
        <View style={{ flex: 1 }}><AdSlot /></View>
        <View style={{ flex: 1 }}><AdSlot /></View>
      </View>

      {/* Row 5: 독후감(3/5) + 꿀팁(2/5) */}
      <View style={styles.shelf}>
        <View style={{ flex: 3 }}>
          <StageCard
            bg={t[1]} icon={ICONS.book} iconScale={5}
            title="독후감 & 책" titleSize={14} no="08"
            info={CARD_INFO.book}
            onPress={() => navigation.navigate('BookReview')}
          />
        </View>
        <View style={{ flex: 2 }}>
          <StageCard
            bg={t[3]} icon={ICONS.bulb} iconScale={4}
            title="흔한 꿀팁" titleSize={13} tag="꿀팁!" no="09"
            info={CARD_INFO.tip}
            onPress={() => navigation.navigate('HoneyTip')}
          />
        </View>
      </View>

    </View>
  );
}

// ── 스타일 ──

const SHADOW = Platform.select({
  ios: { shadowColor: PIX.ink, shadowOffset: { width: 5, height: 5 }, shadowOpacity: 1, shadowRadius: 0 },
  android: { elevation: 6 },
});

const styles = StyleSheet.create({
  grid: {
    gap: 26,
  },
  shelf: {
    flexDirection: 'row',
    gap: 9,
    minHeight: 160,
  },

  /* ── 스테이지 카드 ── */
  cardOuter: {
    flex: 1,
    borderWidth: 3,
    borderColor: PIX.ink,
    borderRadius: 0,
    ...SHADOW,
  },
  cardInner: {
    flex: 1,
    overflow: 'hidden',
    position: 'relative',
  },

  // 좌상단 번호
  cardNo: {
    position: 'absolute',
    top: 0,
    left: 0,
    backgroundColor: PIX.ink,
    paddingHorizontal: 6,
    paddingVertical: 2,
    zIndex: 3,
  },
  cardNoText: {
    fontFamily: FONT.pixEN,
    fontSize: 9,
    color: PIX.cloud,
  },

  // 우상단 태그
  cardTag: {
    position: 'absolute',
    top: 6,
    right: 6,
    backgroundColor: PIX.coin,
    borderWidth: 2,
    borderColor: PIX.ink,
    borderRadius: 0,
    paddingHorizontal: 6,
    paddingVertical: 2,
    zIndex: 3,
    ...Platform.select({
      ios: { shadowColor: PIX.ink, shadowOffset: { width: 2, height: 2 }, shadowOpacity: 1, shadowRadius: 0 },
      android: { elevation: 3 },
    }),
  },
  cardTagText: {
    fontFamily: FONT.pixKR,
    fontSize: 11,
    color: PIX.ink,
  },

  // 중앙 아이콘
  cardIconWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 20,
    paddingBottom: 50,
  },

  // 하단 밴드
  cardBand: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: PIX.band,
    paddingHorizontal: 10,
    paddingVertical: 8,
    gap: 2,
  },
  cardTitle: {
    fontFamily: FONT.pixKR,
    color: PIX.cloud,
    ...Platform.select({
      ios: { textShadowColor: 'rgba(0,0,0,0.55)', textShadowOffset: { width: 2, height: 2 }, textShadowRadius: 0 },
      android: { textShadowColor: 'rgba(0,0,0,0.55)', textShadowOffset: { width: 2, height: 2 }, textShadowRadius: 1 },
    }),
  },
  cardInfo: {
    fontFamily: FONT.pixKR,
    fontSize: 11,
    color: 'rgba(255,255,255,0.7)',
  },

  // SOON 오버레이
  soonOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(20,36,59,0.35)',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 5,
  },
  soonBadge: {
    backgroundColor: PIX.coin,
    borderWidth: 3,
    borderColor: PIX.ink,
    borderRadius: 0,
    paddingHorizontal: 14,
    paddingVertical: 6,
    ...Platform.select({
      ios: { shadowColor: PIX.ink, shadowOffset: { width: 3, height: 3 }, shadowOpacity: 1, shadowRadius: 0 },
      android: { elevation: 5 },
    }),
  },
  soonText: {
    fontFamily: FONT.pixEN,
    fontSize: 14,
    color: PIX.ink,
    letterSpacing: 2,
  },

  /* ── 광고 (HTML 디자인 기반 — 흰 배경 · 코인 아이콘 · h=96) ── */
  adOuter: {
    flex: 1,
    height: 96,
    borderWidth: 3,
    borderColor: PIX.ink,
    borderRadius: 0,
    ...Platform.select({
      ios: { shadowColor: PIX.ink, shadowOffset: { width: 4, height: 4 }, shadowOpacity: 1, shadowRadius: 0 },
      android: { elevation: 4 },
    }),
  },
  adOuterWide: {
    height: 96,
  },
  adInner: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    paddingHorizontal: 10,
  },
  adBadge: {
    position: 'absolute',
    top: 5,
    left: 6,
    backgroundColor: PIX.coin,
    borderWidth: 2,
    borderColor: PIX.ink,
    borderRadius: 0,
    paddingHorizontal: 5,
    paddingVertical: 0,
    zIndex: 2,
  },
  adBadgeText: {
    fontFamily: FONT.pixEN,
    fontSize: 9,
    color: PIX.ink,
  },
  adTextWrap: {
    flex: 1,
  },
  adLabel: {
    fontFamily: FONT.pixKR,
    fontSize: 12,
    color: PIX.ink,
  },
  adSub: {
    fontFamily: FONT.pixKR,
    fontSize: 9.5,
    color: PIX.ink,
    opacity: 0.6,
    marginTop: 2,
  },
});
