import React, { useEffect, useState, useRef } from 'react';
import {
  View, Text, TouchableOpacity,
  ScrollView, TextInput, ActivityIndicator,
  KeyboardAvoidingView, Platform, Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { MainStackParamList } from '../navigation/types';
import { supabase } from '../services/supabase';
import { showReportDialog } from '../utils/report';
import { detailStyles as d } from '../styles/detailScreen';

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
  return `${Math.floor(hours / 24)}일 전`;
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
    Alert.alert('글 삭제', '이 글을 정말 삭제하시겠습니까?', [
      { text: '취소', style: 'cancel' },
      { text: '삭제', style: 'destructive', onPress: async () => {
        const { data, error } = await supabase.rpc('admin_delete_post', { p_table: 'worries', p_id: params.id });
        if (error) Alert.alert('삭제 실패', error.message);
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
    if (!user) { Alert.alert('로그인이 필요합니다.'); setCommentLoading(false); return; }

    const { error: dbErr } = await supabase.from('worry_comments').insert({
      worry_id: worry.id, author_id: user.id,
      content: commentText.trim(), is_anonymous: commentAnon,
    });

    if (dbErr) { Alert.alert('댓글 등록 실패', dbErr.message); }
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
    <View style={d.root}>
      <SafeAreaView style={d.safe} edges={['top', 'bottom']}>

        {/* 헤더 */}
        <View style={d.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={d.backBox}>
            <Text style={d.backIcon}>◀</Text>
          </TouchableOpacity>
          <Text style={d.headerTitle}>글 읽기</Text>
        </View>

        {loading && <View style={d.center}><ActivityIndicator size="large" color="#171717" /></View>}
        {!loading && error && <View style={d.center}><Text style={d.errorText}>{error}</Text></View>}

        {!loading && worry && (
          <KeyboardAvoidingView style={d.kav}
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>

            <ScrollView ref={scrollRef} style={d.scroll}
              contentContainerStyle={d.scrollContent}
              showsVerticalScrollIndicator={false}>

              <Text style={d.title}>{worry.title}</Text>
              <View style={d.metaRow}>
                <Text style={d.metaText}>{worry.author_nickname ?? '익명'}</Text>
                <Text style={d.metaDot}>·</Text>
                <Text style={d.metaText}>{timeAgo(worry.created_at)}</Text>
              </View>

              <View style={d.divider} />

              <Text style={d.body}>{worry.content}</Text>

              {/* 댓글 */}
              <View style={d.cmtSection}>
                <Text style={d.cmtHeader}>댓글 {comments.length}</Text>
                {comments.length === 0 && (
                  <Text style={d.cmtEmpty}>첫 번째 댓글을 남겨보세요</Text>
                )}
                {comments.map((c, i) => (
                  <View key={c.id} style={[d.cmtItem, i === comments.length - 1 && d.cmtItemLast]}>
                    <View style={d.cmtAuthorRow}>
                      <Text style={d.cmtAuthor}>{c.author_nickname ?? '익명'}</Text>
                      <Text style={d.cmtDate}>{timeAgo(c.created_at)}</Text>
                    </View>
                    <Text style={d.cmtContent}>{c.content}</Text>
                  </View>
                ))}
              </View>
            </ScrollView>

            {/* 하단 바: 좋아요 + 댓글수 + 신고/삭제 */}
            <View style={d.bottomBar}>
              <TouchableOpacity style={d.bottomAction} onPress={handleLike} disabled={liked}>
                <Text style={d.bottomActionText}>{liked ? '♥' : '♡'}</Text>
                <Text style={d.bottomActionBold}>{likeCount}</Text>
              </TouchableOpacity>
              <View style={d.bottomAction}>
                <Text style={d.bottomActionText}>💬</Text>
                <Text style={d.bottomActionBold}>{comments.length}</Text>
              </View>
              <TouchableOpacity style={d.bottomReport}
                onPress={isAdmin ? handleDelete : handleReport}>
                <Text style={isAdmin ? d.bottomDeleteText : d.bottomReportText}>
                  {isAdmin ? '삭제' : '⚑ 신고'}
                </Text>
              </TouchableOpacity>
            </View>

            {/* 댓글 입력바 */}
            <View style={d.inputBar}>
              <TouchableOpacity
                style={[d.anonToggle, !commentAnon && d.anonToggleOff]}
                onPress={() => setCommentAnon(v => !v)}>
                <Text style={[d.anonToggleText, !commentAnon && d.anonToggleTextOff]}>
                  {commentAnon ? '익명' : '닉네임'}
                </Text>
              </TouchableOpacity>
              <TextInput
                style={d.inputField}
                placeholder="따뜻한 댓글을 남겨주세요..."
                placeholderTextColor="#8A8A8E"
                value={commentText}
                onChangeText={setCommentText}
                returnKeyType="send"
                onSubmitEditing={handleComment}
                maxLength={200}
              />
              <TouchableOpacity
                style={[d.inputSend, (!commentText.trim() || commentLoading) && d.inputSendDisabled]}
                onPress={handleComment}
                disabled={!commentText.trim() || commentLoading}>
                {commentLoading
                  ? <ActivityIndicator size="small" color="#fff" />
                  : <Text style={d.inputSendText}>전송</Text>}
              </TouchableOpacity>
            </View>

          </KeyboardAvoidingView>
        )}

      </SafeAreaView>
    </View>
  );
}
