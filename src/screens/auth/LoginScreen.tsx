import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, KeyboardAvoidingView, Platform,
  ActivityIndicator, ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import AnimatedBackground from '../../components/AnimatedBackground';
import { PixBox } from '../../components/pixel';
import { supabase } from '../../services/supabase';
import { AuthStackParamList } from '../../navigation/types';
import { PIX, FONT } from '../../theme/arcade';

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
      <AnimatedBackground bgColor="transparent" />
      <SafeAreaView style={s.safe} edges={['top', 'bottom']}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={s.kav}
        >
          <ScrollView
            contentContainerStyle={s.scroll}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {/* ── 로고 ── */}
            <View style={s.logoWrap}>
              <Text style={s.logoText}>MAKA</Text>
              <Text style={s.logoSub}>마카에 오신 걸 환영해요!</Text>
            </View>

            {/* ── 로그인 카드 ── */}
            <PixBox deep bg="rgba(255,255,255,0.92)" style={s.card}>
              <Text style={s.cardTitle}>로그인</Text>

              {!!error && (
                <View style={s.errorBox}>
                  <Text style={s.errorText}>{error}</Text>
                </View>
              )}

              <View style={s.inputWrap}>
                <TextInput
                  style={s.input}
                  placeholder="이메일"
                  placeholderTextColor="#999"
                  value={email}
                  onChangeText={t => { setEmail(t); setError(''); }}
                  autoCapitalize="none"
                  keyboardType="email-address"
                  returnKeyType="next"
                />
              </View>
              <View style={s.inputWrap}>
                <TextInput
                  style={s.input}
                  placeholder="비밀번호"
                  placeholderTextColor="#999"
                  value={password}
                  onChangeText={t => { setPassword(t); setError(''); }}
                  secureTextEntry
                  returnKeyType="done"
                  onSubmitEditing={handleLogin}
                />
              </View>

              {/* 로그인 버튼 */}
              <TouchableOpacity
                style={[s.btn, loading && s.btnDisabled]}
                onPress={handleLogin}
                disabled={loading}
                activeOpacity={0.85}
              >
                {loading
                  ? <ActivityIndicator color="#fff" />
                  : <Text style={s.btnText}>로그인</Text>
                }
              </TouchableOpacity>

              <View style={s.divider} />

              <TouchableOpacity onPress={() => navigation.navigate('SignUp')}>
                <Text style={s.linkText}>
                  계정이 없으신가요?{'  '}
                  <Text style={s.linkBold}>회원가입</Text>
                </Text>
              </TouchableOpacity>
            </PixBox>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: PIX.skyBot },
  safe: { flex: 1, backgroundColor: 'transparent' },
  kav: { flex: 1 },
  scroll: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 24,
    paddingVertical: 40,
  },

  /* 로고 */
  logoWrap: { alignItems: 'center', marginBottom: 28 },
  logoText: {
    fontFamily: FONT.pixEN,
    fontSize: 56,
    color: PIX.ink,
    letterSpacing: 6,
    textShadowColor: 'rgba(0,0,0,0.18)',
    textShadowOffset: { width: 3, height: 3 },
    textShadowRadius: 0,
  },
  logoSub: {
    fontFamily: FONT.pixKR,
    fontSize: 14,
    color: PIX.ink,
    marginTop: 6,
    opacity: 0.7,
  },

  /* 카드 */
  card: { padding: 22, gap: 14 },
  cardTitle: {
    fontFamily: FONT.pixKR,
    fontSize: 18,
    color: PIX.ink,
    marginBottom: 2,
  },

  /* 에러 */
  errorBox: {
    backgroundColor: 'rgba(229,83,60,0.1)',
    borderWidth: 2,
    borderColor: PIX.accent,
    padding: 10,
  },
  errorText: {
    fontFamily: FONT.pixKR,
    fontSize: 13,
    color: PIX.accent,
    lineHeight: 19,
  },

  /* 입력 필드 */
  inputWrap: {
    borderWidth: 3,
    borderColor: PIX.ink,
    backgroundColor: '#fff',
  },
  input: {
    height: 46,
    paddingHorizontal: 14,
    fontFamily: FONT.pixKR,
    fontSize: 14,
    color: PIX.ink,
  },

  /* 버튼 */
  btn: {
    height: 50,
    backgroundColor: PIX.accent,
    borderWidth: 3,
    borderColor: PIX.ink,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
    ...Platform.select({
      ios: { shadowColor: PIX.ink, shadowOffset: { width: 4, height: 4 }, shadowOpacity: 1, shadowRadius: 0 },
      android: { elevation: 6 },
    }),
  },
  btnDisabled: { opacity: 0.6 },
  btnText: {
    fontFamily: FONT.pixKR,
    fontSize: 16,
    color: '#fff',
    letterSpacing: 2,
  },

  /* 하단 */
  divider: {
    height: 2,
    backgroundColor: 'rgba(20,36,59,0.1)',
    marginVertical: 2,
  },
  linkText: {
    textAlign: 'center',
    fontFamily: FONT.pixKR,
    fontSize: 13,
    color: PIX.ink,
    opacity: 0.7,
  },
  linkBold: {
    color: PIX.accent,
    opacity: 1,
  },
});
