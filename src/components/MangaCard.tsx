import React from 'react';
import { View, Text, StyleSheet, ViewStyle, ImageBackground } from 'react-native';

interface Props {
  title: string;
  emoji?: string;
  bgColor: string;
  bgImage?: string;
  sfxText?: string;
  style?: ViewStyle;
  emojiSize?: number;
  titleSize?: number;
}

export default function MangaCard({
  title, emoji, bgColor, bgImage, sfxText, style,
  emojiSize = 52,
  titleSize = 12,
}: Props) {
  const content = (
    <>
      {/* 배경 이모지 */}
      {!!emoji && (
        <View style={styles.bgArea}>
          <Text style={[styles.bgEmoji, { fontSize: emojiSize }]}>{emoji}</Text>
        </View>
      )}

      {/* 하단 오버레이 */}
      <View style={styles.overlay} />

      {/* 하단 텍스트 */}
      <View style={styles.bottom}>
        <Text style={[styles.title, { fontSize: titleSize }]} numberOfLines={2}>
          {title}
        </Text>
      </View>

      {/* 태그 — 우상단 */}
      {sfxText && (
        <View style={styles.sfx}>
          <Text style={styles.sfxText}>{sfxText}</Text>
        </View>
      )}
    </>
  );

  return (
    <View style={[styles.outer, style]}>
      {bgImage ? (
        <ImageBackground
          source={{ uri: bgImage }}
          resizeMode="cover"
          style={styles.inner}
          imageStyle={{ borderRadius: 7 }}
        >
          {content}
        </ImageBackground>
      ) : (
        <View style={[styles.inner, { backgroundColor: bgColor }]}>
          {content}
        </View>
      )}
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
    opacity: 0.9,
  },
  overlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 65,
    backgroundColor: 'rgba(0,0,0,0.4)',
  },
  bottom: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: 8,
  },
  title: {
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
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderWidth: 1.5,
    borderColor: '#000000',
  },
  sfxText: {
    fontSize: 10,
    fontWeight: '900',
    fontStyle: 'italic',
    color: '#000000',
  },
});
