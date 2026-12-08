// 앱 전체에서 쓰는 짧은 알림 (안드로이드 기본 팝업 대신)
// 사용법: import { toast } from '../components/Toast';  toast('고쳤어요');  toast('+5P 받았어요', 'point');
import React, { useEffect, useRef, useState } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

type Kind = 'ok' | 'point' | 'error';
type Item = { id: number; msg: string; kind: Kind };

let listener: ((t: Item) => void) | null = null;
let seq = 0;

export function toast(msg: string, kind: Kind = 'ok') {
  listener?.({ id: ++seq, msg, kind });
}

const COLOR: Record<Kind, { bg: string; dot: string }> = {
  ok: { bg: '#2D2550', dot: '#6FD3B0' },
  point: { bg: '#2D2550', dot: '#FFE08A' },
  error: { bg: '#5A1630', dot: '#FF8FA8' },
};

export function ToastHost() {
  const insets = useSafeAreaInsets();
  const [item, setItem] = useState<Item | null>(null);
  const anim = useRef(new Animated.Value(0)).current;
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    listener = t => {
      if (timer.current) clearTimeout(timer.current);
      setItem(t);
      anim.setValue(0);
      Animated.spring(anim, { toValue: 1, useNativeDriver: true, friction: 8, tension: 80 }).start();
      timer.current = setTimeout(() => {
        Animated.timing(anim, { toValue: 0, duration: 200, useNativeDriver: true }).start(() => setItem(null));
      }, 1800);
    };
    return () => { listener = null; if (timer.current) clearTimeout(timer.current); };
  }, [anim]);

  if (!item) return null;
  const c = COLOR[item.kind];
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { justifyContent: 'flex-end', alignItems: 'center', paddingBottom: insets.bottom + 96 }]}>
      <Animated.View
        style={[s.box, { backgroundColor: c.bg, opacity: anim, transform: [{ translateY: anim.interpolate({ inputRange: [0, 1], outputRange: [16, 0] }) }] }]}
      >
        <View style={[s.dot, { backgroundColor: c.dot }]} />
        <Text style={s.text}>{item.msg}</Text>
      </Animated.View>
    </View>
  );
}

const s = StyleSheet.create({
  box: {
    flexDirection: 'row', alignItems: 'center', gap: 10, maxWidth: '86%',
    paddingHorizontal: 20, paddingVertical: 14, borderRadius: 24,
    shadowColor: '#000', shadowOpacity: 0.18, shadowRadius: 12, shadowOffset: { width: 0, height: 4 }, elevation: 6,
  },
  dot: { width: 8, height: 8, borderRadius: 4 },
  text: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
});
