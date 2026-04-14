import React, { useEffect, useState, useRef } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  ScrollView, TextInput, ActivityIndicator,
  KeyboardAvoidingView, Platform, Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { MainStackParamList } from '../navigation/types';
import { supabase } from '../services/supabase';
import AnimatedBackground from '../components/AnimatedBackground';

type Nav   = StackNavigationProp<MainStackParamList>;
type Route = RouteProp<MainStackParamList, 'WorryDetail'>;

const CATEGORY_COLOR: Record<string, string> = {
  '학교생활': '#3b82f6', '친구관계': '#00c853',
  '가족': '#ff9800',     '공부': '#9c27b0', '기타': '#9e9e9e',
};

interface WorryDetail {
  id: string; title: string; content: string;
  category: string | null; is_anonymous: boolean;
  likes: number; created_at: string;
  profiles: { nickname: string } | null;
}

interface Comment {
  id: string; content: string; is_anonymous: boolean; created_at: string;
  profiles: { nickname: string } | null;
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

  const scrollRef = useRef<ScrollView>(null);

  useEffect(() => {
    fetchAll();
  }, [params.id]);

  async function fetchAll() {
    setLoading(true);
    const [{ data: w, error: wErr }, { data: c }] = await Promise.all([
      supabase
        .from('worries')
        .select('id, title, content, category, is_anonymous, likes, created_at, profiles(nickname)')
        .eq('id', params.id)
        .single(),
      supabase
        .from('worry_comments')
        .select('id, content, is_anonymous, created_at, profiles(nickname)')
        .eq('worry_id', params.id)
        .order('created_at', { ascending: true }),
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
    const newCount = likeCount + 1;
    setLiked(true);
    setLikeCount(newCount);
    await supabase.from('worries').update({ likes: newCount }).eq('id', worry.id);
  }

  async function handleComment() {
    if (!commentText.trim() || !worry) return;
    setCommentLoading(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { Alert.alert('로그인이 필요합니다.'); setCommentLoading(false); return; }

    const { error: dbErr } = await supabase.from('worry_comments').insert({
      worry_id:     worry.id,
      author_id:    user.id,
      content:      commentText.trim(),
      is_anonymous: commentAnon,
    });

    if (dbErr) { Alert.alert('댓글 등록 실패', dbErr.message); }
    else {
      setCommentText('');
      // 새 댓글만 다시 조회
      const { data: c } = await supabase
        .from('worry_comments')
        .select('id, content, is_anonymous, created_at, profiles(nickname)')
        .eq('worry_id', worry.id)
        .order('created_at', { ascending: true });
      setComments((c ?? []) as Comment[]);
      setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 100);
    }
    setCommentLoading(false);
  }

  function handleReport() {
    Alert.alert('신고 접수', '신고가 접수됐어요.\n검토 후 조치할게요. 고마워요! 🙏');
  }

  const catColor = worry?.category ? (CATEGORY_COLOR[worry.category] ?? '#9e9e9e') : null;

  return (
    <View style={styles.root}>
      <AnimatedBackground bgColor="#f0e6ff" textColor="#c084fc" />

      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>

        {/* 헤더 */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <Text style={styles.backText}>← 뒤로</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>고민 상담 💜</Text>
          <TouchableOpacity onPress={handleReport} style={styles.reportBtn}>
            <Text style={styles.reportText}>신고</Text>
          </TouchableOpacity>
        </View>

        {/* 로딩 */}
        {loading && (
          <View style={styles.center}>
            <ActivityIndicator size="large" color="#9c27b0" />
          </View>
        )}

        {/* 에러 */}
        {!loading && error && (
          <View style={styles.center}>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        )}

        {/* 본문 */}
        {!loading && worry && (
          <KeyboardAvoidingView
            style={styles.kav}
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            keyboardVerticalOffset={0}
          >
            <ScrollView
              ref={scrollRef}
              style={styles.scroll}
              contentContainerStyle={styles.scrollContent}
              showsVerticalScrollIndicator={false}
            >
              {/* 고민 카드 */}
              <View style={styles.worryCard}>
                <View style={styles.worryMeta}>
                  {worry.category && catColor && (
                    <View style={[styles.catTag, { backgroundColor: catColor }]}>
                      <Text style={styles.catTagText}>{worry.category}</Text>
                    </View>
                  )}
                  <Text style={styles.author}>
                    {worry.is_anonymous ? '익명' : (worry.profiles?.nickname ?? '알 수 없음')}
                  </Text>
                  <Text style={styles.metaDot}>·</Text>
                  <Text style={styles.date}>{timeAgo(worry.created_at)}</Text>
                </View>

                <Text style={styles.worryTitle}>{worry.title}</Text>
                <View style={styles.divider} />
                <Text style={styles.worryContent}>{worry.content}</Text>

                {/* 공감 버튼 */}
                <TouchableOpacity
                  style={[styles.likeBtn, liked && styles.likeBtnActive]}
                  onPress={handleLike}
                  disabled={liked}
                  activeOpacity={0.8}
                >
                  <Text style={styles.likeEmoji}>{liked ? '❤️' : '🤍'}</Text>
                  <Text style={[styles.likeText, liked && styles.likeTextActive]}>
                    공감 {likeCount}
                  </Text>
                </TouchableOpacity>
              </View>

              {/* 댓글 섹션 */}
              <View style={styles.commentSection}>
                <Text style={styles.commentHeader}>댓글 {comments.length}</Text>

                {comments.length === 0 && (
                  <Text style={styles.noComment}>첫 번째 댓글을 남겨보세요 💜</Text>
                )}

                {comments.map(c => (
                  <View key={c.id} style={styles.commentItem}>
                    <View style={styles.commentTop}>
                      <Text style={styles.commentAuthor}>
                        {c.is_anonymous ? '익명' : (c.profiles?.nickname ?? '알 수 없음')}
                      </Text>
                      <Text style={styles.commentTime}>{timeAgo(c.created_at)}</Text>
                    </View>
                    <Text style={styles.commentContent}>{c.content}</Text>
                  </View>
                ))}
              </View>

              <View style={{ height: 16 }} />
            </ScrollView>

            {/* 댓글 입력바 */}
            <View style={styles.inputBar}>
              <TouchableOpacity
                style={[styles.anonToggle, !commentAnon && styles.anonToggleOff]}
                onPress={() => setCommentAnon(v => !v)}
              >
                <Text style={styles.anonToggleText}>{commentAnon ? '익명' : '닉네임'}</Text>
              </TouchableOpacity>

              <TextInput
                style={styles.commentInput}
                placeholder="따뜻한 댓글을 남겨주세요..."
                placeholderTextColor="#c084fc"
                value={commentText}
                onChangeText={setCommentText}
                returnKeyType="send"
                onSubmitEditing={handleComment}
                multiline={false}
                maxLength={200}
              />

              <TouchableOpacity
                style={[styles.sendBtn, (!commentText.trim() || commentLoading) && styles.sendBtnDisabled]}
                onPress={handleComment}
                disabled={!commentText.trim() || commentLoading}
              >
                {commentLoading
                  ? <ActivityIndicator size="small" color="#fff" />
                  : <Text style={styles.sendBtnText}>전송</Text>
                }
              </TouchableOpacity>
            </View>

          </KeyboardAvoidingView>
        )}

      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#f0e6ff' },
  safe: { flex: 1, backgroundColor: 'transparent' },
  kav: { flex: 1 },

  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: 'rgba(255,255,255,0.75)',
    borderBottomWidth: 1.5, borderBottomColor: 'rgba(156,39,176,0.15)',
    paddingHorizontal: 14, paddingVertical: 10,
  },
  backBtn: { width: 60 },
  backText: { fontSize: 14, fontWeight: '900', color: '#9c27b0' },
  headerTitle: { fontSize: 16, fontWeight: '900', color: '#1a001a' },
  reportBtn: { width: 60, alignItems: 'flex-end' },
  reportText: { fontSize: 12, fontWeight: '700', color: '#bbb' },

  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  errorText: { fontSize: 14, fontWeight: '700', color: '#ff2d55' },

  scroll: { flex: 1 },
  scrollContent: { padding: 16, gap: 12 },

  /* 고민 카드 */
  worryCard: {
    backgroundColor: '#fff', borderRadius: 16, padding: 18,
    borderWidth: 1.5, borderColor: 'rgba(156,39,176,0.2)',
    shadowColor: '#9c27b0', shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.15, shadowRadius: 8, elevation: 3,
    gap: 12,
  },
  worryMeta: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  catTag: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 5 },
  catTagText: { fontSize: 10, fontWeight: '900', color: '#fff' },
  author: { fontSize: 13, fontWeight: '700', color: '#555' },
  metaDot: { fontSize: 12, color: '#ccc' },
  date: { fontSize: 12, fontWeight: '600', color: '#bbb' },
  worryTitle: { fontSize: 18, fontWeight: '900', color: '#1a001a', lineHeight: 26 },
  divider: { height: 1, backgroundColor: 'rgba(156,39,176,0.1)' },
  worryContent: { fontSize: 15, fontWeight: '500', color: '#333', lineHeight: 24 },
  likeBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    alignSelf: 'flex-start',
    paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20,
    borderWidth: 1.5, borderColor: 'rgba(156,39,176,0.3)',
    backgroundColor: 'rgba(156,39,176,0.05)',
  },
  likeBtnActive: { backgroundColor: '#fce4ec', borderColor: '#ff2d55' },
  likeEmoji: { fontSize: 18 },
  likeText: { fontSize: 13, fontWeight: '800', color: '#9c27b0' },
  likeTextActive: { color: '#ff2d55' },

  /* 댓글 섹션 */
  commentSection: {
    backgroundColor: '#fff', borderRadius: 16, padding: 16,
    borderWidth: 1.5, borderColor: 'rgba(156,39,176,0.15)',
    gap: 12,
  },
  commentHeader: { fontSize: 14, fontWeight: '900', color: '#1a001a' },
  noComment: { fontSize: 13, fontWeight: '600', color: '#c084fc', textAlign: 'center', paddingVertical: 8 },
  commentItem: {
    gap: 4, paddingVertical: 10,
    borderBottomWidth: 1, borderBottomColor: 'rgba(156,39,176,0.08)',
  },
  commentTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  commentAuthor: { fontSize: 12, fontWeight: '800', color: '#7b1fa2' },
  commentTime: { fontSize: 11, fontWeight: '600', color: '#ccc' },
  commentContent: { fontSize: 14, fontWeight: '500', color: '#333', lineHeight: 20 },

  /* 입력바 */
  inputBar: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    paddingHorizontal: 12, paddingVertical: 10,
    backgroundColor: 'rgba(255,255,255,0.95)',
    borderTopWidth: 1.5, borderTopColor: 'rgba(156,39,176,0.15)',
  },
  anonToggle: {
    paddingHorizontal: 10, paddingVertical: 6, borderRadius: 12,
    backgroundColor: '#9c27b0', borderWidth: 1.5, borderColor: '#9c27b0',
  },
  anonToggleOff: { backgroundColor: '#fff', borderColor: '#9c27b0' },
  anonToggleText: { fontSize: 11, fontWeight: '900', color: '#fff' },
  commentInput: {
    flex: 1, height: 40,
    backgroundColor: 'rgba(240,230,255,0.6)',
    borderRadius: 20, borderWidth: 1.5, borderColor: 'rgba(156,39,176,0.25)',
    paddingHorizontal: 14, fontSize: 13, fontWeight: '600', color: '#1a001a',
  },
  sendBtn: {
    backgroundColor: '#9c27b0', paddingHorizontal: 14, paddingVertical: 8,
    borderRadius: 16, minWidth: 52, alignItems: 'center',
  },
  sendBtnDisabled: { opacity: 0.4 },
  sendBtnText: { fontSize: 13, fontWeight: '900', color: '#fff' },
});
