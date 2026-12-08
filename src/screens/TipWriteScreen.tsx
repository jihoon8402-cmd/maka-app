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
import { writeStyles } from '../styles/writeScreen';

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
          <Text style={styles.headerTitle}>상식 · 꿀팁 쓰기</Text>
          <TouchableOpacity style={[styles.submitBtn, loading && { opacity: 0.5 }]}
            onPress={handleSubmit} disabled={loading}>
            {loading ? <ActivityIndicator size="small" color="#fff" />
              : <Text style={styles.submitText}>등록</Text>}
          </TouchableOpacity>
        </View>

        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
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

const styles = writeStyles;
