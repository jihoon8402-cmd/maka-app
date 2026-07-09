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

const GAMES = ['로블록스', '마인크래프트', '브롤스타즈', '기타'] as const;
const GAME_COLORS: Record<string, string> = {
  '로블록스': '#ff7043', '마인크래프트': '#4dd0e1',
  '브롤스타즈': '#ffd54f', '기타': '#a5d6a7',
};

export default function GameFriendWriteScreen() {
  const navigation = useNavigation<Nav>();
  const [game, setGame]       = useState<string>('');
  const [title, setTitle]     = useState('');
  const [content, setContent] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState('');

  async function handleSubmit() {
    if (!game)            { setError('게임을 선택해주세요.'); return; }
    if (!title.trim())    { setError('제목을 입력해주세요.'); return; }
    if (!content.trim())  { setError('내용을 입력해주세요.'); return; }
    const titleCheck = checkContent(title);
    if (!titleCheck.ok) { setError(titleCheck.reason!); return; }
    const contentCheck = checkContent(content);
    if (!contentCheck.ok) { setError(contentCheck.reason!); return; }
    setError('');
    setLoading(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { setError('로그인이 필요합니다.'); setLoading(false); return; }
    const { error: dbErr } = await supabase.from('game_friends').insert({
      game_name: game, title: title.trim(),
      content: content.trim(), author_id: user.id,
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
          <Text style={styles.headerTitle}>같이 게임해요</Text>
          <TouchableOpacity style={[styles.submitBtn, loading && { opacity: 0.5 }]}
            onPress={handleSubmit} disabled={loading}>
            {loading
              ? <ActivityIndicator size="small" color="#fff" />
              : <Text style={styles.submitText}>등록</Text>}
          </TouchableOpacity>
        </View>

        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
          <ScrollView contentContainerStyle={styles.scroll}
            keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>

            {!!error && (
              <View style={styles.errorBox}><Text style={styles.errorText}>{error}</Text></View>
            )}

            <View style={styles.field}>
              <Text style={styles.label}>게임 선택 <Text style={styles.req}>*</Text></Text>
              <View style={styles.gameRow}>
                {GAMES.map(g => (
                  <TouchableOpacity key={g}
                    style={[styles.gameChip, game === g && { backgroundColor: GAME_COLORS[g], borderColor: GAME_COLORS[g] }]}
                    onPress={() => { setGame(g); setError(''); }}>
                    <Text style={[styles.gameChipText, game === g && styles.gameChipTextActive]}>{g}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>제목 <Text style={styles.req}>*</Text></Text>
              <TextInput style={styles.input} placeholder="예) 로블록스 같이 할 사람~"
                placeholderTextColor="#555" value={title}
                onChangeText={t => { setTitle(t); setError(''); }}
                maxLength={60} returnKeyType="next" />
              <Text style={styles.counter}>{title.length}/60</Text>
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>내용 <Text style={styles.req}>*</Text></Text>
              <TextInput style={styles.textarea}
                placeholder="원하는 플레이 스타일, 연락 방법 등을 자유롭게 써주세요"
                placeholderTextColor="#555" value={content}
                onChangeText={t => { setContent(t); setError(''); }}
                multiline textAlignVertical="top" maxLength={500} />
              <Text style={styles.counter}>{content.length}/500</Text>
            </View>

          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#1a1a2e' },
  safe: { flex: 1, backgroundColor: 'transparent' },

  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: 'rgba(255,255,255,0.07)',
    borderBottomWidth: 1.5, borderBottomColor: 'rgba(255,255,255,0.1)',
    paddingHorizontal: 14, paddingVertical: 10,
  },
  cancelBtn: { width: 52 },
  cancelText: { fontSize: 14, fontWeight: '700', color: '#aac4ff' },
  headerTitle: { fontSize: 17, fontWeight: '900', color: '#fff' },
  submitBtn: {
    backgroundColor: '#4a9eff', paddingHorizontal: 16, paddingVertical: 6,
    borderRadius: 8, borderWidth: 2, borderColor: '#fff', minWidth: 52, alignItems: 'center',
  },
  submitText: { fontSize: 14, fontWeight: '900', color: '#fff' },

  scroll: { padding: 18, gap: 20 },

  errorBox: { backgroundColor: 'rgba(255,107,138,0.12)', borderRadius: 8,
    borderWidth: 1.5, borderColor: '#ff6b8a', padding: 12 },
  errorText: { fontSize: 13, fontWeight: '700', color: '#ff6b8a' },

  field: { gap: 8 },
  label: { fontSize: 13, fontWeight: '800', color: '#aac4ff' },
  req: { color: '#ff6b8a' },

  gameRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  gameChip: {
    paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20,
    borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.2)', backgroundColor: 'transparent',
  },
  gameChipText: { fontSize: 13, fontWeight: '700', color: '#aac4ff' },
  gameChipTextActive: { color: '#1a1a2e' },

  input: {
    height: 48, backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: 10, borderWidth: 1.5, borderColor: 'rgba(74,158,255,0.3)',
    paddingHorizontal: 14, fontSize: 14, fontWeight: '600', color: '#fff',
  },
  textarea: {
    minHeight: 160, backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: 10, borderWidth: 1.5, borderColor: 'rgba(74,158,255,0.3)',
    paddingHorizontal: 14, paddingVertical: 12,
    fontSize: 14, fontWeight: '500', color: '#fff', lineHeight: 22,
  },
  counter: { fontSize: 11, fontWeight: '600', color: '#7a8bb0', textAlign: 'right' },
});
