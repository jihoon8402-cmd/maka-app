import React, { useEffect, useRef } from 'react';
import { Animated, Dimensions, Easing, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { PIX, FONT } from '../theme/arcade';

const { width: W, height: H } = Dimensions.get('window');

// ═══════════════════════════════════════════════════════════
// MAKA 대각선 흐르는 마퀴 배경 (HTML PixBgMarquee 재현)
// 격자형으로 "MAKA" 텍스트를 체커보드 배치 → 24도 회전 → 대각선 이동 루프
// ═══════════════════════════════════════════════════════════

const CELL_W = 200;
const CELL_H = 100;
const COLS   = 8;
const ROWS   = 24;
const BG_OPACITY = 0.16;
const ANIM_DURATION = 36000; // 36초 1사이클

// 셀 좌표를 미리 계산 (체커보드 패턴: (col+row)%2 === 0 인 셀만)
const CELLS: { left: number; top: number }[] = [];
for (let r = 0; r < ROWS; r++) {
  for (let c = 0; c < COLS; c++) {
    if ((c + r) % 2 === 0) {
      CELLS.push({ left: c * CELL_W, top: r * CELL_H });
    }
  }
}

function PixBgMarquee() {
  const anim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.timing(anim, {
        toValue: 1,
        duration: ANIM_DURATION,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
    );
    loop.start();
    return () => loop.stop();
  }, []);

  // 1 사이클에 한 셀분(CELL_W, CELL_H)만큼 이동 → 패턴 반복으로 끊김 없음
  const translateX = anim.interpolate({ inputRange: [0, 1], outputRange: [0, CELL_W] });
  const translateY = anim.interpolate({ inputRange: [0, 1], outputRange: [0, CELL_H] });

  return (
    <View style={styles.marqueeClip} pointerEvents="none">
      <Animated.View
        style={[
          styles.marqueeGrid,
          {
            width: COLS * CELL_W,
            height: ROWS * CELL_H,
            opacity: BG_OPACITY,
            transform: [
              { translateX: -W * 0.6 },
              { translateY: -H * 0.6 },
              { rotate: '24deg' },
              { translateX },
              { translateY },
            ],
          },
        ]}
      >
        {CELLS.map((pos, i) => (
          <Text
            key={i}
            style={[
              styles.makaText,
              { left: pos.left, top: pos.top, width: CELL_W, lineHeight: CELL_H },
            ]}
          >
            MAKA
          </Text>
        ))}
      </Animated.View>
    </View>
  );
}

// ═══════════════════════════════════════════════════════════
// 메인
// ═══════════════════════════════════════════════════════════

interface Props { bgColor?: string; textColor?: string }

export default function AnimatedBackground(_props: Props) {
  return (
    <View style={styles.bg}>
      {/* L1: 하늘 그라데이션 */}
      <LinearGradient colors={[PIX.skyTop, PIX.skyBot]} style={StyleSheet.absoluteFillObject} />

      {/* L2: MAKA 대각선 흐르는 마퀴 */}
      <PixBgMarquee />
    </View>
  );
}

const styles = StyleSheet.create({
  bg: {
    ...StyleSheet.absoluteFillObject,
    overflow: 'hidden',
  },
  marqueeClip: {
    ...StyleSheet.absoluteFillObject,
    overflow: 'hidden',
  },
  marqueeGrid: {
    position: 'absolute',
  },
  makaText: {
    position: 'absolute',
    fontFamily: FONT.pixEN,
    fontSize: 34,
    color: PIX.ink,
    textAlign: 'center',
  },
});
