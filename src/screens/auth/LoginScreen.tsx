import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, KeyboardAvoidingView, Platform,
  ActivityIndicator, ScrollView, Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import Svg, { Path, Rect, Circle } from 'react-native-svg';
import { supabase } from '../../services/supabase';
import { AuthStackParamList } from '../../navigation/types';
import { MK, FONT, SHADOW } from '../../theme/arcade';
import { MASCOT } from '../../theme/mascot';

type Nav = StackNavigationProp<AuthStackParamList, 'Login'>;

function toKoreanError(msg: string): string {
  if (msg.includes('Invalid login credentials')) return '이메일 또는 비밀번호가 올바르지 않습니다.';
  if (msg.includes('Email not confirmed')) return '이메일 인증을 완료해주세요.';
  if (msg.includes('Too many requests')) return '잠시 후 다시 시도해주세요.';
  return msg;
}

export default function LoginScreen() {
  const navigation = useNavigation<Nav>();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showPw, setShowPw] = useState(false);

  async function handleLogin() {
    if (!email.trim() || !password) {
      setError('이메일과 비밀번호를 입력해주세요.');
      return;
    }
    setLoading(true);
    setError('');
    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (error) setError(toKoreanError(error.message));
    setLoading(false);
  }

  return (
    <View style={s.root}>
      <StatusBar style="dark" />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={{ flexGrow: 1 }} keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false} bounces={false}>

          {/* ── 위: 마스코트 그림 (화면 끝까지) ── */}
          <View style={s.hero}>
            {/* 그림을 오른쪽에 맞춰서 아이들이 잘리지 않게 */}
            <Image source={MASCOT.bannerToday} style={s.heroImg} resizeMode="cover" />
            <LinearGradient colors={['rgba(255,255,255,0)', '#FFFFFF']} style={s.fade} />
            <SafeAreaView edges={['top']} style={s.logoBar}>
              <Text style={s.logo}>MAKA</Text>
            </SafeAreaView>
          </View>

          {/* ── 아래: 로그인 시트 ── */}
          <SafeAreaView edges={['bottom']} style={s.sheet}>
            <Text style={s.title}>다시 만나서 반가워!</Text>
            <Text style={s.desc}>로그인하고 오늘의 마카 소식을 확인해 봐</Text>

            {!!error && <View style={s.errorBox}><Text style={s.errorText}>{error}</Text></View>}

            <Text style={s.label}>이메일</Text>
            <View style={s.field}>
              <TextInput style={s.input} placeholder="example@email.com" placeholderTextColor="#A9A4C2"
                value={email} onChangeText={t => { setEmail(t); setError(''); }}
                autoCapitalize="none" keyboardType="email-address" returnKeyType="next" />
            </View>

            <Text style={s.label}>비밀번호</Text>
            <View style={s.field}>
              <TextInput style={s.input} placeholder="비밀번호 입력" placeholderTextColor="#A9A4C2"
                value={password} onChangeText={t => { setPassword(t); setError(''); }}
                secureTextEntry={!showPw} returnKeyType="done" onSubmitEditing={handleLogin} />
              <TouchableOpacity onPress={() => setShowPw(v => !v)} style={s.eye}
                accessibilityLabel={showPw ? '비밀번호 숨기기' : '비밀번호 보기'}>
                <Svg width={20} height={20} viewBox="0 0 24 24">
                  <Path d="M2 12s3.6-6 10-6 10 6 10 6-3.6 6-10 6S2 12 2 12z" fill="none" stroke={showPw ? MK.primary : '#A9A4C2'} strokeWidth={2} />
                  <Circle cx={12} cy={12} r={2.6} fill="none" stroke={showPw ? MK.primary : '#A9A4C2'} strokeWidth={2} />
                </Svg>
              </TouchableOpacity>
            </View>

            <TouchableOpacity style={[s.btn, loading && { opacity: 0.6 }]} onPress={handleLogin} disabled={loading} activeOpacity={0.85}>
              {loading ? <ActivityIndicator color="#fff" /> : <Text style={s.btnText}>로그인</Text>}
            </TouchableOpacity>

            <View style={s.joinRow}>
              <Text style={s.joinText}>처음이야?</Text>
              <TouchableOpacity onPress={() => navigation.navigate('SignUp')} hitSlop={{ top: 12, bottom: 12, left: 8, right: 8 }}>
                <Text style={s.joinLink}>회원가입</Text>
              </TouchableOpacity>
            </View>

            <Text style={s.foot}>만 14세 이상만 가입할 수 있어요</Text>
          </SafeAreaView>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#FFFFFF' },

  hero: { height: 340, backgroundColor: '#BFE3FF' },
  heroImg: { position: 'absolute', top: 0, right: 0, height: 340, width: 340 * (1080 / 527) },
  fade: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 120 },
  logoBar: { paddingHorizontal: 24, paddingTop: 8 },
  logo: {
    fontFamily: FONT.en, fontSize: 30, letterSpacing: 3, color: '#FFFFFF',
    textShadowColor: 'rgba(40,30,90,0.25)', textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 6,
  },

  sheet: { flex: 1, marginTop: -28, paddingHorizontal: 26, paddingTop: 4, backgroundColor: '#FFFFFF' },
  title: { fontFamily: FONT.kr, fontSize: 27, color: MK.ink },
  desc: { fontSize: 14.5, color: MK.sub, marginTop: 6, marginBottom: 22 },

  errorBox: { backgroundColor: '#FFF0F2', borderRadius: 12, padding: 12, marginBottom: 14 },
  errorText: { fontSize: 13.5, fontWeight: '600', color: MK.danger, lineHeight: 19 },

  label: { fontSize: 13, fontWeight: '700', color: MK.sub, marginBottom: 6, marginLeft: 2 },
  field: { flexDirection: 'row', alignItems: 'center', height: 52, borderRadius: 14, backgroundColor: '#F4F2FA', paddingLeft: 16, paddingRight: 4, marginBottom: 14 },
  input: { flex: 1, height: '100%', fontSize: 16, color: MK.ink },
  eye: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },

  btn: { height: 54, borderRadius: 14, backgroundColor: MK.primary, alignItems: 'center', justifyContent: 'center', marginTop: 8 },
  btnText: { fontSize: 17, fontWeight: '800', color: '#FFFFFF' },

  joinRow: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 6, marginTop: 20 },
  joinText: { fontSize: 14, color: MK.sub },
  joinLink: { fontSize: 14, fontWeight: '800', color: MK.primary, textDecorationLine: 'underline' },
  foot: { textAlign: 'center', fontSize: 12, color: '#A9A4C2', marginTop: 'auto', paddingTop: 24, paddingBottom: 12 },
});
