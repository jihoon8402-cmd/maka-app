// 토론 글쓰기/고치기: 입장 고르기 → 제목(2~60자) → 본문(100~1000자)
import React, { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, ActivityIndicator, Alert,
  KeyboardAvoidingView, Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MK, FONT } from '../theme/arcade';
import { supabase } from '../services/supabase';
import { checkContent } from '../utils/contentFilter';
import { toast } from '../components/Toast';
import {
  DebateTopic, Stance, STANCE_LABEL, STANCE_COLOR, DEBATE_COLOR,
  fetchTopic, fetchMyPost, savePost, isOpen, effLen, DEBATE_MIN, DEBATE_POINT_LEN,
} from '../services/debate';

const MIN = DEBATE_MIN, MAX = 1000;

export default function DebateWriteScreen({ navigation, route }: any) {
  const insets = useSafeAreaInsets();
  const topicId: string = route.params.topicId;
  const [topic, setTopic] = useState<DebateTopic | null>(null);
  const [editing, setEditing] = useState(false);
  const [stance, setStance] = useState<Stance | null>(null);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    (async () => {
      const t = await fetchTopic(topicId);
      setTopic(t);
      const { data } = await supabase.auth.getUser();
      if (t && data.user) {
        const mine = await fetchMyPost(t.id, data.user.id);
        if (mine) {
          setEditing(true); setStance(mine.stance); setTitle(mine.title); setContent(mine.content);
        }
      }
      setLoading(false);
    })();
  }, [topicId]);

  const len = effLen(content);
  const long = len >= DEBATE_POINT_LEN;
  const ok = !!stance && title.trim().length >= 2 && len >= MIN && content.trim().length <= MAX;

  const onSave = async () => {
    if (!topic || !stance || saving) return;
    if (title.trim().length < 2) { toast('제목을 2자 이상 써줘', 'error'); return; }
    if (len < MIN) { toast(`${MIN}자 이상 써줘 (ㅋㅋ·띄어쓰기 빼고 지금 ${len}자)`, 'error'); return; }
    const chk = checkContent(title + ' ' + content);
    if (!chk.ok) { toast(chk.reason ?? '쓸 수 없는 말이 있어요', 'error'); return; }
    setSaving(true);
    try {
      const r = await savePost(topic.id, stance, title, content);
      // 안드로이드는 팝업 바깥을 누르면 버튼 동작 없이 닫혀서, 먼저 이동하고 알림만 띄워요
      if (editing) navigation.goBack();
      else navigation.replace('DebateRead', { id: r.id });
      toast(editing ? (r.long ? '고쳤어요 · 베스트 후보예요' : '고쳤어요') : r.long ? '올렸어요! +5P' : '올렸어요', !editing && r.long ? 'point' : 'ok');
    } catch (e: any) {
      const m = String(e?.message ?? '');
      if (m.includes('마감')) toast('토론이 마감됐어요', 'error');
      else if (m.includes('too_short') || m.includes('content') || m.includes('title') || m.includes('check')) toast('글자 수를 확인해줘', 'error');
      else toast('올리지 못했어요. 바른 말로 다시 써줘', 'error');
    }
    setSaving(false);
  };

  if (loading) return <ActivityIndicator style={{ marginTop: 80 }} color={DEBATE_COLOR} />;

  const closed = !topic || !isOpen(topic);

  return (
    <KeyboardAvoidingView
      style={[s.wrap, { paddingTop: insets.top }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={s.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} hitSlop={12}>
          <Text style={s.cancel}>취소</Text>
        </TouchableOpacity>
        <Text style={s.headerTitle}>{editing ? '내 글 고치기' : '내 생각 쓰기'}</Text>
        <TouchableOpacity onPress={onSave} disabled={!ok || saving || closed} hitSlop={12}>
          <Text style={[s.done, (!ok || closed) && { opacity: 0.35 }]}>{saving ? '…' : editing ? '저장' : '올리기'}</Text>
        </TouchableOpacity>
      </View>

      {closed ? (
        <Text style={s.closed}>토론이 마감돼서 글을 쓸 수 없어요</Text>
      ) : (
        <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: insets.bottom + 40 }} keyboardShouldPersistTaps="handled">
          <View style={s.topicBox}>
            <Text style={s.topicLabel}>오늘의 토론</Text>
            <Text style={s.topic}>{topic!.topic}</Text>
          </View>

          <Text style={s.label}>내 입장</Text>
          <View style={s.stanceRow}>
            {(['pro', 'con', 'mid'] as Stance[]).map(st => {
              const on = stance === st;
              const c = STANCE_COLOR[st];
              return (
                <TouchableOpacity
                  key={st}
                  style={[s.stance, on && { backgroundColor: c.bg, borderColor: c.ink }]}
                  onPress={() => setStance(st)}
                >
                  <Text style={[s.stanceText, on && { color: c.ink, fontWeight: '800' }]}>{STANCE_LABEL[st]}</Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <Text style={s.label}>제목</Text>
          <TextInput
            style={s.titleInput}
            value={title}
            onChangeText={setTitle}
            placeholder="내 생각을 한 줄로"
            placeholderTextColor={MK.faint}
            maxLength={60}
          />

          <Text style={s.label}>왜 그렇게 생각해?</Text>
          <TextInput
            style={s.body}
            value={content}
            onChangeText={setContent}
            placeholder={'한 줄도 좋아! 이유까지 50자 넘게 쓰면 +5P\n예) 내 경험, 친구 이야기, 이렇게 되면 좋은 점/나쁜 점'}
            placeholderTextColor={MK.faint}
            multiline
            maxLength={MAX}
            textAlignVertical="top"
          />
          <Text style={[s.counter, long ? { color: '#0F6B55' } : len < MIN ? { color: MK.pinkInk } : null]}>
            {len < MIN ? `${MIN - len}자 더 써야 올릴 수 있어요` : long ? '+5P · 베스트 후보예요' : `${DEBATE_POINT_LEN - len}자 더 쓰면 +5P · 베스트 후보`}
            {'  '}{content.trim().length} / {MAX}
          </Text>

          <Text style={s.notice}>
            · 한 토론에 글은 1개, 마감 전까지 고칠 수 있어요{'\n'}
            · 50자 이상 쓰면 +5P, 베스트 3 후보가 돼요 (ㅋㅋ·ㅜㅜ·띄어쓰기는 글자 수에서 빠져요){'\n'}
            · 닉네임이 함께 보여요. 실명·학교·연락처는 쓰지 마세요{'\n'}
            · 다른 사람을 비난하는 글은 지워질 수 있어요
          </Text>
        </ScrollView>
      )}
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: '#fff' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, height: 52, borderBottomWidth: 1, borderBottomColor: MK.line },
  cancel: { fontSize: 15, color: MK.sub },
  headerTitle: { fontFamily: FONT.pixKR, fontSize: 17, color: MK.ink },
  done: { fontSize: 15, fontWeight: '800', color: DEBATE_COLOR },
  closed: { textAlign: 'center', color: MK.faint, marginTop: 60 },

  topicBox: { backgroundColor: DEBATE_COLOR, borderRadius: 16, padding: 16 },
  topicLabel: { fontSize: 11, color: 'rgba(255,255,255,0.7)' },
  topic: { fontFamily: FONT.pixKR, fontSize: 17, lineHeight: 24, color: '#fff', marginTop: 4 },

  label: { fontSize: 13, fontWeight: '700', color: MK.sub, marginTop: 22, marginBottom: 8 },
  stanceRow: { flexDirection: 'row', gap: 8 },
  stance: { flex: 1, height: 44, borderRadius: 12, borderWidth: 1.5, borderColor: MK.line, alignItems: 'center', justifyContent: 'center' },
  stanceText: { fontSize: 14, color: MK.sub },

  titleInput: { height: 48, borderRadius: 12, backgroundColor: MK.bg, paddingHorizontal: 14, fontSize: 15, color: MK.ink },
  body: { minHeight: 220, borderRadius: 12, backgroundColor: MK.bg, padding: 14, fontSize: 15, lineHeight: 23, color: MK.ink },
  counter: { fontSize: 12, color: MK.faint, textAlign: 'right', marginTop: 6 },
  notice: { fontSize: 12, lineHeight: 20, color: MK.faint, marginTop: 20 },
});
