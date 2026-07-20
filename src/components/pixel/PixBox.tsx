import React from 'react';
import { View, StyleSheet, ViewStyle, Platform } from 'react-native';
import { PIX } from '../../theme/arcade';

interface Props {
  children: React.ReactNode;
  deep?: boolean;
  bg?: string;
  style?: ViewStyle;
}

/**
 * 3px 잉크 테두리 + 하드 그림자 각진 박스.
 * deep=true 이면 그림자 5px.
 */
export default function PixBox({ children, deep, bg, style }: Props) {
  const shadow = deep ? 5 : 4;

  return (
    <View style={[
      styles.base,
      { backgroundColor: bg ?? PIX.cloud },
      Platform.OS === 'ios'
        ? { shadowColor: PIX.ink, shadowOffset: { width: shadow, height: shadow }, shadowOpacity: 1, shadowRadius: 0 }
        : { elevation: shadow + 2 },
      style,
    ]}>
      {/* 상단 내부 하이라이트 */}
      <View style={[styles.insetTop, deep && styles.insetTopDeep]} pointerEvents="none" />
      {/* 하단 내부 그림자 */}
      <View style={[styles.insetBottom, deep && styles.insetBottomDeep]} pointerEvents="none" />
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    borderWidth: 3,
    borderColor: PIX.ink,
    borderRadius: 0,
    overflow: 'hidden',
    position: 'relative',
  },
  insetTop: {
    position: 'absolute',
    top: 0, left: 0, right: 0,
    height: 3,
    backgroundColor: 'rgba(255,255,255,0.45)',
    zIndex: 1,
  },
  insetTopDeep: {
    backgroundColor: 'rgba(255,255,255,0.40)',
  },
  insetBottom: {
    position: 'absolute',
    bottom: 0, left: 0, right: 0,
    height: 4,
    backgroundColor: 'rgba(0,0,0,0.18)',
    zIndex: 1,
  },
  insetBottomDeep: {
    height: 5,
    backgroundColor: 'rgba(0,0,0,0.22)',
  },
});
