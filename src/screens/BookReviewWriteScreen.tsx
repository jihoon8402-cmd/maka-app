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

export default function BookReviewWriteScreen() {
  const navigation = useNavigation<Nav>();
  const [bookTitle, setBookTitle] = useState('');
  const [rating, setRating]       = useState(0);
  const [oneLine, setOneLine]     = useState('');
  const [content, setContent]     = useState('');
  const [loading, setLoading]     = useState(false);
  const [error, setError]         = useState('');

  async function handleSubmit() {
    if (!bookTitle.trim())  { setError('책 제목을 입력해주세요.'); return; }
    if (rating === 0)       { setError('별점을 선택해주세요.'); return; }
    if (!content.trim())    { setError('본문을 입력해주세요.'); return; }
    const titleCheck = checkContent(bookTitle);
    if (!titleCheck.ok) { setError(titleCheck.reason!); return; }
    const contentCheck = checkContent(content);
    if (!contentCheck.ok) { setError(contentCheck.reason!); return; }
    if (oneLine.trim()) { const oneLineCheck = checkContent(oneLine); if (!oneLineCheck.ok) { setError(oneLineCheck.reason!); return; } }
    setError(''); setLoading(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { setError('로그인이 필요합니다.'); setLoading(false); return; }
    const { error: dbErr } = await supabase.from('book_reviews').insert({
      book_title: bookTitle.trim(), rating,
      one_line: oneLine.trim() || null,
      content: content.trim(), author_id: user.id, likes: 0,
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
          <Text style={styles.headerTitle}>독후감 쓰기</Text>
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
              <Text style={styles.label}>책 제목 <Text style={styles.req}>*</Text></Text>
              <TextInput style={styles.input} placeholder="읽은 책 제목을 입력하세요"
                placeholderTextColor="#4a7a46" value={bookTitle}
                onChangeText={t => { setBookTitle(t); setError(''); }} maxLength={80} />
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>별점 <Text style={styles.req}>*</Text></Text>
              <View style={styles.starRow}>
                {[1,2,3,4,5].map(n => (
                  <TouchableOpacity key={n} onPress={() => setRating(n)}>
                    <Text style={styles.starBtn}>{n <= rating ? '⭐' : '☆'}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>한줄평 <Text style={styles.opt}>(선택)</Text></Text>
              <TextInput style={styles.input} placeholder="책을 한 문장으로 표현한다면?"
                placeholderTextColor="#4a7a46" value={oneLine}
                onChangeText={setOneLine} maxLength={60} />
              <Text style={styles.counter}>{oneLine.length}/60</Text>
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>본문 <Text style={styles.req}>*</Text></Text>
              <TextInput style={styles.textarea}
                placeholder="책에 대한 감상을 자유롭게 써주세요"
                placeholderTextColor="#4a7a46" value={content}
                onChangeText={t => { setContent(t); setError(''); }}
                multiline textAlignVertical="top" maxLength={2000} />
              <Text style={styles.counter}>{content.length}/2000</Text>
            </View>

          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}

const styles = writeStyles;
