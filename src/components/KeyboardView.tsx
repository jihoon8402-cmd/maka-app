// 키보드가 올라오면 화면을 그만큼 줄여서 입력칸이 가려지지 않게 해요.
// 안드로이드는 화면 끝까지 그리는 설정(edge-to-edge) 때문에 기본 동작이 안 먹어서, 키보드 높이를 직접 재서 아래 여백으로 넣어요.
import React, { forwardRef, useEffect, useState } from 'react';
import { Keyboard, KeyboardAvoidingView, Platform, ScrollView, ScrollViewProps, StyleProp, View, ViewStyle } from 'react-native';

export function useKeyboardHeight() {
  const [h, setH] = useState(0);
  useEffect(() => {
    const show = Keyboard.addListener(Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow', e => setH(e.endCoordinates.height));
    const hide = Keyboard.addListener(Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide', () => setH(0));
    return () => { show.remove(); hide.remove(); };
  }, []);
  return h;
}

export function KeyboardView({ style, children }: { style?: StyleProp<ViewStyle>; children: React.ReactNode }) {
  const kb = useKeyboardHeight();
  if (Platform.OS === 'ios') return <KeyboardAvoidingView behavior="padding" style={style}>{children}</KeyboardAvoidingView>;
  return <View style={[style, { paddingBottom: kb }]}>{children}</View>;
}

/** 세로 스크롤 화면용: 키보드만큼 줄어든 공간 안에서 스크롤돼요. 가로 스크롤은 그대로 */
export const KeyboardScrollView = forwardRef<ScrollView, ScrollViewProps>((props, ref) => {
  if (props.horizontal) return <ScrollView ref={ref} {...props} />;
  return (
    <KeyboardView style={{ flex: 1 }}>
      <ScrollView ref={ref} keyboardShouldPersistTaps="handled" {...props} />
    </KeyboardView>
  );
});
