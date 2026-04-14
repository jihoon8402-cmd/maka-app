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
import { supabase } from '../../services/supabase';
import { AuthStackParamList } from '../../navigation/types';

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
  const navigation = useNavigation<Nav>();

  const [email, setEmail]                   = useState('');
  const [password, setPassword]             = useState('');
  const [passwordConfirm, setPasswordConfirm] = useState('');
  const [nickname, setNickname]             = useState('');
  const [birthday, setBirthday]             = useState('');
  const [loading, setLoading]               = useState(false);
  const [error, setError]                   = useState('');
  const [success, setSuccess]               = useState(false);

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

  // ── 회원가입 성공 화면 ──────────────────────────────────
  if (success) {
    return (
      <View style={styles.root}>
        <AnimatedBackground />
        <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
          <View style={styles.successWrap}>
            <Text style={styles.successEmoji}>✉️</Text>
            <Text style={styles.successTitle}>이메일을 확인해주세요!</Text>
            <Text style={styles.successDesc}>
              {email}로 인증 메일을 보냈어요.{'\n'}
              메일함을 확인하고 인증을 완료하면{'\n'}
              로그인할 수 있어요.
            </Text>
            <TouchableOpacity style={styles.btn} onPress={() => navigation.navigate('Login')} activeOpacity={0.85}>
              <Text style={styles.btnText}>로그인 화면으로</Text>
            </TouchableOpacity>
          </View>
        </SafeAreaView>
      </View>
    );
  }

  // ── 회원가입 폼 ──────────────────────────────────────────
  return (
    <View style={styles.root}>
      <AnimatedBackground />
      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.kav}
        >
          <ScrollView
            contentContainerStyle={styles.scroll}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.logoWrap}>
              <Text style={styles.logoText}>MAKA</Text>
              <Text style={styles.logoSub}>새 계정 만들기</Text>
            </View>

            <View style={styles.card}>
              <Text style={styles.cardTitle}>회원가입</Text>

              {!!error && <Text style={styles.errorText}>{error}</Text>}

              <TextInput
                style={styles.input}
                placeholder="이메일"
                placeholderTextColor="#aaa"
                value={email}
                onChangeText={t => { setEmail(t); setError(''); }}
                autoCapitalize="none"
                keyboardType="email-address"
                returnKeyType="next"
              />
              <TextInput
                style={styles.input}
                placeholder="비밀번호 (6자 이상)"
                placeholderTextColor="#aaa"
                value={password}
                onChangeText={t => { setPassword(t); setError(''); }}
                secureTextEntry
                returnKeyType="next"
              />
              <TextInput
                style={styles.input}
                placeholder="비밀번호 확인"
                placeholderTextColor="#aaa"
                value={passwordConfirm}
                onChangeText={t => { setPasswordConfirm(t); setError(''); }}
                secureTextEntry
                returnKeyType="next"
              />
              <TextInput
                style={styles.input}
                placeholder="닉네임"
                placeholderTextColor="#aaa"
                value={nickname}
                onChangeText={t => { setNickname(t); setError(''); }}
                returnKeyType="next"
                maxLength={12}
              />

              {/* 생년월일 자동 포맷 입력 */}
              <View>
                <TextInput
                  style={styles.input}
                  placeholder="생년월일  ·  20000115 입력 시 자동 포맷"
                  placeholderTextColor="#aaa"
                  value={birthday}
                  onChangeText={onBirthdayChange}
                  keyboardType="number-pad"
                  returnKeyType="done"
                  maxLength={10}
                />
                <Text style={styles.inputHint}>
                  숫자만 입력하면 자동으로 YYYY-MM-DD 형식으로 변환돼요 · 만 14세 이상만 가입 가능
                </Text>
              </View>

              <TouchableOpacity
                style={[styles.btn, loading && styles.btnDisabled]}
                onPress={handleSignUp}
                disabled={loading}
                activeOpacity={0.85}
              >
                {loading
                  ? <ActivityIndicator color="#fff" />
                  : <Text style={styles.btnText}>회원가입</Text>
                }
              </TouchableOpacity>

              <View style={styles.divider} />

              <TouchableOpacity onPress={() => navigation.navigate('Login')}>
                <Text style={styles.linkText}>
                  이미 계정이 있으신가요?{'  '}
                  <Text style={styles.linkBold}>로그인</Text>
                </Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#e0fdf4' },
  safe: { flex: 1, backgroundColor: 'transparent' },
  kav: { flex: 1 },
  scroll: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 24,
    paddingVertical: 40,
  },
  logoWrap: { alignItems: 'center', marginBottom: 32 },
  logoText: {
    fontSize: 48,
    fontWeight: '900',
    fontStyle: 'italic',
    color: '#000',
    letterSpacing: 4,
  },
  logoSub: {
    fontSize: 13,
    fontWeight: '600',
    color: '#555',
    marginTop: 4,
  },
  card: {
    backgroundColor: 'rgba(255,255,255,0.92)',
    borderRadius: 12,
    borderWidth: 2.5,
    borderColor: '#000',
    padding: 24,
    shadowColor: '#000',
    shadowOffset: { width: 4, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 6,
    gap: 12,
  },
  cardTitle: {
    fontSize: 20,
    fontWeight: '900',
    color: '#000',
    letterSpacing: 1,
    marginBottom: 4,
  },
  errorText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#ff2d55',
    backgroundColor: 'rgba(255,45,85,0.08)',
    borderRadius: 6,
    padding: 10,
    lineHeight: 18,
  },
  input: {
    height: 48,
    borderWidth: 2,
    borderColor: '#000',
    borderRadius: 8,
    paddingHorizontal: 14,
    fontSize: 14,
    fontWeight: '600',
    color: '#000',
    backgroundColor: '#fff',
  },
  inputHint: {
    fontSize: 10,
    color: '#888',
    fontWeight: '600',
    marginTop: 4,
    marginLeft: 4,
    lineHeight: 15,
  },
  btn: {
    height: 50,
    backgroundColor: '#ff2d55',
    borderRadius: 8,
    borderWidth: 2.5,
    borderColor: '#000',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 4,
    marginTop: 4,
  },
  btnDisabled: { opacity: 0.6 },
  btnText: {
    fontSize: 15,
    fontWeight: '900',
    color: '#fff',
    letterSpacing: 1,
  },
  divider: {
    height: 1.5,
    backgroundColor: 'rgba(0,0,0,0.1)',
    marginVertical: 4,
  },
  linkText: {
    textAlign: 'center',
    fontSize: 13,
    color: '#555',
    fontWeight: '600',
  },
  linkBold: {
    color: '#ff2d55',
    fontWeight: '900',
  },
  successWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
    gap: 16,
  },
  successEmoji: { fontSize: 64 },
  successTitle: {
    fontSize: 22,
    fontWeight: '900',
    color: '#000',
    letterSpacing: 0.5,
  },
  successDesc: {
    fontSize: 14,
    color: '#555',
    fontWeight: '600',
    textAlign: 'center',
    lineHeight: 22,
  },
});
