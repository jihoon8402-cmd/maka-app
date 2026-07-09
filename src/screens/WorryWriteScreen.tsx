import React, { useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  TextInput, KeyboardAvoidingView, Platform,
  ScrollView, ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { supabase } from '../services/supabase';
import AnimatedBackground from '../components/AnimatedBackground';
import { checkContent } from '../utils/contentFilter';

const CATEGORIES = ['학교생활', '친구관계', '가족', '공부', '기타'] as const;

const CATEGORY_COLOR: Record<string, string> = {
  '학교생활': '#3b82f6', '친구관계': '#00c853',
  '가족': '#ff9800',     '공부': '#9c27b0', '기타': '#9e9e9e',
};

export default function WorryWriteScreen() {
  const navigation = useNavigation();

  const [isAnon, setIsAnon]       = useState(true);
  const [category, setCategory]   = useState<string | null>(null);
  const [title, setTitle]         = useState('');
  const [content, setContent]     = useState('');
  const [loading, setLoading]     = useState(false);
  const [error, setError]         = useState('');

  async function handleSubmit() {
    if (!title.trim())   { setError('제목을 입력해주세요.'); return; }
    if (!content.trim()) { setError('본문을 입력해주세요.'); return; }
    const titleCheck = checkContent(title);
    if (!titleCheck.ok) { setError(titleCheck.reason!); return; }
    const contentCheck = checkContent(content);
    if (!contentCheck.ok) { setError(contentCheck.reason!); return; }

    setError('');
    setLoading(true);

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { setError('로그인이 필요합니다.'); setLoading(false); return; }

    const { error: dbErr } = await supabase.from('worries').insert({
      title:        title.trim(),
      content:      content.trim(),
      category:     category,
      author_id:    user.id,
      is_anonymous: isAnon,
    });

    if (dbErr) { setError(dbErr.message); setLoading(false); }
    else navigation.goBack();
  }

  return (
    <View style={styles.root}>
      <AnimatedBackground bgColor="#f0e6ff" textColor="#c084fc" />

      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>

        {/* 헤더 */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.cancelBtn}>
            <Text style={styles.cancelText}>취소</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>고민 올리기 💜</Text>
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

            {/* 익명 / 닉네임 토글 */}
            <View style={styles.field}>
              <Text style={styles.label}>작성자</Text>
              <View style={styles.toggleRow}>
                <TouchableOpacity
                  style={[styles.toggleBtn, isAnon && styles.toggleBtnActive]}
                  onPress={() => setIsAnon(true)}
                >
                  <Text style={[styles.toggleText, isAnon && styles.toggleTextActive]}>
                    🙈 익명
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.toggleBtn, !isAnon && styles.toggleBtnActive]}
                  onPress={() => setIsAnon(false)}
                >
                  <Text style={[styles.toggleText, !isAnon && styles.toggleTextActive]}>
                    😊 닉네임
                  </Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* 카테고리 선택 */}
            <View style={styles.field}>
              <Text style={styles.label}>카테고리 <Text style={styles.optional}>(선택)</Text></Text>
              <View style={styles.catRow}>
                {CATEGORIES.map(cat => {
                  const active = category === cat;
                  const color  = CATEGORY_COLOR[cat];
                  return (
                    <TouchableOpacity
                      key={cat}
                      style={[styles.catChip, active && { backgroundColor: color, borderColor: color }]}
                      onPress={() => setCategory(active ? null : cat)}
                    >
                      <Text style={[styles.catChipText, active && styles.catChipTextActive]}>
                        {cat}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            {/* 제목 */}
            <View style={styles.field}>
              <Text style={styles.label}>제목 <Text style={styles.required}>*</Text></Text>
              <TextInput
                style={styles.input}
                placeholder="고민 제목을 한 줄로 써주세요"
                placeholderTextColor="#c084fc"
                value={title}
                onChangeText={t => { setTitle(t); setError(''); }}
                returnKeyType="next"
                maxLength={60}
              />
              <Text style={styles.counter}>{title.length}/60</Text>
            </View>

            {/* 본문 */}
            <View style={styles.field}>
              <Text style={styles.label}>내용 <Text style={styles.required}>*</Text></Text>
              <TextInput
                style={styles.textarea}
                placeholder="고민을 자유롭게 털어놓아요. 다들 들어줄게요 💜"
                placeholderTextColor="#c084fc"
                value={content}
                onChangeText={t => { setContent(t); setError(''); }}
                multiline
                textAlignVertical="top"
                maxLength={2000}
              />
              <Text style={styles.counter}>{content.length}/2000</Text>
            </View>

          </ScrollView>
        </KeyboardAvoidingView>

      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#f0e6ff' },
  safe: { flex: 1, backgroundColor: 'transparent' },
  kav: { flex: 1 },

  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: 'rgba(255,255,255,0.75)',
    borderBottomWidth: 1.5, borderBottomColor: 'rgba(156,39,176,0.15)',
    paddingHorizontal: 14, paddingVertical: 10,
  },
  cancelBtn: { width: 52 },
  cancelText: { fontSize: 14, fontWeight: '700', color: '#aaa' },
  headerTitle: { fontSize: 17, fontWeight: '900', color: '#1a001a' },
  submitBtn: {
    backgroundColor: '#9c27b0', paddingHorizontal: 16, paddingVertical: 6,
    borderRadius: 8, borderWidth: 2, borderColor: '#fff',
    minWidth: 52, alignItems: 'center',
    shadowColor: '#9c27b0', shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3, shadowRadius: 4, elevation: 3,
  },
  submitBtnDisabled: { opacity: 0.6 },
  submitText: { fontSize: 14, fontWeight: '900', color: '#fff' },

  scroll: { padding: 18, gap: 20 },

  errorBox: {
    backgroundColor: 'rgba(255,45,85,0.08)', borderRadius: 8,
    borderWidth: 1.5, borderColor: '#ff2d55', padding: 12,
  },
  errorText: { fontSize: 13, fontWeight: '700', color: '#ff2d55' },

  field: { gap: 8 },
  label: { fontSize: 13, fontWeight: '800', color: '#4a004a' },
  required: { color: '#ff2d55' },
  optional: { fontSize: 12, fontWeight: '600', color: '#c084fc' },

  /* 익명 토글 */
  toggleRow: { flexDirection: 'row', gap: 10 },
  toggleBtn: {
    flex: 1, paddingVertical: 10, borderRadius: 10,
    borderWidth: 1.5, borderColor: 'rgba(156,39,176,0.3)',
    alignItems: 'center',
  },
  toggleBtnActive: { backgroundColor: '#9c27b0', borderColor: '#9c27b0' },
  toggleText: { fontSize: 13, fontWeight: '700', color: '#9c27b0' },
  toggleTextActive: { color: '#fff' },

  /* 카테고리 칩 */
  catRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  catChip: {
    paddingHorizontal: 14, paddingVertical: 7, borderRadius: 16,
    borderWidth: 1.5, borderColor: 'rgba(156,39,176,0.3)',
    backgroundColor: 'transparent',
  },
  catChipText: { fontSize: 12, fontWeight: '700', color: '#9c27b0' },
  catChipTextActive: { color: '#fff' },

  /* 입력 */
  input: {
    height: 48, backgroundColor: 'rgba(255,255,255,0.9)',
    borderRadius: 10, borderWidth: 2, borderColor: 'rgba(156,39,176,0.25)',
    paddingHorizontal: 14, fontSize: 14, fontWeight: '600', color: '#1a001a',
  },
  textarea: {
    minHeight: 160, backgroundColor: 'rgba(255,255,255,0.9)',
    borderRadius: 10, borderWidth: 2, borderColor: 'rgba(156,39,176,0.25)',
    paddingHorizontal: 14, paddingVertical: 12,
    fontSize: 14, fontWeight: '500', color: '#1a001a', lineHeight: 22,
  },
  counter: { fontSize: 11, fontWeight: '600', color: '#c084fc', textAlign: 'right' },
});
