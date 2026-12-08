// 토론 글 읽기: 입장·제목·본문 → 공감 → 댓글(댓글 쓴 사람 입장 표시)
import React, { useCallback, useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, ActivityIndicator, KeyboardAvoidingView, Platform,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MK, FONT } from '../theme/arcade';
import { showReportDialog } from '../utils/report';
import { checkContent } from '../utils/contentFilter';
import { toast } from '../components/Toast';
import {
  DebatePost, DebateComment, DEBATE_COLOR,
  fetchPost, fetchComments, likePost, addComment, deleteComment, deletePost, isOpen,
} from '../services/debate';
import { StanceTag } from './DebateScreen';
import { appAlert } from '../components/Dialog';

function dateText(iso: string) {
  const d = new Date(iso);
  return `${d.getMonth() + 1}.${d.getDate()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

export default function DebateReadScreen({ navigation, route }: any) {
  const insets = useSafeAreaInsets();
  const id: string = route.params.id;
  const [post, setPost] = useState<DebatePost | null>(null);
  const [comments, setComments] = useState<DebateComment[]>([]);
  const [loading, setLoading] = useState(true);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [failed, setFailed] = useState(false);

  const load = useCallback(async () => {
    try {
      const [p, c] = await Promise.all([fetchPost(id), fetchComments(id)]);
      setPost(p); setComments(c); setFailed(false);
    } catch {
      setFailed(true);
    }
    setLoading(false);
  }, [id]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const onLike = async () => {
    if (!post || post.liked) return;
    if (post.mine) { toast('내 글에는 공감할 수 없어요', 'error'); return; }
    try {
      const r = await likePost(post.id);
      if (r.success) { setPost({ ...post, likes: post.likes + 1, liked: true }); toast('공감했어요'); }
      else if (r.reason === 'already') setPost({ ...post, liked: true });
    } catch {
      toast('잠시 후 다시 해줘', 'error');
    }
  };

  const onSend = async () => {
    const t = text.trim();
    if (!t || sending) return;
    if (t.length > 300) { toast('댓글은 300자까지 쓸 수 있어요', 'error'); return; }
    const chk = checkContent(t);
    if (!chk.ok) { toast(chk.reason ?? '쓸 수 없는 말이 있어요', 'error'); return; }
    setSending(true);
    try {
      await addComment(id, t);
      setText('');
      setComments(await fetchComments(id));
    } catch {
      toast('댓글을 올리지 못했어요. 바른 말로 다시 써줘', 'error');
    }
    setSending(false);
  };

  const onPostMenu = () => {
    if (!post) return;
    if (post.mine) {
      const btns: any[] = [{ text: '닫기', style: 'cancel' }];
      if (isOpen({ start_date: '0000-00-00', end_date: post.end_date })) {
        btns.push({ text: '고치기', onPress: () => navigation.navigate('DebateWrite', { topicId: post.topic_id }) });
      }
      btns.push({
        text: '삭제', style: 'destructive',
        onPress: () => appAlert('', '글을 지울까요? 받은 포인트는 돌아오지 않아요', [
          { text: '취소', style: 'cancel' },
          { text: '지우기', style: 'destructive', onPress: async () => { await deletePost(post.id); navigation.goBack(); } },
        ]),
      });
      appAlert('내 글', '', btns, { sheet: true });
    } else {
      showReportDialog('debate_post', post.id);
    }
  };

  const onCommentLong = (c: DebateComment) => {
    if (c.mine) {
      appAlert('', '댓글을 지울까요?', [
        { text: '취소', style: 'cancel' },
        { text: '지우기', style: 'destructive', onPress: async () => { await deleteComment(c.id); setComments(await fetchComments(id)); } },
      ]);
    } else {
      showReportDialog('debate_comment', c.id);
    }
  };

  return (
    <KeyboardAvoidingView
      style={[s.wrap, { paddingTop: insets.top }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={s.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} hitSlop={12}>
          <Text style={s.back}>‹</Text>
        </TouchableOpacity>
        <Text style={s.headerTitle} numberOfLines={1}>{post?.topic ?? '토론'}</Text>
        <TouchableOpacity onPress={onPostMenu} hitSlop={12}>
          <Text style={s.more}>⋯</Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <ActivityIndicator style={{ marginTop: 60 }} color={DEBATE_COLOR} />
      ) : !post ? (
        <Text style={s.none}>{failed ? '글을 불러오지 못했어요. 잠시 후 다시 해줘' : '지워진 글이에요'}</Text>
      ) : (
        <>
          <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 30 }} keyboardShouldPersistTaps="handled">
            <StanceTag stance={post.stance} />
            <Text style={s.title}>{post.title}</Text>
            <Text style={s.meta}>{post.nickname} · {dateText(post.created_at)} · 조회 {post.views}</Text>
            <View style={s.line} />
            <Text style={s.body}>{post.content}</Text>

            <TouchableOpacity
              style={[s.likeBtn, post.liked && s.likeOn]}
              activeOpacity={0.85}
              onPress={onLike}
            >
              <Text style={[s.likeText, post.liked && { color: '#fff' }]}>♥ 공감 {post.likes}</Text>
            </TouchableOpacity>
            <Text style={s.likeHint}>공감은 한 번만 누를 수 있어요</Text>

            <View style={s.line} />
            <Text style={s.cTitle}>댓글 {comments.length}</Text>
            {comments.length === 0 && <Text style={s.cNone}>첫 댓글을 남겨봐</Text>}
            {comments.map(c => (
              <TouchableOpacity key={c.id} activeOpacity={0.9} onLongPress={() => onCommentLong(c)} style={s.comment}>
                <View style={s.cTop}>
                  <Text style={s.cName}>{c.nickname}</Text>
                  <StanceTag stance={c.stance} />
                  <Text style={s.cDate}>{dateText(c.created_at)}</Text>
                </View>
                <Text style={s.cBody}>{c.content}</Text>
              </TouchableOpacity>
            ))}
            {comments.length > 0 && <Text style={s.likeHint}>댓글을 길게 누르면 삭제·신고</Text>}
          </ScrollView>

          <View style={[s.inputBar, { paddingBottom: insets.bottom + 8 }]}>
            <TextInput
              style={s.input}
              value={text}
              onChangeText={setText}
              placeholder="댓글 쓰기 (300자)"
              placeholderTextColor={MK.faint}
              maxLength={300}
              multiline
            />
            <TouchableOpacity style={[s.send, !text.trim() && { opacity: 0.4 }]} onPress={onSend} disabled={!text.trim() || sending}>
              <Text style={s.sendText}>{sending ? '…' : '등록'}</Text>
            </TouchableOpacity>
          </View>
        </>
      )}
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: '#fff' },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, height: 52, gap: 12, borderBottomWidth: 1, borderBottomColor: MK.line },
  back: { fontSize: 32, color: MK.ink, lineHeight: 34 },
  headerTitle: { flex: 1, fontSize: 14, color: MK.sub },
  more: { fontSize: 22, color: MK.sub },
  none: { textAlign: 'center', color: MK.faint, marginTop: 60 },

  title: { fontSize: 21, fontWeight: '800', color: MK.ink, marginTop: 10, lineHeight: 29 },
  meta: { fontSize: 12, color: MK.faint, marginTop: 8 },
  line: { height: 1, backgroundColor: MK.line, marginVertical: 18 },
  body: { fontSize: 16, lineHeight: 27, color: MK.ink },

  likeBtn: { alignSelf: 'center', marginTop: 28, paddingHorizontal: 26, height: 44, borderRadius: 22, borderWidth: 1.5, borderColor: MK.pink, alignItems: 'center', justifyContent: 'center' },
  likeOn: { backgroundColor: MK.pink, borderColor: MK.pink },
  likeText: { fontSize: 15, fontWeight: '700', color: MK.pinkInk },
  likeHint: { fontSize: 11, color: MK.faint, textAlign: 'center', marginTop: 8 },

  cTitle: { fontFamily: FONT.pixKR, fontSize: 16, color: MK.ink, marginBottom: 6 },
  cNone: { color: MK.faint, marginVertical: 14 },
  comment: { paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: MK.line },
  cTop: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  cName: { fontSize: 13, fontWeight: '700', color: MK.ink },
  cDate: { fontSize: 11, color: MK.faint, marginLeft: 'auto' },
  cBody: { fontSize: 14, lineHeight: 21, color: MK.ink, marginTop: 6 },

  inputBar: { flexDirection: 'row', alignItems: 'flex-end', gap: 8, paddingHorizontal: 12, paddingTop: 8, borderTopWidth: 1, borderTopColor: MK.line, backgroundColor: '#fff' },
  input: { flex: 1, minHeight: 40, maxHeight: 100, borderRadius: 20, backgroundColor: MK.bg, paddingHorizontal: 14, paddingTop: 10, paddingBottom: 10, fontSize: 14, color: MK.ink },
  send: { height: 40, paddingHorizontal: 16, borderRadius: 20, backgroundColor: DEBATE_COLOR, alignItems: 'center', justifyContent: 'center' },
  sendText: { color: '#fff', fontWeight: '700' },
});
