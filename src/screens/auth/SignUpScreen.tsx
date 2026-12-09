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
import { PixBox } from '../../components/pixel';
import { supabase } from '../../services/supabase';
import { AuthStackParamList } from '../../navigation/types';
import { PIX, FONT } from '../../theme/arcade';
import { KeyboardView } from '../../components/KeyboardView';

type Nav = StackNavigationProp<AuthStackParamList, 'SignUp'>;

/** 숫자만 추출 후 YYYY-MM-DD 형태로 자동 포맷 */
function formatBirthday(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 8);
  if (digits.length <= 4) return digits;
  if (digits.length <= 6) return `${digits.slice(0, 4)}-${digits.slice(4)}`;
  return `${digits.slice(0, 4)}-${digits.slice(4, 6)}-${digits.slice(6)}`;
}

function calculateAge(dateStr: string): number {
  const birth = new Date(dateStr);
  if (isNaN(birth.getTime())) return -1;
  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  const m = today.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) age--;
  return age;
}

function toKoreanError(msg: string): string {
  if (msg.includes('User already registered')) return '이미 사용 중인 이메일입니다.';
  if (msg.includes('Password should be at least')) return '비밀번호는 최소 6자 이상이어야 합니다.';
  if (msg.includes('Unable to validate email')) return '올바른 이메일 형식이 아닙니다.';
  if (msg.includes('signup_disabled')) return '현재 회원가입이 제한되어 있습니다.';
  return msg;
}

export default function SignUpScreen() {
  const scrollRef = React.useRef<ScrollView>(null);
  const navigation = useNavigation<Nav>();

  const [email, setEmail]                     = useState('');
  const [password, setPassword]               = useState('');
  const [passwordConfirm, setPasswordConfirm] = useState('');
  const [nickname, setNickname]               = useState('');
  const [birthday, setBirthday]               = useState('');
  const [loading, setLoading]                 = useState(false);
  const [error, setError]                     = useState('');
  const [success, setSuccess]                 = useState(false);

  function onBirthdayChange(text: string) {
    setError('');
    setBirthday(formatBirthday(text));
  }

  async function handleSignUp() {
    setError('');

    if (!email.trim() || !password || !passwordConfirm || !nickname.trim() || !birthday) {
      setError('모든 항목을 입력해주세요.');
      return;
    }
    if (password !== passwordConfirm) {
      setError('비밀번호가 일치하지 않습니다.');
      return;
    }
    if (password.length < 6) {
      setError('비밀번호는 최소 6자 이상이어야 합니다.');
      return;
    }
    if (birthday.length < 10) {
      setError('생년월일을 완전히 입력해주세요. (예: 2000-01-15)');
      return;
    }

    const age = calculateAge(birthday);
    if (age < 0) {
      setError('올바른 생년월일을 입력해주세요.');
      return;
    }
    if (age < 14) {
      setError(
        '만 14세 미만은 법정대리인(보호자)의 동의가 필요합니다.\n' +
        '보호자와 함께 가입해주세요. (정보통신망법 제31조)',
      );
      return;
    }

    setLoading(true);
    const { error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        data: { nickname: nickname.trim(), birth_date: birthday },
      },
    });

    if (error) setError(toKoreanError(error.message));
    else setSuccess(true);
    setLoading(false);
  }

  // ── 회원가입 성공 화면 ──
  if (success) {
    return (
      <View style={s.root}>
        <StatusBar style="light" />
        <SafeAreaView style={s.safe} edges={['top', 'bottom']}>
          <View style={s.successWrap}>
            <PixBox deep bg="rgba(255,255,255,0.94)" style={s.successCard}>
              <Text style={s.successIcon}>메일함 확인!</Text>
              <Text style={s.successTitle}>이메일을 확인해주세요!</Text>
              <Text style={s.successDesc}>
                {email}로 인증 메일을 보냈어요.{'\n'}
                메일함을 확인하고 인증을 완료하면{'\n'}
                로그인할 수 있어요.
              </Text>
              <TouchableOpacity style={s.btn} onPress={() => navigation.navigate('Login')} activeOpacity={0.85}>
                <Text style={s.btnText}>로그인 화면으로</Text>
              </TouchableOpacity>
            </PixBox>
          </View>
        </SafeAreaView>
      </View>
    );
  }

  // ── 회원가입 폼 ──
  return (
    <View style={s.root}>
      <StatusBar style="light" />
      <SafeAreaView style={s.safe} edges={['top', 'bottom']}>
        <KeyboardView
          style={s.kav}
        >
          <ScrollView ref={scrollRef}
            contentContainerStyle={s.scroll}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {/* ── 로고 ── */}
            <View style={s.logoWrap}>
              <Text style={s.logoText}>MAKA</Text>
              <Text style={s.logoSub}>새 계정 만들기</Text>
            </View>

            {/* ── 폼 카드 ── */}
            <PixBox deep bg="rgba(255,255,255,0.92)" style={s.card}>
              <Text style={s.cardTitle}>회원가입</Text>

              {!!error && (
                <View style={s.errorBox}>
                  <Text style={s.errorText}>{error}</Text>
                </View>
              )}

              <View style={s.inputWrap}>
                <TextInput
                  style={s.input}
                  placeholder="이메일"
                  placeholderTextColor="#8A84A8"
                  value={email}
                  onChangeText={t => { setEmail(t); setError(''); }}
                  autoCapitalize="none"
                  keyboardType="email-address"
                  autoComplete="email" textContentType="username"
                  returnKeyType="next"
                />
              </View>
              <View style={s.inputWrap}>
                <TextInput
                  style={s.input}
                  placeholder="비밀번호 (6자 이상)"
                  placeholderTextColor="#8A84A8"
                  value={password}
                  autoComplete="new-password" textContentType="newPassword"
                  onChangeText={t => { setPassword(t); setError(''); }}
                  secureTextEntry
                  returnKeyType="next"
                />
              </View>
              <View style={s.inputWrap}>
                <TextInput
                  style={s.input}
                  placeholder="비밀번호 확인"
                  placeholderTextColor="#8A84A8"
                  value={passwordConfirm}
                  autoComplete="new-password" textContentType="newPassword"
                  onChangeText={t => { setPasswordConfirm(t); setError(''); }}
                  secureTextEntry
                  returnKeyType="next"
                />
              </View>
              <View style={s.inputWrap}>
                <TextInput
                  style={s.input}
                  placeholder="닉네임 (실명·학교 이름은 쓰지 마세요)"
                  placeholderTextColor="#8A84A8"
                  value={nickname}
                  onChangeText={t => { setNickname(t); setError(''); }}
                  returnKeyType="next"
                  maxLength={12}
                />
              </View>

              {/* 생년월일 */}
              <View>
                <View style={s.inputWrap}>
                  <TextInput
                    style={s.input}
                    placeholder="생년월일  ·  20000115"
                    placeholderTextColor="#8A84A8"
                    value={birthday}
                    onChangeText={onBirthdayChange}
                    keyboardType="number-pad"
                    returnKeyType="done"
                    maxLength={10}
                  />
                </View>
                <Text style={s.inputHint}>
                  숫자 8자리만 쓰면 돼요 · 만 14세 이상만 가입할 수 있어요
                </Text>
              </View>

              {/* 가입 버튼 */}
              <TouchableOpacity
                style={[s.btn, loading && s.btnDisabled]}
                onPress={handleSignUp}
                disabled={loading}
                activeOpacity={0.85}
              >
                {loading
                  ? <ActivityIndicator color="#fff" />
                  : <Text style={s.btnText}>회원가입</Text>
                }
              </TouchableOpacity>

              <View style={s.divider} />

              <TouchableOpacity onPress={() => navigation.navigate('Login')}>
                <Text style={s.linkText}>
                  이미 계정이 있으신가요?{'  '}
                  <Text style={s.linkBold}>로그인</Text>
                </Text>
              </TouchableOpacity>
            </PixBox>
          </ScrollView>
        </KeyboardView>
      </SafeAreaView>
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#2E2660' },
  safe: { flex: 1, backgroundColor: 'transparent' },
  kav: { flex: 1 },
  scroll: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 24,
    paddingVertical: 32,
  },

  /* 로고 */
  logoWrap: { alignItems: 'center', marginBottom: 24 },
  logoText: {
    fontFamily: FONT.pixEN,
    fontSize: 44,
    color: '#FFFFFF',
    letterSpacing: 4,
  },
  logoSub: {
    fontSize: 15,
    fontWeight: '700',
    color: 'rgba(255,255,255,0.7)',
    marginTop: 6,
  },

  /* 카드 */
  card: { padding: 22, gap: 12 },
  cardTitle: {
    fontFamily: FONT.pixKR,
    fontSize: 18,
    color: PIX.ink,
    marginBottom: 2,
  },

  /* 에러 */
  errorBox: {
    backgroundColor: '#FFF0F2',
    borderWidth: 1.5,
    borderColor: '#F7A8B5',
    borderRadius: 12,
    padding: 10,
  },
  errorText: {
    fontFamily: FONT.pixKR,
    fontSize: 13,
    color: PIX.red,
    lineHeight: 19,
  },

  /* 입력 필드 */
  inputWrap: {
    borderWidth: 1.5,
    borderColor: '#E4DFF5',
    borderRadius: 18,
    backgroundColor: '#FAF9FF',
  },
  input: {
    height: 54,
    paddingHorizontal: 16,
    fontSize: 16,
    color: PIX.ink,
  },
  inputHint: {
    fontFamily: FONT.pixKR,
    fontSize: 11,
    color: '#5E5780',
    marginTop: 5,
    marginLeft: 2,
    lineHeight: 16,
  },

  /* 버튼 */
  btn: {
    height: 56,
    backgroundColor: PIX.purple,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
    shadowColor: '#4B3F8C', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.25, shadowRadius: 8, elevation: 4,
  },
  btnDisabled: { opacity: 0.6 },
  btnText: {
    fontFamily: FONT.pixKR,
    fontSize: 18,
    color: '#fff',
  },

  /* 하단 */
  divider: {
    height: 1,
    backgroundColor: '#ECE8F7',
    marginVertical: 2,
  },
  linkText: {
    textAlign: 'center',
    fontSize: 13,
    color: PIX.ink,
    opacity: 0.7,
  },
  linkBold: {
    color: PIX.purple,
    opacity: 1,
  },

  /* 성공 화면 */
  successWrap: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 28,
  },
  successCard: {
    padding: 28,
    alignItems: 'center',
    gap: 14,
  },
  successIcon: { fontSize: 13, fontWeight: '800', letterSpacing: 2, color: '#FF6F91' },
  successTitle: {
    fontFamily: FONT.pixKR,
    fontSize: 18,
    color: PIX.ink,
  },
  successDesc: {
    fontFamily: FONT.pixKR,
    fontSize: 13,
    color: PIX.ink,
    opacity: 0.7,
    textAlign: 'center',
    lineHeight: 20,
  },
});
