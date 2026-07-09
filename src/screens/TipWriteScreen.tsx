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
import { checkContent } from '../utils/contentFilter';

type Nav = StackNavigationProp<MainStackParamList>;

const CATS = ['공부', '생활', '요리', '게임', '기타'] as const;
const CAT_COLORS: Record<string, string> = {
  '공부': '#4dd0e1', '생활': '#aed581', '요리': '#ffcc80',
  '게임': '#80cbc4', '기타': '#ce93d8',
};

export default function TipWriteScreen() {
  const navigation = useNavigation<Nav>();
  const [cat, setCat]         = useState('');
  const [title, setTitle]     = useState('');
  const [content, setContent] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState('');

  async function handleSubmit() {
    if (!cat)           { setError('카테고리를 선택해주세요.'); return; }
    if (!title.trim())  { setError('제목을 입력해주세요.'); return; }
    if (!content.trim()){ setError('본문을 입력해주세요.'); return; }
    const titleCheck = checkContent(title);
    if (!titleCheck.ok) { setError(titleCheck.reason!); return; }
    const contentCheck = checkContent(content);
    if (!contentCheck.ok) { setError(contentCheck.reason!); return; }
    setError(''); setLoading(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { setError('로그인이 필요합니다.'); setLoading(false); return; }
    const { error: dbErr } = await supabase.from('tips').insert({
      category: cat, title: title.trim(),
      content: content.trim(),
      image_url: imageUrl.trim() || null,
      author_id: user.id, likes: 0,
    });
    if (dbErr) { setError(dbErr.message); setLoading(false); }
    else navigation.goBack();
  }

  return (
    <View style={styles.root}>
      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.cancelBtn}>
            <Text style={styles.cancelText}>취소</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>꿀팁 작성 (관리자)</Text>
          <TouchableOpacity style={[styles.submitBtn, loading && { opacity: 0.5 }]}
            onPress={handleSubmit} disabled={loading}>
            {loading ? <ActivityIndicator size="small" color="#fff" />
              : <Text style={styles.submitText}>등록</Text>}
          </TouchableOpacity>
        </View>

        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
          <ScrollView contentContainerStyle={styles.scroll}
            keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>

            {!!error && <View style={styles.errorBox}><Text style={styles.errorText}>{error}</Text></View>}

            <View style={styles.field}>
              <Text style={styles.label}>카테고리 <Text style={styles.req}>*</Text></Text>
              <View style={styles.catRow}>
                {CATS.map(c => (
                  <TouchableOpacity key={c}
                    style={[styles.catChip, cat === c && { backgroundColor: CAT_COLORS[c], borderColor: CAT_COLORS[c] }]}
                    onPress={() => { setCat(c); setError(''); }}>
                    <Text style={[styles.catChipText, cat === c && styles.catChipActive]}>{c}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>제목 <Text style={styles.req}>*</Text></Text>
              <TextInput style={styles.input} placeholder="꿀팁 제목을 입력하세요"
                placeholderTextColor="#335a6a" value={title}
                onChangeText={t => { setTitle(t); setError(''); }} maxLength={60} />
              <Text style={styles.counter}>{title.length}/60</Text>
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>본문 <Text style={styles.req}>*</Text></Text>
              <TextInput style={styles.textarea} placeholder="꿀팁 내용을 상세하게 작성해주세요"
                placeholderTextColor="#335a6a" value={content}
                onChangeText={t => { setContent(t); setError(''); }}
                multiline textAlignVertical="top" maxLength={2000} />
              <Text style={styles.counter}>{content.length}/2000</Text>
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>이미지 URL <Text style={styles.opt}>(선택)</Text></Text>
              <TextInput style={styles.input} placeholder="https://..."
                placeholderTextColor="#335a6a" value={imageUrl}
                onChangeText={setImageUrl} autoCapitalize="none" keyboardType="url" />
            </View>

          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#1a3a4a' },
  safe: { flex: 1, backgroundColor: 'transparent' },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: 'rgba(255,255,255,0.07)',
    borderBottomWidth: 1.5, borderBottomColor: 'rgba(255,255,255,0.1)',
    paddingHorizontal: 14, paddingVertical: 10,
  },
  cancelBtn: { width: 60 },
  cancelText: { fontSize: 14, fontWeight: '700', color: '#80deea' },
  headerTitle: { fontSize: 16, fontWeight: '900', color: '#fff' },
  submitBtn: {
    backgroundColor: '#00acc1', paddingHorizontal: 16, paddingVertical: 6,
    borderRadius: 8, borderWidth: 2, borderColor: '#fff', minWidth: 52, alignItems: 'center',
  },
  submitText: { fontSize: 14, fontWeight: '900', color: '#fff' },
  scroll: { padding: 18, gap: 20 },
  errorBox: { backgroundColor: 'rgba(255,138,101,0.12)', borderRadius: 8,
    borderWidth: 1.5, borderColor: '#ff8a65', padding: 12 },
  errorText: { fontSize: 13, fontWeight: '700', color: '#ff8a65' },
  field: { gap: 8 },
  label: { fontSize: 13, fontWeight: '800', color: '#80deea' },
  req: { color: '#ff8a65' }, opt: { fontSize: 12, fontWeight: '600', color: '#335a6a' },
  catRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  catChip: {
    paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20,
    borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.2)',
  },
  catChipText: { fontSize: 13, fontWeight: '700', color: '#80deea' },
  catChipActive: { color: '#1a3a4a' },
  input: {
    height: 48, backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: 10, borderWidth: 1.5, borderColor: 'rgba(77,208,225,0.3)',
    paddingHorizontal: 14, fontSize: 14, fontWeight: '600', color: '#fff',
  },
  textarea: {
    minHeight: 180, backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: 10, borderWidth: 1.5, borderColor: 'rgba(77,208,225,0.3)',
    paddingHorizontal: 14, paddingVertical: 12,
    fontSize: 14, fontWeight: '500', color: '#fff', lineHeight: 22,
  },
  counter: { fontSize: 11, fontWeight: '600', color: '#335a6a', textAlign: 'right' },
});
