import React from 'react';
import { View, ViewStyle } from 'react-native';
import { SHADOW } from '../../theme/arcade';

interface Props {
  children: React.ReactNode;
  deep?: boolean;
  bg?: string;
  style?: ViewStyle;
}

// (이름은 예전 그대로) 둥근 흰 카드 + 부드러운 그림자 — 로그인·회원가입에서 사용
export default function PixBox({ children, bg, style }: Props) {
  return (
    <View style={[{ backgroundColor: bg ?? '#FFFFFF', borderRadius: 24, ...SHADOW }, style]}>
      {children}
    </View>
  );
}
