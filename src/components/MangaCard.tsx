import React from 'react';
import { View, Text, StyleSheet, ViewStyle, ImageBackground } from 'react-native';

interface Props {
  num: number;
  title: string;
  emoji: string;
  bgColor: string;
  sfxText?: string;
  style?: ViewStyle;
}

export default function MangaCard({ num, title, emoji, bgColor, sfxText, style }: Props) {
  return (
    <View style={[styles.outer, style]}>
      <View style={[styles.inner, { backgroundColor: bgColor }]}>

        {/* 전체 배경 - 이모지 크게 중앙 배치 (나중에 Image로 교체) */}
        <View style={styles.bgArea}>
          <Text style={styles.bgEmoji}>{emoji}</Text>
        </View>

        {/* 하단 그라데이션 효과 (검정 오버레이) */}
        <View style={styles.overlay} />

        {/* 하단 텍스트 영역 */}
        <View style={styles.bottom}>
          <Text style={styles.title} numberOfLines={1}>{title}</Text>
        </View>

        {/* 효과음 뱃지 */}
        {sfxText && (
          <View style={styles.sfx}>
            <Text style={styles.sfxText}>{sfxText}</Text>
          </View>
        )}

        {/* 번호 뱃지 */}
        <View style={styles.numBadge}>
          <Text style={styles.numText}>{num}</Text>
        </View>

      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  outer: {
    flex: 1,
    borderRadius: 9,
    borderWidth: 2.5,
    borderColor: '#000000',
    shadowColor: '#000000',
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 4,
  },
  inner: {
    flex: 1,
    borderRadius: 7,
    overflow: 'hidden',
    minHeight: 120,
  },
  bgArea: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bgEmoji: {
    fontSize: 52,
    opacity: 0.9,
  },
  overlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 60,
    backgroundColor: 'rgba(0,0,0,0.55)',
  },
  bottom: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: 8,
  },
  title: {
    fontSize: 12,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: 0.3,
    textShadowColor: 'rgba(0,0,0,0.8)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 3,
  },
  sfx: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: '#FFE600',
    paddingHorizontal: 5,
    paddingVertical: 2,
    borderWidth: 1.5,
    borderColor: '#000000',
  },
  sfxText: {
    fontSize: 10,
    fontWeight: '900',
    fontStyle: 'italic',
    color: '#000000',
  },
  numBadge: {
    position: 'absolute',
    top: 8,
    left: 8,
    backgroundColor: 'rgba(0,0,0,0.5)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  numText: {
    fontSize: 10,
    fontWeight: '900',
    color: '#FFFFFF',
  },
});
