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
import { writeStyles } from '../styles/writeScreen';

const CATEGORIES = ['아무말', '학교생활', '친구관계', '가족', '공부', '기타'] as const;

// 선택된 칩 색 (흰 글씨가 잘 보이는 진한 파스텔)
const CATEGORY_COLOR: Record<string, string> = {
  '아무말': '#C48A00', '학교생활': '#3E6FD8', '친구관계': '#2E8B5B',
  '가족': '#C9692C',   '공부': '#6B54C9',     '기타': '#7A7491',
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
      <AnimatedBackground />

      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>

        {/* 헤더 */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.cancelBtn}>
            <Text style={styles.cancelText}>취소</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>자유 이야기 쓰기</Text>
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
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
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
                    익명으로 쓰기
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.toggleBtn, !isAnon && styles.toggleBtnActive]}
                  onPress={() => setIsAnon(false)}
                >
                  <Text style={[styles.toggleText, !isAnon && styles.toggleTextActive]}>
                    닉네임으로 쓰기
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
                placeholder="제목을 한 줄로 써주세요"
                placeholderTextColor="#8A84A8"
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
                placeholder="고민, TMI, 오늘 있었던 일… 아무거나 편하게 써요"
                placeholderTextColor="#8A84A8"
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

const styles = writeStyles;
