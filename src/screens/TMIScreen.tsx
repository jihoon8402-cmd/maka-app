import React, { useEffect, useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  FlatList, TextInput, Modal, ActivityIndicator,
  KeyboardAvoidingView, Platform, Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { useFocusEffect } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { MainStackParamList } from '../navigation/types';
import { supabase } from '../services/supabase';
import { checkContent } from '../utils/contentFilter';

type Nav = StackNavigationProp<MainStackParamList>;

interface TMI {
  id: string;
  content: string;
  react_lol: number;
  react_wow: number;
  react_same: number;
  created_at: string;
  profiles: { nickname: string }[];
}

function timeAgo(iso: string): string {
  const diff = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (diff < 60)   return `${diff}초 전`;
  if (diff < 3600) return `${Math.floor(diff / 60)}분 전`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}시간 전`;
  return `${Math.floor(diff / 86400)}일 전`;
}

function TMICard({ item, onReact }: {
  item: TMI;
  onReact: (id: string, key: 'react_lol' | 'react_wow' | 'react_same') => void;
}) {
  return (
    <View style={styles.card}>
      <View style={styles.cardTop}>
        <Text style={styles.nick}>{item.profiles[0]?.nickname ?? '익명'}</Text>
        <Text style={styles.time}>{timeAgo(item.created_at)}</Text>
      </View>
      <Text style={styles.cardContent}>{item.content}</Text>
      <View style={styles.reactRow}>
        {([
          ['react_lol', 'ㅋㅋㅋ', '#ffd54f'],
          ['react_wow', '헐 😮', '#80deea'],
          ['react_same', '공감 🙋', '#ce93d8'],
        ] as const).map(([key, label, color]) => (
          <TouchableOpacity key={key}
            style={[styles.reactBtn, { borderColor: color }]}
            activeOpacity={0.75}
            onPress={() => onReact(item.id, key)}>
            <Text style={[styles.reactLabel, { color }]}>{label}</Text>
            <Text style={[styles.reactCount, { color }]}>{item[key]}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
}

export default function TMIScreen() {
  const navigation = useNavigation<Nav>();
  const [tmis, setTmis]       = useState<TMI[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [draft, setDraft]     = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [writeError, setWriteError] = useState('');

  useFocusEffect(useCallback(() => { fetchTMIs(); }, []));

  async function fetchTMIs() {
    setLoading(true);
    const { data } = await supabase
      .from('tmis')
      .select('id, content, react_lol, react_wow, react_same, created_at, profiles!tmis_author_id_profiles_fkey(nickname)')
      .order('created_at', { ascending: false })
      .limit(100);
    setTmis((data ?? []) as TMI[]);
    setLoading(false);
  }

  async function handleReact(id: string, key: 'react_lol' | 'react_wow' | 'react_same') {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    // 중복 체크: tmi_reactions 테이블에 이미 있으면 차단
    const { data: existing } = await supabase
      .from('tmi_reactions')
      .select('id')
      .eq('tmi_id', id)
      .eq('user_id', user.id)
      .maybeSingle();

    if (existing) {
      Alert.alert('이미 공감했어요', '하나의 TMI에 한 번만 공감할 수 있어요.');
      return;
    }

    // 낙관적 UI 업데이트
    setTmis(prev => prev.map(t => t.id === id ? { ...t, [key]: t[key] + 1 } : t));

    // DB에 리액션 기록 + 카운터 증가
    const { error: insertErr } = await supabase
      .from('tmi_reactions')
      .insert({ tmi_id: id, user_id: user.id, reaction_type: key });

    if (insertErr) {
      // UNIQUE 위반 등으로 실패 시 롤백
      setTmis(prev => prev.map(t => t.id === id ? { ...t, [key]: t[key] - 1 } : t));
      Alert.alert('이미 공감했어요', '하나의 TMI에 한 번만 공감할 수 있어요.');
      return;
    }

    const { data } = await supabase.rpc('increment_counter', { p_table: 'tmis', p_id: id, p_column: key });
    if (data?.value != null) {
      setTmis(prev => prev.map(t => t.id === id ? { ...t, [key]: data.value } : t));
    }
  }

  async function handleSubmit() {
    if (draft.trim().length === 0) { setWriteError('내용을 입력해주세요.'); return; }
    const draftCheck = checkContent(draft);
    if (!draftCheck.ok) { setWriteError(draftCheck.reason!); return; }
    setWriteError('');
    setSubmitting(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { setWriteError('로그인이 필요합니다.'); setSubmitting(false); return; }
    const { error } = await supabase.from('tmis').insert({
      content: draft.trim(), author_id: user.id,
      react_lol: 0, react_wow: 0, react_same: 0,
    });
    if (error) { setWriteError(error.message); setSubmitting(false); return; }
    setDraft(''); setShowModal(false);
    await fetchTMIs();
    setSubmitting(false);
  }

  return (
    <View style={styles.root}>
      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>

        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <Text style={styles.backText}>← 뒤로</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>🤫 오늘의 TMI</Text>
          <View style={styles.headerRight} />
        </View>

        {loading
          ? <View style={styles.center}><ActivityIndicator size="large" color="#b388ff" /></View>
          : (
            <FlatList
              data={tmis}
              keyExtractor={i => i.id}
              renderItem={({ item }) => <TMICard item={item} onReact={handleReact} />}
              contentContainerStyle={styles.list}
              showsVerticalScrollIndicator={false}
              onRefresh={fetchTMIs} refreshing={loading}
              ListEmptyComponent={
                <View style={styles.center}>
                  <Text style={styles.stateEmoji}>🤫</Text>
                  <Text style={styles.emptyText}>첫 TMI를 털어놔봐요!</Text>
                </View>
              }
            />
          )
        }

        {/* 작성 FAB */}
        <TouchableOpacity style={styles.fab} activeOpacity={0.85}
          onPress={() => { setDraft(''); setWriteError(''); setShowModal(true); }}>
          <Text style={styles.fabText}>＋</Text>
        </TouchableOpacity>

        {/* 작성 모달 */}
        <Modal visible={showModal} animationType="slide" transparent>
          <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
            <TouchableOpacity style={styles.modalBackdrop} activeOpacity={1}
              onPress={() => setShowModal(false)} />
            <View style={styles.modalSheet}>
              <View style={styles.modalHandle} />
              <Text style={styles.modalTitle}>🤫 TMI 털어놓기</Text>
              {!!writeError && (
                <Text style={styles.writeError}>{writeError}</Text>
              )}
              <TextInput
                style={styles.modalInput}
                placeholder="오늘의 TMI를 100자 이내로..."
                placeholderTextColor="#7a5fa0"
                value={draft} onChangeText={t => { setDraft(t.slice(0, 100)); setWriteError(''); }}
                multiline textAlignVertical="top" maxLength={100}
                autoFocus
              />
              <View style={styles.modalBottom}>
                <Text style={[styles.charCount, draft.length >= 90 && styles.charCountWarn]}>
                  {draft.length}/100
                </Text>
                <TouchableOpacity style={[styles.modalSubmit, submitting && { opacity: 0.5 }]}
                  onPress={handleSubmit} disabled={submitting}>
                  {submitting
                    ? <ActivityIndicator size="small" color="#fff" />
                    : <Text style={styles.modalSubmitText}>게시하기</Text>}
                </TouchableOpacity>
              </View>
            </View>
          </KeyboardAvoidingView>
        </Modal>

      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#2d1b69' },
  safe: { flex: 1, backgroundColor: 'transparent' },

  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderBottomWidth: 1.5, borderBottomColor: 'rgba(255,255,255,0.1)',
    paddingHorizontal: 14, paddingVertical: 10,
  },
  backBtn: { width: 60 },
  backText: { fontSize: 14, fontWeight: '900', color: '#b388ff' },
  headerTitle: { fontSize: 17, fontWeight: '900', color: '#fff', letterSpacing: 0.3 },
  headerRight: { width: 60 },

  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 },
  stateEmoji: { fontSize: 48 },
  emptyText: { fontSize: 13, fontWeight: '700', color: '#9575cd' },

  list: { paddingHorizontal: 14, paddingVertical: 12, paddingBottom: 90, gap: 12 },

  card: {
    backgroundColor: 'rgba(255,255,255,0.07)',
    borderRadius: 14, borderWidth: 1, borderColor: 'rgba(179,136,255,0.2)',
    padding: 14, gap: 10,
  },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  nick: { fontSize: 13, fontWeight: '800', color: '#ce93d8' },
  time: { fontSize: 11, fontWeight: '600', color: '#7a5fa0' },
  cardContent: { fontSize: 15, fontWeight: '500', color: '#f3e5f5', lineHeight: 23 },
  reactRow: { flexDirection: 'row', gap: 8 },
  reactBtn: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    paddingVertical: 7, borderRadius: 20, borderWidth: 1.5,
    backgroundColor: 'rgba(0,0,0,0.2)', gap: 5,
  },
  reactLabel: { fontSize: 12, fontWeight: '800' },
  reactCount: { fontSize: 12, fontWeight: '900' },

  fab: {
    position: 'absolute', bottom: 28, right: 22,
    width: 52, height: 52, borderRadius: 26,
    backgroundColor: '#7c4dff', borderWidth: 2.5, borderColor: '#fff',
    alignItems: 'center', justifyContent: 'center',
    shadowColor: '#7c4dff', shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.5, shadowRadius: 8, elevation: 6,
  },
  fabText: { fontSize: 26, fontWeight: '900', color: '#fff', lineHeight: 30 },

  modalBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)' },
  modalSheet: {
    backgroundColor: '#1a0d3e', borderTopLeftRadius: 24, borderTopRightRadius: 24,
    padding: 20, gap: 14, paddingBottom: 32,
  },
  modalHandle: {
    width: 40, height: 4, backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: 2, alignSelf: 'center', marginBottom: 4,
  },
  modalTitle: { fontSize: 17, fontWeight: '900', color: '#fff' },
  writeError: { fontSize: 12, fontWeight: '700', color: '#ff6b8a' },
  modalInput: {
    height: 100, backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: 12, borderWidth: 1.5, borderColor: 'rgba(179,136,255,0.3)',
    paddingHorizontal: 14, paddingVertical: 10,
    fontSize: 15, fontWeight: '500', color: '#fff', lineHeight: 22,
  },
  modalBottom: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  charCount: { fontSize: 13, fontWeight: '700', color: '#9575cd' },
  charCountWarn: { color: '#ff8a65' },
  modalSubmit: {
    backgroundColor: '#7c4dff', paddingHorizontal: 20, paddingVertical: 10,
    borderRadius: 20, borderWidth: 2, borderColor: '#fff', minWidth: 80, alignItems: 'center',
  },
  modalSubmitText: { fontSize: 14, fontWeight: '900', color: '#fff' },
});
