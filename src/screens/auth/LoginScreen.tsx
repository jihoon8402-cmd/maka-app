import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, Platform,
  ActivityIndicator, ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { StatusBar } from 'expo-status-bar';
import Svg, { Path, Rect, Circle } from 'react-native-svg';
import { supabase } from '../../services/supabase';
import { AuthStackParamList } from '../../navigation/types';
import { MK, FONT, SHADOW } from '../../theme/arcade';
import { KeyboardView, useKeyboardHeight } from '../../components/KeyboardView';

type Nav = StackNavigationProp<AuthStackParamList, 'Login'>;

function toKoreanError(msg: string): string {
  if (msg.includes('Invalid login credentials')) return '이메일 또는 비밀번호가 올바르지 않습니다.';
  if (msg.includes('Email not confirmed')) return '이메일 인증을 완료해주세요.';
  if (msg.includes('Too many requests')) return '잠시 후 다시 시도해주세요.';
  return msg;
}

export default function LoginScreen() {
  const scrollRef = React.useRef<ScrollView>(null);
  const kbH = useKeyboardHeight();
  React.useEffect(() => { if (kbH > 0) setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 50); }, [kbH]);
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
      <StatusBar style="light" />
      <KeyboardView style={{ flex: 1 }}>
        <ScrollView ref={scrollRef} contentContainerStyle={{ flexGrow: 1 }} keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false} bounces={false}>

          {/* ── 위: 로고 + 소개 (진한 보라) ── */}
          <SafeAreaView edges={['top']} style={s.top}>
            <Text style={s.kicker}>ONLY FOR US</Text>
            <Text style={s.logo}>MAKA</Text>
            <View style={s.bar} />
            <Text style={s.lead}>오늘 뭐 재밌는 일 있었어?</Text>
            <Text style={s.leadSub}>만화 · 게임 소식 · 밸런스 게임까지,{'\n'}우리끼리 보는 소식 마카</Text>
          </SafeAreaView>

          {/* ── 아래: 흰 로그인 시트 ── */}
          <SafeAreaView edges={['bottom']} style={s.sheet}>
            {!!error && <View style={s.errorBox}><Text style={s.errorText}>{error}</Text></View>}

            <Text style={s.label}>이메일</Text>
            <View style={s.field}>
              <TextInput style={s.input} placeholder="example@email.com" placeholderTextColor="#A9A4C2"
                value={email} onChangeText={t => { setEmail(t); setError(''); }}
                autoCapitalize="none" keyboardType="email-address" returnKeyType="next"
                autoComplete="email" textContentType="username" importantForAutofill="yes" />
            </View>

            <Text style={s.label}>비밀번호</Text>
            <View style={s.field}>
              <TextInput style={s.input} placeholder="비밀번호 입력" placeholderTextColor="#A9A4C2"
                value={password} onChangeText={t => { setPassword(t); setError(''); }}
                secureTextEntry={!showPw} returnKeyType="done" onSubmitEditing={handleLogin}
                autoComplete="password" textContentType="password" importantForAutofill="yes" />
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
      </KeyboardView>
    </View>
  );
}

export const AUTH_PURPLE = '#2E2660';

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: AUTH_PURPLE },

  top: { flex: 1, minHeight: 360, justifyContent: 'center', paddingHorizontal: 30, paddingVertical: 28 },
  kicker: { fontSize: 13, fontWeight: '800', letterSpacing: 3, color: '#FFB3C4' },
  logo: { fontFamily: FONT.en, fontSize: 74, letterSpacing: 4, color: '#FFFFFF', lineHeight: 82, marginTop: 6 },
  bar: { width: 48, height: 4, borderRadius: 2, backgroundColor: MK.pink, marginTop: 18, marginBottom: 16 },
  lead: { fontSize: 18, fontWeight: '800', color: '#FFFFFF', lineHeight: 27 },
  leadSub: { fontSize: 16, fontWeight: '600', color: 'rgba(255,255,255,0.65)', lineHeight: 25, marginTop: 2 },

  sheet: { backgroundColor: '#FFFFFF', borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingHorizontal: 24, paddingTop: 26 },
  errorBox: { backgroundColor: '#FFF0F2', borderRadius: 12, padding: 12, marginBottom: 14 },
  errorText: { fontSize: 13.5, fontWeight: '600', color: MK.danger, lineHeight: 19 },

  label: { fontSize: 13, fontWeight: '700', color: MK.sub, marginBottom: 6, marginLeft: 2 },
  field: { flexDirection: 'row', alignItems: 'center', height: 52, borderRadius: 14, backgroundColor: '#F4F2FA', paddingLeft: 16, paddingRight: 4, marginBottom: 14 },
  input: { flex: 1, height: '100%', fontSize: 16, color: MK.ink },
  eye: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },

  btn: { height: 54, borderRadius: 14, backgroundColor: MK.primary, alignItems: 'center', justifyContent: 'center', marginTop: 6 },
  btnText: { fontSize: 17, fontWeight: '800', color: '#FFFFFF' },

  joinRow: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 6, marginTop: 18 },
  joinText: { fontSize: 14, color: MK.sub },
  joinLink: { fontSize: 14, fontWeight: '800', color: MK.primary, textDecorationLine: 'underline' },
  foot: { textAlign: 'center', fontSize: 12, color: '#A9A4C2', paddingTop: 14, paddingBottom: 16 },
});
