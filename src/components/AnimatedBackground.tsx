import React, { useEffect, useRef } from 'react';
import { Animated, Dimensions, Easing, StyleSheet, Text, View } from 'react-native';
import { MK, FONT } from '../theme/arcade';

const { width: W, height: H } = Dimensions.get('window');

// ═══════════════════════════════════════════════════════════
// MAKA 배경: 왼쪽 위 → 오른쪽 아래로 기울어진 줄에
// 둥근 "MAKA" 글씨가 오른쪽 아래 방향으로 천천히 흘러가요.
// ═══════════════════════════════════════════════════════════

const WORD = 'MAKA · ';
const REPEAT = 8;
const ROW_GAP = 104;          // 줄 간격
const ROWS = Math.ceil((W + H) / ROW_GAP) + 4;
const SHIFT = 200;            // 한 사이클 이동 거리 (글자 한 묶음 폭쯤)
const OPACITY = 0.27;         // 진하기 (높일수록 진함)
const DURATION = 14000;       // 한 사이클 14초

// soft: 게시판 목록 화면용 — 흰 바탕 위에 아주 흐리게 (읽기·쓰기 화면엔 넣지 않음)
export default function AnimatedBackground({ soft }: { bgColor?: string; textColor?: string; soft?: boolean }) {
  const anim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.timing(anim, { toValue: 1, duration: DURATION, easing: Easing.linear, useNativeDriver: true }),
    );
    loop.start();
    return () => loop.stop();
  }, []);

  const tx = anim.interpolate({ inputRange: [0, 1], outputRange: [-SHIFT, 0] });
  const line = WORD.repeat(REPEAT);

  return (
    <View style={styles.bg} pointerEvents="none">
      <View style={[styles.rotator, { opacity: soft ? 0.08 : OPACITY }]}>
        {Array.from({ length: ROWS }).map((_, i) => (
          <Animated.Text
            key={i}
            numberOfLines={1}
            style={[
              styles.row,
              {
                color: MK.flow[i % 3],
                marginLeft: i % 2 === 0 ? 0 : 90,
                transform: [{ translateX: tx }],
              },
            ]}
          >
            {line}
          </Animated.Text>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bg: { ...StyleSheet.absoluteFillObject, backgroundColor: MK.bg, overflow: 'hidden' },
  rotator: {
    position: 'absolute',
    left: -W,
    top: -H * 0.5,
    width: W * 3,
    height: H * 2,
    transform: [{ rotate: '24deg' }],
    justifyContent: 'flex-start',
  },
  row: {
    fontFamily: FONT.en,
    fontSize: 54,
    letterSpacing: 4,
    height: ROW_GAP,
    lineHeight: ROW_GAP,
    width: W * 4,
  },
});
