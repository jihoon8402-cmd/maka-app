import React, { useEffect, useState } from 'react';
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
type Route = RouteProp<MainStackParamList, 'BookReviewDetail'>;

interface Review {
  id: string; book_title: string; rating: number;
  one_line: string | null; content: string;
  likes: number; created_at: string;
  profiles: { nickname: string }[];
}
interface Comment {
  id: string; content: string; created_at: string;
  profiles: { nickname: string }[];
}

function formatDate(iso: string) {
  const dt = new Date(iso);
  return `${dt.getFullYear()}.${String(dt.getMonth()+1).padStart(2,'0')}.${String(dt.getDate()).padStart(2,'0')}`;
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

export default function BookReviewDetailScreen() {
  const navigation = useNavigation<Nav>();
  const { params } = useRoute<Route>();

  const [review, setReview]     = useState<Review | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [loading, setLoading]   = useState(true);
  const [liked, setLiked]       = useState(false);
  const [likeCount, setLikeCount] = useState(0);
  const [commentText, setCommentText] = useState('');
  const [submitting, setSubmitting]   = useState(false);
  const [myId, setMyId] = useState<string | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    fetchAll();
    supabase.auth.getUser().then(({ data: { user } }) => {
      setMyId(user?.id ?? null);
      if (user) supabase.from('profiles').select('is_admin').eq('id', user.id).maybeSingle()
        .then(({ data }) => setIsAdmin(data?.is_admin === true));
    });
  }, [params.id]);

  async function fetchAll() {
    setLoading(true);
    const [{ data: rv }, { data: cmts }] = await Promise.all([
      supabase.from('book_reviews')
        .select('id, book_title, rating, one_line, content, likes, created_at, profiles!book_reviews_author_id_profiles_fkey(nickname)')
        .eq('id', params.id).single(),
      supabase.from('post_comments')
        .select('id, content, created_at, profiles!post_comments_author_id_profiles_fkey(nickname)')
        .eq('post_type', 'book_review').eq('post_id', params.id)
        .order('created_at', { ascending: true }),
    ]);
    if (rv) { setReview(rv as Review); setLikeCount((rv as Review).likes); }
    setComments((cmts ?? []) as Comment[]);
    setLoading(false);
  }

  async function handleLike() {
    if (!review || liked) return;
    setLiked(true);
    setLikeCount(c => c + 1);
    const { data } = await supabase.rpc('increment_counter', { p_table: 'book_reviews', p_id: review.id });
    if (data?.value != null) setLikeCount(data.value);
  }

  function handleReport() {
    if (review) showReportDialog('book_review', review.id);
  }

  async function handleDelete() {
    Alert.alert('글 삭제', '이 글을 정말 삭제하시겠습니까?', [
      { text: '취소', style: 'cancel' },
      { text: '삭제', style: 'destructive', onPress: async () => {
        const { data, error } = await supabase.rpc('admin_delete_post', { p_table: 'book_reviews', p_id: params.id });
        if (error) Alert.alert('삭제 실패', error.message);
        else navigation.goBack();
      }},
    ]);
  }

  async function submitComment() {
    if (!commentText.trim() || !myId) return;
    setSubmitting(true);
    await supabase.from('post_comments').insert({
      post_type: 'book_review', post_id: params.id,
      author_id: myId, content: commentText.trim(),
    });
    setCommentText('');
    await fetchAll();
    setSubmitting(false);
  }

  const safeRating = review ? Math.min(5, Math.max(1, review.rating)) : 0;

  return (
    <View style={d.root}>
      <SafeAreaView style={d.safe} edges={['top', 'bottom']}>

        <View style={d.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={d.backBox}>
            <Text style={d.backIcon}>◀</Text>
          </TouchableOpacity>
          <Text style={d.headerTitle}>글 읽기</Text>
        </View>

        {loading && <View style={d.center}><ActivityIndicator size="large" color="#171717" /></View>}

        {!loading && review && (
          <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={d.kav}>

            <ScrollView style={d.scroll} contentContainerStyle={d.scrollContent}
              showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">

              {/* 별점 */}
              <Text style={d.stars}>
                {'★'.repeat(safeRating)}
                <Text style={d.starsEmpty}>{'★'.repeat(5 - safeRating)}</Text>
              </Text>

              <Text style={d.titleSerif}>{review.book_title}</Text>

              {review.one_line ? (
                <Text style={{ fontSize: 14, color: '#8A8A8E', fontStyle: 'italic', lineHeight: 20, marginTop: 6 }}>
                  "{review.one_line}"
                </Text>
              ) : null}

              <View style={d.metaRow}>
                <Text style={d.metaText}>{review.profiles[0]?.nickname ?? '익명'}</Text>
                <Text style={d.metaDot}>·</Text>
                <Text style={d.metaText}>{formatDate(review.created_at)}</Text>
              </View>

              <View style={d.divider} />

              <Text style={d.bodySerif}>{review.content}</Text>

              {/* 댓글 */}
              <View style={d.cmtSection}>
                <Text style={d.cmtHeader}>댓글 {comments.length}</Text>
                {comments.length === 0 && <Text style={d.cmtEmpty}>첫 댓글을 남겨봐요</Text>}
                {comments.map((c, i) => (
                  <View key={c.id} style={[d.cmtItem, i === comments.length - 1 && d.cmtItemLast]}>
                    <View style={d.cmtAuthorRow}>
                      <Text style={d.cmtAuthor}>{c.profiles[0]?.nickname ?? '익명'}</Text>
                      <Text style={d.cmtDate}>{timeAgo(c.created_at)}</Text>
                    </View>
                    <Text style={d.cmtContent}>{c.content}</Text>
                  </View>
                ))}
              </View>
            </ScrollView>

            {/* 하단 바 */}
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
              <TextInput
                style={d.inputField} placeholder="댓글 입력..." placeholderTextColor="#8A8A8E"
                value={commentText} onChangeText={setCommentText}
                maxLength={200} returnKeyType="send" onSubmitEditing={submitComment}
              />
              <TouchableOpacity style={[d.inputSend, submitting && d.inputSendDisabled]}
                onPress={submitComment} disabled={submitting}>
                {submitting
                  ? <ActivityIndicator size="small" color="#fff" />
                  : <Text style={d.inputSendText}>등록</Text>}
              </TouchableOpacity>
            </View>

          </KeyboardAvoidingView>
        )}

      </SafeAreaView>
    </View>
  );
}
