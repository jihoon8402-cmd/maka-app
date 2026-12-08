import React, { useEffect, useState, useRef } from 'react';
import {
  View, Text, TouchableOpacity,
  ScrollView, TextInput, ActivityIndicator,
  KeyboardAvoidingView, Platform, } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { MainStackParamList } from '../navigation/types';
import { supabase } from '../services/supabase';
import { RichText } from '../utils/richText';
import { ReadHeader, Chip, AuthorRow, ReactionRow, CommentItem, readStyles as r } from '../components/Read';
import { BOARD_SIG, CAT_COLORS } from '../styles/listScreen';
import { showReportDialog } from '../utils/report';
import { detailStyles as d } from '../styles/detailScreen';
import { toast } from '../components/Toast';
import { appAlert } from '../components/Dialog';

type Nav   = StackNavigationProp<MainStackParamList>;
type Route = RouteProp<MainStackParamList, 'WorryDetail'>;

interface WorryDetail {
  id: string; title: string; content: string;
  category: string | null; is_anonymous: boolean;
  likes: number; created_at: string;
  author_nickname: string;
}

interface Comment {
  id: string; content: string; is_anonymous: boolean; created_at: string;
  author_nickname: string;
}

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1)  return '방금 전';
  if (mins < 60) return `${mins}분 전`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}시간 전`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}일 전`;
  const d = new Date(iso);
  return `${d.getFullYear()}.${d.getMonth() + 1}.${d.getDate()}`;
}

export default function WorryDetailScreen() {
  const navigation = useNavigation<Nav>();
  const { params } = useRoute<Route>();

  const [worry, setWorry]         = useState<WorryDetail | null>(null);
  const [comments, setComments]   = useState<Comment[]>([]);
  const [loading, setLoading]     = useState(true);
  const [error, setError]         = useState<string | null>(null);
  const [liked, setLiked]         = useState(false);
  const [likeCount, setLikeCount] = useState(0);

  const [commentText, setCommentText]         = useState('');
  const [commentAnon, setCommentAnon]         = useState(true);
  const [commentLoading, setCommentLoading]   = useState(false);
  const [isAdmin, setIsAdmin]                 = useState(false);

  const scrollRef = useRef<ScrollView>(null);

  useEffect(() => {
    fetchAll();
    checkAdmin();
  }, [params.id]);

  async function checkAdmin() {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const { data } = await supabase.from('profiles').select('is_admin').eq('id', user.id).maybeSingle();
    setIsAdmin(data?.is_admin === true);
  }

  async function handleDelete() {
    appAlert('글 삭제', '이 글을 정말 삭제하시겠습니까?', [
      { text: '취소', style: 'cancel' },
      { text: '삭제', style: 'destructive', onPress: async () => {
        const { data, error } = await supabase.rpc('admin_delete_post', { p_table: 'worries', p_id: params.id });
        if (error) toast('삭제하지 못했어요. 잠시 후 다시 해 주세요', 'error');
        else navigation.goBack();
      }},
    ]);
  }

  async function fetchAll() {
    setLoading(true);
    const [{ data: w, error: wErr }, { data: c }] = await Promise.all([
      supabase.from('safe_worries').select('*').eq('id', params.id).single(),
      supabase.from('safe_worry_comments').select('*')
        .eq('worry_id', params.id).order('created_at', { ascending: true }),
    ]);

    if (wErr) { setError(wErr.message); setLoading(false); return; }
    const wd = w as WorryDetail;
    setWorry(wd);
    setLikeCount(wd.likes);
    setComments((c ?? []) as Comment[]);
    setLoading(false);
  }

  async function handleLike() {
    if (!worry || liked) return;
    setLiked(true);
    setLikeCount(likeCount + 1);
    const { data } = await supabase.rpc('increment_counter', { p_table: 'worries', p_id: worry.id });
    if (data?.value != null) setLikeCount(data.value);
  }

  async function handleComment() {
    if (!commentText.trim() || !worry) return;
    setCommentLoading(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { toast('로그인이 필요해요', 'error'); setCommentLoading(false); return; }

    const { error: dbErr } = await supabase.from('worry_comments').insert({
      worry_id: worry.id, author_id: user.id,
      content: commentText.trim(), is_anonymous: commentAnon,
    });

    if (dbErr) { toast('댓글을 올리지 못했어요. 잠시 후 다시 해 주세요', 'error'); }
    else {
      setCommentText('');
      const { data: c } = await supabase.from('safe_worry_comments').select('*')
        .eq('worry_id', worry.id).order('created_at', { ascending: true });
      setComments((c ?? []) as Comment[]);
      setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 100);
    }
    setCommentLoading(false);
  }

  function handleReport() {
    if (worry) showReportDialog('worry', worry.id);
  }

  return (
    <View style={r.root}>
      <SafeAreaView style={{ flex: 1 }} edges={['top', 'bottom']}>
        <ReadHeader board="자유 이야기" color={BOARD_SIG.worry} onBack={() => navigation.goBack()} />

        {loading && <View style={d.center}><ActivityIndicator size="large" color="#4B3F8C" /></View>}
        {!loading && error && <View style={d.center}><Text style={d.errorText}>{error}</Text></View>}

        {!loading && worry && (
          <KeyboardAvoidingView style={d.kav} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
            <ScrollView ref={scrollRef} style={{ flex: 1 }} contentContainerStyle={{ flexGrow: 1 }}
              showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
              <View style={r.content}>
                {worry.category ? <Chip label={worry.category} color={CAT_COLORS.worry[worry.category] ?? BOARD_SIG.worry} /> : null}
                <Text style={r.title}>{worry.title}</Text>
                <AuthorRow name={worry.author_nickname} date={timeAgo(worry.created_at)} />
                <RichText style={r.body} text={worry.content} />
                <ReactionRow liked={liked} likeCount={likeCount} onLike={handleLike} commentCount={comments.length}
                  isAdmin={isAdmin} onReport={handleReport} onDelete={handleDelete} />
              </View>

              <View style={r.cmtSection}>
                <Text style={r.cmtHeader}>댓글 {comments.length}</Text>
                {comments.length === 0 && <Text style={r.cmtEmpty}>첫 번째 댓글을 남겨보세요</Text>}
                {comments.map(c => (
                  <CommentItem key={c.id} name={c.author_nickname} date={timeAgo(c.created_at)} content={c.content} />
                ))}
              </View>
            </ScrollView>

            {/* 댓글 입력바 */}
            <View style={d.inputBar}>
              <TouchableOpacity style={[d.anonToggle, !commentAnon && d.anonToggleOff]} onPress={() => setCommentAnon(v => !v)}>
                <Text style={[d.anonToggleText, !commentAnon && d.anonToggleTextOff]}>{commentAnon ? '익명' : '닉네임'}</Text>
              </TouchableOpacity>
              <TextInput style={d.inputField} placeholder="따뜻한 댓글을 남겨주세요" placeholderTextColor="#8A84A8"
                value={commentText} onChangeText={setCommentText} returnKeyType="send"
                onSubmitEditing={handleComment} maxLength={200} />
              <TouchableOpacity style={[d.inputSend, (!commentText.trim() || commentLoading) && d.inputSendDisabled]}
                onPress={handleComment} disabled={!commentText.trim() || commentLoading}>
                {commentLoading ? <ActivityIndicator size="small" color="#fff" /> : <Text style={d.inputSendText}>등록</Text>}
              </TouchableOpacity>
            </View>
          </KeyboardAvoidingView>
        )}
      </SafeAreaView>
    </View>
  );
}
