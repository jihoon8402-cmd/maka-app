import React, { useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  TextInput, KeyboardAvoidingView, Platform,
  ScrollView, ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { MainStackParamList } from '../navigation/types';
import { supabase } from '../services/supabase';
import AnimatedBackground from '../components/AnimatedBackground';
import { checkContent } from '../utils/contentFilter';

type Nav = StackNavigationProp<MainStackParamList>;

export default function GameTipWriteScreen() {
  const navigation = useNavigation<Nav>();

  const [gameName, setGameName]   = useState('');
  const [title, setTitle]         = useState('');
  const [content, setContent]     = useState('');
  const [imageUrl, setImageUrl]   = useState('');
  const [loading, setLoading]     = useState(false);
  const [error, setError]         = useState('');

  async function handleSubmit() {
    if (!gameName.trim()) { setError('게임명을 입력해주세요.'); return; }
    if (!title.trim())    { setError('제목을 입력해주세요.'); return; }
    if (!content.trim())  { setError('본문을 입력해주세요.'); return; }
    const titleCheck = checkContent(title);
    if (!titleCheck.ok) { setError(titleCheck.reason!); return; }
    const contentCheck = checkContent(content);
    if (!contentCheck.ok) { setError(contentCheck.reason!); return; }

    setError('');
    setLoading(true);

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      setError('로그인이 필요합니다.');
      setLoading(false);
      return;
    }

    const { error: dbErr } = await supabase.from('game_tips').insert({
      game_name: gameName.trim(),
      title: title.trim(),
      content: content.trim(),
      image_url: imageUrl.trim() || null,
      author_id: user.id,
    });

    if (dbErr) {
      setError(dbErr.message);
      setLoading(false);
    } else {
      navigation.goBack();
    }
  }

  return (
    <View style={styles.root}>
      <AnimatedBackground />

      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>

        {/* 헤더 */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.cancelBtn}>
            <Text style={styles.cancelText}>취소</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>게임 팁 작성</Text>
          <TouchableOpacity
            style={[styles.submitBtn, loading && styles.submitBtnDisabled]}
            onPress={handleSubmit}
            disabled={loading}
          >
            {loading
              ? <ActivityIndicator size="small" color="#fff" />
              : <Text style={styles.submitText}>등록</Text>
            }
          </TouchableOpacity>
        </View>

        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.kav}
        >
          <ScrollView
            contentContainerStyle={styles.scroll}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >

            {!!error && (
              <View style={styles.errorBox}>
                <Text style={styles.errorText}>{error}</Text>
              </View>
            )}

            {/* 게임명 */}
            <View style={styles.field}>
              <Text style={styles.label}>게임명 <Text style={styles.required}>*</Text></Text>
              <TextInput
                style={styles.input}
                placeholder="예) 로블록스, 마인크래프트, 발로란트"
                placeholderTextColor="#bbb"
                value={gameName}
                onChangeText={t => { setGameName(t); setError(''); }}
                returnKeyType="next"
                maxLength={30}
              />
            </View>

            {/* 제목 */}
            <View style={styles.field}>
              <Text style={styles.label}>제목 <Text style={styles.required}>*</Text></Text>
              <TextInput
                style={styles.input}
                placeholder="팁 제목을 입력하세요"
                placeholderTextColor="#bbb"
                value={title}
                onChangeText={t => { setTitle(t); setError(''); }}
                returnKeyType="next"
                maxLength={60}
              />
              <Text style={styles.counter}>{title.length}/60</Text>
            </View>

            {/* 본문 */}
            <View style={styles.field}>
              <Text style={styles.label}>본문 <Text style={styles.required}>*</Text></Text>
              <TextInput
                style={styles.textarea}
                placeholder="팁 내용을 자세히 작성해주세요"
                placeholderTextColor="#bbb"
                value={content}
                onChangeText={t => { setContent(t); setError(''); }}
                multiline
                textAlignVertical="top"
                maxLength={2000}
              />
              <Text style={styles.counter}>{content.length}/2000</Text>
            </View>

            {/* 이미지 URL */}
            <View style={styles.field}>
              <Text style={styles.label}>이미지 URL <Text style={styles.optional}>(선택)</Text></Text>
              <TextInput
                style={styles.input}
                placeholder="https://..."
                placeholderTextColor="#bbb"
                value={imageUrl}
                onChangeText={setImageUrl}
                autoCapitalize="none"
                keyboardType="url"
                returnKeyType="done"
              />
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

  /* 헤더 */
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(255,255,255,0.75)',
    borderBottomWidth: 1.5,
    borderBottomColor: 'rgba(0,0,0,0.15)',
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  cancelBtn: { width: 52 },
  cancelText: { fontSize: 14, fontWeight: '700', color: '#888' },
  headerTitle: { fontSize: 17, fontWeight: '900', color: '#000' },
  submitBtn: {
    backgroundColor: '#00c853',
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: '#000',
    minWidth: 52,
    alignItems: 'center',
  },
  submitBtnDisabled: { opacity: 0.6 },
  submitText: { fontSize: 14, fontWeight: '900', color: '#fff' },

  /* 폼 */
  scroll: { padding: 18, gap: 20 },

  errorBox: {
    backgroundColor: 'rgba(255,45,85,0.08)',
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: '#ff2d55',
    padding: 12,
  },
  errorText: { fontSize: 13, fontWeight: '700', color: '#ff2d55' },

  field: { gap: 6 },
  label: { fontSize: 13, fontWeight: '800', color: '#333' },
  required: { color: '#ff2d55' },
  optional: { fontSize: 12, fontWeight: '600', color: '#aaa' },

  input: {
    height: 48,
    backgroundColor: 'rgba(255,255,255,0.9)',
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#ddd',
    paddingHorizontal: 14,
    fontSize: 14,
    fontWeight: '600',
    color: '#000',
  },
  textarea: {
    minHeight: 180,
    backgroundColor: 'rgba(255,255,255,0.9)',
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#ddd',
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14,
    fontWeight: '500',
    color: '#000',
    lineHeight: 22,
  },
  counter: {
    fontSize: 11,
    fontWeight: '600',
    color: '#aaa',
    textAlign: 'right',
  },
});
