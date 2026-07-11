import React, { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  ScrollView, TextInput, ActivityIndicator,
  KeyboardAvoidingView, Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { MainStackParamList } from '../navigation/types';
import { supabase } from '../services/supabase';
import { showReportDialog } from '../utils/report';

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
  const d = new Date(iso);
  return `${d.getFullYear()}.${String(d.getMonth()+1).padStart(2,'0')}.${String(d.getDate()).padStart(2,'0')}`;
}

function StarRow({ n }: { n: number }) {
  return <Text style={styles.stars}>{'⭐'.repeat(n)}{'☆'.repeat(5-n)}</Text>;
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

  useEffect(() => {
    fetchAll();
    supabase.auth.getUser().then(({ data: { user } }) => setMyId(user?.id ?? null));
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

  return (
    <View style={styles.root}>
      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <Text style={styles.backText}>← 뒤로</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle} numberOfLines={1}>독후감 &amp; 책</Text>
          <TouchableOpacity onPress={handleReport} style={styles.headerRight}>
            <Text style={{ fontSize: 12, fontWeight: '700', color: '#5a7a56', textAlign: 'right' }}>신고</Text>
          </TouchableOpacity>
        </View>

        {loading && <View style={styles.center}><ActivityIndicator size="large" color="#66bb6a" /></View>}

        {!loading && review && (
          <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
            <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent}
              showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">

              <View style={styles.infoSection}>
                <StarRow n={review.rating} />
                <Text style={styles.bookTitle}>📚 {review.book_title}</Text>
                {review.one_line ? (
                  <Text style={styles.oneLine}>"{review.one_line}"</Text>
                ) : null}
                <View style={styles.metaRow}>
                  <Text style={styles.metaText}>{review.profiles[0]?.nickname ?? '익명'}</Text>
                  <Text style={styles.metaDot}>·</Text>
                  <Text style={styles.metaText}>{formatDate(review.created_at)}</Text>
                </View>
              </View>
              <View style={styles.divider} />
              <View style={styles.contentSection}>
                <Text style={styles.content}>{review.content}</Text>
              </View>
              <View style={styles.divider} />

              {/* 좋아요 */}
              <View style={styles.likeSection}>
                <TouchableOpacity style={[styles.likeBtn, liked && styles.likeBtnActive]}
                  onPress={handleLike} disabled={liked}>
                  <Text style={styles.likeEmoji}>{liked ? '❤️' : '🤍'}</Text>
                  <Text style={[styles.likeText, liked && styles.likeTextActive]}>
                    {likeCount.toLocaleString()}
                  </Text>
                </TouchableOpacity>
              </View>
              <View style={styles.divider} />

              {/* 댓글 */}
              <View style={styles.cmtSection}>
                <Text style={styles.cmtHeader}>💬 댓글 {comments.length}개</Text>
                {comments.map(c => (
                  <View key={c.id} style={styles.cmtItem}>
                    <Text style={styles.cmtNick}>{c.profiles[0]?.nickname ?? '익명'}</Text>
                    <Text style={styles.cmtText}>{c.content}</Text>
                    <Text style={styles.cmtDate}>{formatDate(c.created_at)}</Text>
                  </View>
                ))}
                {comments.length === 0 && <Text style={styles.cmtEmpty}>첫 댓글을 남겨봐요 📖</Text>}
              </View>
              <View style={{ height: 80 }} />
            </ScrollView>

            <View style={styles.inputBar}>
              <TextInput
                style={styles.cmtInput} placeholder="댓글 입력..." placeholderTextColor="#81c784"
                value={commentText} onChangeText={setCommentText}
                maxLength={200} returnKeyType="send" onSubmitEditing={submitComment}
              />
              <TouchableOpacity style={[styles.cmtSend, submitting && { opacity: 0.5 }]}
                onPress={submitComment} disabled={submitting}>
                {submitting
                  ? <ActivityIndicator size="small" color="#fff" />
                  : <Text style={styles.cmtSendText}>등록</Text>}
              </TouchableOpacity>
            </View>
          </KeyboardAvoidingView>
        )}
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#2d4a1e' },
  safe: { flex: 1, backgroundColor: 'transparent' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },

  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: 'rgba(255,255,255,0.07)',
    borderBottomWidth: 1.5, borderBottomColor: 'rgba(255,255,255,0.1)',
    paddingHorizontal: 14, paddingVertical: 10,
  },
  backBtn: { width: 60 },
  backText: { fontSize: 14, fontWeight: '900', color: '#a5d6a7' },
  headerTitle: { flex: 1, fontSize: 16, fontWeight: '900', color: '#fff', textAlign: 'center' },
  headerRight: { width: 60 },

  scroll: { flex: 1 }, scrollContent: { paddingBottom: 16 },

  infoSection: { backgroundColor: '#fff', padding: 18, gap: 8 },
  stars: { fontSize: 18 },
  bookTitle: { fontSize: 20, fontWeight: '900', color: '#1b2e15', lineHeight: 28 },
  oneLine: { fontSize: 14, fontWeight: '600', color: '#3e5c38', fontStyle: 'italic', lineHeight: 20 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  metaText: { fontSize: 12, fontWeight: '600', color: '#5a7a56' },
  metaDot: { fontSize: 12, color: '#b5cfb3' },

  divider: { height: 1.5, backgroundColor: 'rgba(30,60,20,0.1)' },

  contentSection: { backgroundColor: '#fff', padding: 18 },
  content: { fontSize: 15, fontWeight: '500', color: '#1b2e15', lineHeight: 24 },

  likeSection: { backgroundColor: '#fff', padding: 16, alignItems: 'center' },
  likeBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: '#f1f8e9', paddingHorizontal: 24, paddingVertical: 12,
    borderRadius: 32, borderWidth: 2, borderColor: '#388e3c',
  },
  likeBtnActive: { backgroundColor: '#fce4ec', borderColor: '#e53935' },
  likeEmoji: { fontSize: 22 },
  likeText: { fontSize: 16, fontWeight: '900', color: '#1b2e15' },
  likeTextActive: { color: '#e53935' },

  cmtSection: { backgroundColor: '#fff', padding: 16, gap: 10 },
  cmtHeader: { fontSize: 14, fontWeight: '900', color: '#1b2e15' },
  cmtItem: { backgroundColor: '#f1f8e9', borderRadius: 8, padding: 10, gap: 3 },
  cmtNick: { fontSize: 12, fontWeight: '800', color: '#2e7d32' },
  cmtText: { fontSize: 13, fontWeight: '500', color: '#1b2e15', lineHeight: 19 },
  cmtDate: { fontSize: 10, color: '#999', textAlign: 'right' },
  cmtEmpty: { fontSize: 13, color: '#81c784', textAlign: 'center', paddingVertical: 8 },

  inputBar: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: '#1a2e10', borderTopWidth: 1.5,
    borderTopColor: 'rgba(255,255,255,0.1)', padding: 10,
  },
  cmtInput: {
    flex: 1, height: 40, backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 20, borderWidth: 1, borderColor: 'rgba(102,187,106,0.4)',
    paddingHorizontal: 14, fontSize: 14, fontWeight: '500', color: '#fff',
  },
  cmtSend: {
    backgroundColor: '#388e3c', paddingHorizontal: 14, paddingVertical: 9,
    borderRadius: 20, borderWidth: 1.5, borderColor: '#fff',
    minWidth: 52, alignItems: 'center',
  },
  cmtSendText: { fontSize: 13, fontWeight: '900', color: '#fff' },
});
