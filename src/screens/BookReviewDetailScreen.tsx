import React, { useEffect, useState } from 'react';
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
import { ReadHeader, AuthorRow, ReactionRow, CommentItem, readStyles as r } from '../components/Read';
import { BOARD_SIG } from '../styles/listScreen';
import { showReportDialog } from '../utils/report';
import { detailStyles as d } from '../styles/detailScreen';
import { toast } from '../components/Toast';
import { appAlert } from '../components/Dialog';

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
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}일 전`;
  const d = new Date(iso);
  return `${d.getFullYear()}.${d.getMonth() + 1}.${d.getDate()}`;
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
    appAlert('글 삭제', '이 글을 정말 삭제하시겠습니까?', [
      { text: '취소', style: 'cancel' },
      { text: '삭제', style: 'destructive', onPress: async () => {
        const { data, error } = await supabase.rpc('admin_delete_post', { p_table: 'book_reviews', p_id: params.id });
        if (error) toast('삭제하지 못했어요. 잠시 후 다시 해 주세요', 'error');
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
    <View style={r.root}>
      <SafeAreaView style={{ flex: 1 }} edges={['top', 'bottom']}>
        <ReadHeader board="독후감" color={BOARD_SIG.book} onBack={() => navigation.goBack()} />

        {loading && <View style={d.center}><ActivityIndicator size="large" color="#4B3F8C" /></View>}

        {!loading && review && (
          <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={d.kav}>
            <ScrollView style={{ flex: 1 }} contentContainerStyle={{ flexGrow: 1 }}
              showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
              <View style={r.content}>
                <Text style={d.stars}>
                  {'★'.repeat(safeRating)}
                  <Text style={d.starsEmpty}>{'★'.repeat(5 - safeRating)}</Text>
                </Text>
                <Text style={r.title}>{review.book_title}</Text>
                {review.one_line ? <Text style={r.sub}>“{review.one_line}”</Text> : null}
                <AuthorRow name={review.profiles[0]?.nickname} date={formatDate(review.created_at)} />
                <RichText style={r.body} text={review.content} />
                <ReactionRow liked={liked} likeCount={likeCount} onLike={handleLike} commentCount={comments.length}
                  isAdmin={isAdmin} onReport={handleReport} onDelete={handleDelete} />
              </View>

              <View style={r.cmtSection}>
                <Text style={r.cmtHeader}>댓글 {comments.length}</Text>
                {comments.length === 0 && <Text style={r.cmtEmpty}>첫 댓글을 남겨봐요</Text>}
                {comments.map(c => (
                  <CommentItem key={c.id} name={c.profiles[0]?.nickname} date={timeAgo(c.created_at)} content={c.content} />
                ))}
              </View>
            </ScrollView>

            {/* 댓글 입력바 */}
            <View style={d.inputBar}>
              <TextInput style={d.inputField} placeholder="댓글을 남겨주세요" placeholderTextColor="#8A84A8"
                value={commentText} onChangeText={setCommentText}
                maxLength={200} returnKeyType="send" onSubmitEditing={submitComment} />
              <TouchableOpacity style={[d.inputSend, submitting && d.inputSendDisabled]}
                onPress={submitComment} disabled={submitting}>
                {submitting ? <ActivityIndicator size="small" color="#fff" /> : <Text style={d.inputSendText}>등록</Text>}
              </TouchableOpacity>
            </View>
          </KeyboardAvoidingView>
        )}
      </SafeAreaView>
    </View>
  );
}
