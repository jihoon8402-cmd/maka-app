import React, { useState, useCallback } from 'react';
import {
  View, Text, TouchableOpacity, FlatList, TextInput,
  Modal, ActivityIndicator, KeyboardAvoidingView, Platform, Alert, StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { MainStackParamList } from '../navigation/types';
import { supabase } from '../services/supabase';
import { checkContent } from '../utils/contentFilter';
import { listStyles as s, LIST_COLORS, BOARD_SIG, CAT_COLORS } from '../styles/listScreen';
import { FONT } from '../theme/arcade';

type Nav = StackNavigationProp<MainStackParamList>;
const SIG = BOARD_SIG.tmi;

interface TMI {
  id: string; content: string;
  react_lol: number; react_wow: number; react_same: number;
  created_at: string; profiles: { nickname: string }[];
}

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return '방금 전';
  if (mins < 60) return `${mins}분 전`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}시간 전`;
  return `${Math.floor(hours / 24)}일 전`;
}

export default function TMIScreen() {
  const navigation = useNavigation<Nav>();
  const [tmis, setTmis] = useState<TMI[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [draft, setDraft] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [writeError, setWriteError] = useState('');
  const [isAdmin, setIsAdmin] = useState(false);

  useFocusEffect(useCallback(() => { fetchTMIs(); checkAdmin(); }, []));

  async function checkAdmin() {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const { data } = await supabase.from('profiles').select('is_admin').eq('id', user.id).maybeSingle();
    setIsAdmin(data?.is_admin === true);
  }

  async function handleDeleteTMI(id: string) {
    Alert.alert('TMI 삭제', '이 TMI를 삭제하시겠습니까?', [
      { text: '취소', style: 'cancel' },
      { text: '삭제', style: 'destructive', onPress: async () => {
        const { data, error } = await supabase.rpc('admin_delete_post', { p_table: 'tmis', p_id: id });
        if (error) Alert.alert('삭제 실패', error.message);
        else fetchTMIs();
      }},
    ]);
  }

  async function fetchTMIs() {
    setLoading(true);
    const { data } = await supabase
      .from('tmis')
      .select('id, content, react_lol, react_wow, react_same, created_at, profiles!tmis_author_id_profiles_fkey(nickname)')
      .order('created_at', { ascending: false }).limit(100);
    setTmis((data ?? []) as TMI[]); setLoading(false);
  }

  async function handleReact(id: string, key: 'react_lol' | 'react_wow' | 'react_same') {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const { data: existing } = await supabase.from('tmi_reactions').select('id').eq('tmi_id', id).eq('user_id', user.id).maybeSingle();
    if (existing) { Alert.alert('이미 공감했어요', '하나의 TMI에 한 번만 공감할 수 있어요.'); return; }
    setTmis(prev => prev.map(t => t.id === id ? { ...t, [key]: t[key] + 1 } : t));
    const { error: insertErr } = await supabase.from('tmi_reactions').insert({ tmi_id: id, user_id: user.id, reaction_type: key });
    if (insertErr) { setTmis(prev => prev.map(t => t.id === id ? { ...t, [key]: t[key] - 1 } : t)); Alert.alert('이미 공감했어요'); return; }
    const { data } = await supabase.rpc('increment_counter', { p_table: 'tmis', p_id: id, p_column: key });
    if (data?.value != null) setTmis(prev => prev.map(t => t.id === id ? { ...t, [key]: data.value } : t));
  }

  async function handleSubmit() {
    if (draft.trim().length === 0) { setWriteError('내용을 입력해주세요.'); return; }
    const draftCheck = checkContent(draft);
    if (!draftCheck.ok) { setWriteError(draftCheck.reason!); return; }
    setWriteError(''); setSubmitting(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { setWriteError('로그인이 필요합니다.'); setSubmitting(false); return; }
    const { error } = await supabase.from('tmis').insert({ content: draft.trim(), author_id: user.id, react_lol: 0, react_wow: 0, react_same: 0 });
    if (error) { setWriteError(error.message); setSubmitting(false); return; }
    setDraft(''); setShowModal(false); await fetchTMIs(); setSubmitting(false);
  }

  function renderItem({ item }: { item: TMI }) {
    return (
      <TouchableOpacity style={[s.item, { borderLeftColor: SIG }]} activeOpacity={0.9}
        onLongPress={isAdmin ? () => handleDeleteTMI(item.id) : undefined}>
        <View style={s.row1}>
          <Text style={[s.itemTitle, { fontWeight: '600' }]} numberOfLines={1}>{item.content}</Text>
        </View>
        <View style={s.row2}>
          <View style={s.metaLeft}>
            <Text style={s.metaText}>{item.profiles[0]?.nickname ?? '익명'}</Text>
            <Text style={s.metaDot}>·</Text>
            <Text style={s.metaText}>{timeAgo(item.created_at)}</Text>
          </View>
          <View style={s.statsRight}>
            <TouchableOpacity onPress={() => handleReact(item.id, 'react_wow')}>
              <Text style={s.statLabel}>😮 {item.react_wow}</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => handleReact(item.id, 'react_lol')}>
              <Text style={s.statLabel}>😂 {item.react_lol}</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => handleReact(item.id, 'react_same')}>
              <Text style={s.statLabel}>😢 {item.react_same}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </TouchableOpacity>
    );
  }

  return (
    <View style={s.root}>
      <SafeAreaView style={s.safe} edges={['top', 'bottom']}>
        <View style={s.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={s.backBox}>
            <Text style={s.backIcon}>◀</Text>
          </TouchableOpacity>
          <Text style={s.headerTitle}>오늘의 TMI</Text>
        </View>
        {loading
          ? <View style={s.center}><ActivityIndicator size="large" color={LIST_COLORS.ink} /></View>
          : <FlatList data={tmis} keyExtractor={i => i.id} renderItem={renderItem}
              contentContainerStyle={s.list} showsVerticalScrollIndicator={false}
              onRefresh={fetchTMIs} refreshing={loading}
              ListEmptyComponent={<View style={s.center}><Text style={s.emptyText}>첫 TMI를 털어놔봐요!</Text></View>} />
        }
        <TouchableOpacity style={s.fab} activeOpacity={0.85}
          onPress={() => { setDraft(''); setWriteError(''); setShowModal(true); }}>
          <Text style={s.fabText}>+</Text>
        </TouchableOpacity>

        <Modal visible={showModal} animationType="slide" transparent>
          <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
            <TouchableOpacity style={local.backdrop} activeOpacity={1} onPress={() => setShowModal(false)} />
            <View style={local.sheet}>
              <Text style={local.sheetTitle}>TMI 털어놓기</Text>
              {!!writeError && <Text style={local.sheetError}>{writeError}</Text>}
              <TextInput style={local.sheetInput} placeholder="오늘의 TMI를 100자 이내로..."
                placeholderTextColor={LIST_COLORS.meta} value={draft} onChangeText={t => { setDraft(t.slice(0, 100)); setWriteError(''); }}
                multiline textAlignVertical="top" maxLength={100} autoFocus />
              <View style={local.sheetBottom}>
                <Text style={local.charCount}>{draft.length}/100</Text>
                <TouchableOpacity style={[local.sheetSubmit, submitting && { opacity: 0.5 }]}
                  onPress={handleSubmit} disabled={submitting}>
                  {submitting ? <ActivityIndicator size="small" color="#fff" /> : <Text style={local.sheetSubmitText}>게시</Text>}
                </TouchableOpacity>
              </View>
            </View>
          </KeyboardAvoidingView>
        </Modal>
      </SafeAreaView>
    </View>
  );
}

const local = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)' },
  sheet: { backgroundColor: '#FFF', borderTopWidth: 1, borderTopColor: LIST_COLORS.border, padding: 20, gap: 12, paddingBottom: 32 },
  sheetTitle: { fontFamily: FONT.pixKR, fontSize: 16, color: LIST_COLORS.ink },
  sheetError: { fontSize: 12, fontWeight: '700', color: '#E53935' },
  sheetInput: { height: 100, backgroundColor: LIST_COLORS.bg, borderWidth: 1, borderColor: LIST_COLORS.border, borderRadius: 8, padding: 12, fontSize: 15, color: LIST_COLORS.title, lineHeight: 22 },
  sheetBottom: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  charCount: { fontSize: 12, color: LIST_COLORS.meta },
  sheetSubmit: { backgroundColor: LIST_COLORS.accent, paddingHorizontal: 20, paddingVertical: 8, borderWidth: 2, borderColor: LIST_COLORS.ink, borderRadius: 0 },
  sheetSubmitText: { fontFamily: FONT.pixKR, fontSize: 14, color: '#FFF' },
});
