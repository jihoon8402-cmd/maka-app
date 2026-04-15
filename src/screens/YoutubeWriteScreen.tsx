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

type Nav = StackNavigationProp<MainStackParamList>;

const CATS = ['게임', '음악', '웃긴영상', '공부', '기타'] as const;
const CAT_COLORS: Record<string, string> = {
  '게임': '#ff7043', '음악': '#ba68c8', '웃긴영상': '#ffd54f',
  '공부': '#4dd0e1', '기타': '#a5d6a7',
};

export default function YoutubeWriteScreen() {
  const navigation = useNavigation<Nav>();
  const [cat, setCat]               = useState('');
  const [title, setTitle]           = useState('');
  const [url, setUrl]               = useState('');
  const [thumbnailUrl, setThumbnailUrl] = useState('');
  const [loading, setLoading]       = useState(false);
  const [error, setError]           = useState('');

  async function handleSubmit() {
    if (!cat)           { setError('카테고리를 선택해주세요.'); return; }
    if (!title.trim())  { setError('제목을 입력해주세요.'); return; }
    if (!url.trim())    { setError('유튜브 URL을 입력해주세요.'); return; }
    if (!url.includes('youtube') && !url.includes('youtu.be')) {
      setError('유튜브 링크만 등록 가능합니다.'); return;
    }
    setError(''); setLoading(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { setError('로그인이 필요합니다.'); setLoading(false); return; }
    const { error: dbErr } = await supabase.from('youtube_videos').insert({
      title: title.trim(), url: url.trim(),
      thumbnail_url: thumbnailUrl.trim() || null,
      category: cat, author_id: user.id, likes: 0,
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
          <Text style={styles.headerTitle}>유튜브 등록 (관리자)</Text>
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
              <Text style={styles.label}>영상 제목 <Text style={styles.req}>*</Text></Text>
              <TextInput style={styles.input} placeholder="영상 제목을 입력하세요"
                placeholderTextColor="#5a2020" value={title}
                onChangeText={t => { setTitle(t); setError(''); }} maxLength={80} />
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>유튜브 URL <Text style={styles.req}>*</Text></Text>
              <TextInput style={styles.input} placeholder="https://youtube.com/..."
                placeholderTextColor="#5a2020" value={url}
                onChangeText={t => { setUrl(t); setError(''); }}
                autoCapitalize="none" keyboardType="url" />
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>썸네일 URL <Text style={styles.opt}>(선택)</Text></Text>
              <TextInput style={styles.input} placeholder="https://..."
                placeholderTextColor="#5a2020" value={thumbnailUrl}
                onChangeText={setThumbnailUrl}
                autoCapitalize="none" keyboardType="url" />
              <Text style={styles.hint}>
                💡 유튜브 썸네일: https://img.youtube.com/vi/[영상ID]/maxresdefault.jpg
              </Text>
            </View>

          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#1a0a0a' },
  safe: { flex: 1, backgroundColor: 'transparent' },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderBottomWidth: 1.5, borderBottomColor: 'rgba(255,255,255,0.1)',
    paddingHorizontal: 14, paddingVertical: 10,
  },
  cancelBtn: { width: 60 },
  cancelText: { fontSize: 14, fontWeight: '700', color: '#ff8a80' },
  headerTitle: { fontSize: 15, fontWeight: '900', color: '#fff' },
  submitBtn: {
    backgroundColor: '#ff1744', paddingHorizontal: 16, paddingVertical: 6,
    borderRadius: 8, borderWidth: 2, borderColor: '#fff', minWidth: 52, alignItems: 'center',
  },
  submitText: { fontSize: 14, fontWeight: '900', color: '#fff' },
  scroll: { padding: 18, gap: 20 },
  errorBox: { backgroundColor: 'rgba(255,82,82,0.12)', borderRadius: 8,
    borderWidth: 1.5, borderColor: '#ff5252', padding: 12 },
  errorText: { fontSize: 13, fontWeight: '700', color: '#ff5252' },
  field: { gap: 8 },
  label: { fontSize: 13, fontWeight: '800', color: '#ff8a80' },
  req: { color: '#ff5252' }, opt: { fontSize: 12, fontWeight: '600', color: '#5a2020' },
  catRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  catChip: {
    paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20,
    borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.2)',
  },
  catChipText: { fontSize: 13, fontWeight: '700', color: '#ff8a80' },
  catChipActive: { color: '#1a0a0a' },
  input: {
    height: 48, backgroundColor: 'rgba(255,255,255,0.07)',
    borderRadius: 10, borderWidth: 1.5, borderColor: 'rgba(255,82,82,0.3)',
    paddingHorizontal: 14, fontSize: 14, fontWeight: '600', color: '#fff',
  },
  hint: { fontSize: 11, fontWeight: '600', color: '#5a2020', lineHeight: 16 },
});
