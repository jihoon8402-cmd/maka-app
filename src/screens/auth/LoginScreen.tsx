import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, KeyboardAvoidingView, Platform,
  ActivityIndicator, ScrollView,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import AnimatedBackground from '../../components/AnimatedBackground';
import { supabase } from '../../services/supabase';
import { AuthStackParamList } from '../../navigation/types';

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
    // 성공 시 AppNavigator가 onAuthStateChange를 감지해 자동으로 MainStack으로 전환
  }

  return (
    <LinearGradient
      colors={['#e0fdf4', '#b2dfdb']}
      start={{ x: 0, y: 0 }}
      end={{ x: 0, y: 1 }}
      style={styles.root}
    >
      <AnimatedBackground bgColor="transparent" />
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
            {/* 로고 */}
            <View style={styles.logoWrap}>
              <Text style={styles.logoText}>MAKA</Text>
              <Text style={styles.logoSub}>마카에 오신 걸 환영해요!</Text>
            </View>

            {/* 로그인 카드 */}
            <View style={styles.card}>
              <Text style={styles.cardTitle}>로그인</Text>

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
                placeholder="비밀번호"
                placeholderTextColor="#aaa"
                value={password}
                onChangeText={t => { setPassword(t); setError(''); }}
                secureTextEntry
                returnKeyType="done"
                onSubmitEditing={handleLogin}
              />

              {/* 로그인 버튼 */}
              <TouchableOpacity
                style={[styles.btn, loading && styles.btnDisabled]}
                onPress={handleLogin}
                disabled={loading}
                activeOpacity={0.85}
              >
                {loading
                  ? <ActivityIndicator color="#fff" />
                  : <Text style={styles.btnText}>로그인</Text>
                }
              </TouchableOpacity>

              {/* 카카오 로그인 (추후 연결 예정) */}
              <TouchableOpacity style={styles.kakaoBtn} activeOpacity={0.85}>
                <Text style={styles.kakaoBtnText}>🟡  카카오로 시작하기</Text>
              </TouchableOpacity>

              <View style={styles.divider} />

              <TouchableOpacity onPress={() => navigation.navigate('SignUp')}>
                <Text style={styles.linkText}>
                  계정이 없으신가요?{'  '}
                  <Text style={styles.linkBold}>회원가입</Text>
                </Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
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
    fontSize: 64,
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
  kakaoBtn: {
    height: 50,
    backgroundColor: '#FEE500',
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
  },
  kakaoBtnText: {
    fontSize: 14,
    fontWeight: '900',
    color: '#000',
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
});
