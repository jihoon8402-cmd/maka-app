import React from 'react';
import { Text } from 'react-native';

// 본문의 **굵게** 표시를 진짜 굵은 글씨로 바꿔서 보여줘요 (별표는 안 보이게)
export function RichText({ text, style }: { text: string; style?: any }) {
  const parts = (text ?? '').split(/(\*\*[^*]+\*\*)/g);
  return (
    <Text style={style}>
      {parts.map((p, i) =>
        p.startsWith('**') && p.endsWith('**') && p.length > 4
          ? <Text key={i} style={{ fontWeight: '800' }}>{p.slice(2, -2)}</Text>
          : p,
      )}
    </Text>
  );
}
