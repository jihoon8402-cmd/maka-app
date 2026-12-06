import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Image } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { MainStackParamList } from '../navigation/types';
import AnimatedBackground from '../components/AnimatedBackground';
import { MK, FONT, SHADOW } from '../theme/arcade';
import { MASCOT } from '../theme/mascot';

// 아직 만들지 않은 카드용 "준비 중" 화면 (퀴즈, 오늘의 한 줄, 밸런스·토론 등)
export default function ComingSoonScreen() {
  const navigation = useNavigation();
  const route = useRoute<RouteProp<MainStackParamList, 'ComingSoon'>>();
  const title = route.params?.title ?? '준비 중';
  return (
    <View style={{ flex: 1 }}>
      <AnimatedBackground />
      <SafeAreaView style={{ flex: 1 }} edges={['top', 'bottom']}>
        <View style={st.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={st.back} accessibilityLabel="뒤로">
            <Text style={st.backIcon}>‹</Text>
          </TouchableOpacity>
          <Text style={st.title}>{title}</Text>
        </View>
        <View style={st.center}>
          <View style={st.card}>
            <Image source={MASCOT.quiz} style={st.img} resizeMode="contain" />
            <Text style={st.big}>열심히 만들고 있어요!</Text>
            <Text style={st.small}>조금만 기다려 주세요. 곧 열려요.</Text>
          </View>
        </View>
      </SafeAreaView>
    </View>
  );
}

const st = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12, paddingVertical: 10, backgroundColor: 'rgba(255,255,255,0.85)' },
  back: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#F1EEFF', alignItems: 'center', justifyContent: 'center' },
  backIcon: { fontSize: 28, lineHeight: 30, color: MK.primary, marginTop: -2 },
  title: { fontFamily: FONT.kr, fontSize: 20, color: MK.ink },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  card: { width: '100%', alignItems: 'center', gap: 8, padding: 28, borderRadius: 24, backgroundColor: '#fff', ...SHADOW },
  img: { width: 140, height: 130 },
  big: { fontFamily: FONT.kr, fontSize: 20, color: MK.ink },
  small: { fontSize: 13, color: MK.sub },
});
