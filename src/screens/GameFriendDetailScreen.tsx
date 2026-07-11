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
type Route = RouteProp<MainStackParamList, 'GameFriendDetail'>;

const GAME_COLORS: Record<string, string> = {
  '로블록스': '#ff7043', '마인크래프트': '#4dd0e1',
  '브롤스타즈': '#ffd54f', '기타': '#a5d6a7',
};

interface Post {
  id: string; title: string; game_name: string;
  content: string; created_at: string;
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

export default function GameFriendDetailScreen() {
  const navigation = useNavigation<Nav>();
  const { params } = useRoute<Route>();

  const [post, setPost]         = useState<Post | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [loading, setLoading]   = useState(true);
  const [commentText, setCommentText] = useState('');
  const [submitting, setSubmitting]   = useState(false);
  const [myId, setMyId] = useState<string | null>(null);

  useEffect(() => {
    fetchAll();
    supabase.auth.getUser().then(({ data: { user } }) => setMyId(user?.id ?? null));
  }, [params.id]);

  async function fetchAll() {
    setLoading(true);
    const [{ data: postData }, { data: cmtData }] = await Promise.all([
      supabase.from('game_friends')
        .select('id, title, game_name, content, created_at, profiles!game_friends_author_id_profiles_fkey(nickname)')
        .eq('id', params.id).single(),
      supabase.from('post_comments')
        .select('id, content, created_at, profiles!post_comments_author_id_profiles_fkey(nickname)')
        .eq('post_type', 'game_friend').eq('post_id', params.id)
        .order('created_at', { ascending: true }),
    ]);
    if (postData) setPost(postData as Post);
    setComments((cmtData ?? []) as Comment[]);
    setLoading(false);
  }

  function handleReport() {
    if (post) showReportDialog('game_friend', post.id);
  }

  async function submitComment() {
    if (!commentText.trim() || !myId) return;
    setSubmitting(true);
    await supabase.from('post_comments').insert({
      post_type: 'game_friend', post_id: params.id,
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
          <Text style={styles.headerTitle} numberOfLines={1}>게임 친구 구하기</Text>
          <TouchableOpacity onPress={handleReport} style={styles.headerRight}>
            <Text style={{ fontSize: 12, fontWeight: '700', color: '#7a8bb0', textAlign: 'right' }}>신고</Text>
          </TouchableOpacity>
        </View>

        {loading && <View style={styles.center}><ActivityIndicator size="large" color="#4a9eff" /></View>}

        {!loading && post && (
          <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
            <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent}
              showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">

              {/* 게시글 */}
              <View style={styles.postSection}>
                <View style={[styles.gameTag, { backgroundColor: GAME_COLORS[post.game_name] ?? '#80cbc4' }]}>
                  <Text style={styles.gameTagText}>{post.game_name}</Text>
                </View>
                <Text style={styles.postTitle}>{post.title}</Text>
                <View style={styles.metaRow}>
                  <Text style={styles.metaText}>{post.profiles[0]?.nickname ?? '익명'}</Text>
                  <Text style={styles.metaDot}>·</Text>
                  <Text style={styles.metaText}>{formatDate(post.created_at)}</Text>
                </View>
              </View>
              <View style={styles.divider} />
              <View style={styles.contentSection}>
                <Text style={styles.content}>{post.content}</Text>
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
                {comments.length === 0 && (
                  <Text style={styles.cmtEmpty}>첫 댓글을 남겨보세요 👾</Text>
                )}
              </View>
              <View style={{ height: 80 }} />
            </ScrollView>

            {/* 댓글 입력창 */}
            <View style={styles.inputBar}>
              <TextInput
                style={styles.cmtInput} placeholder="댓글 입력..." placeholderTextColor="#aac4ff"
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
  root: { flex: 1, backgroundColor: '#1a1a2e' },
  safe: { flex: 1, backgroundColor: 'transparent' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },

  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: 'rgba(255,255,255,0.07)',
    borderBottomWidth: 1.5, borderBottomColor: 'rgba(255,255,255,0.1)',
    paddingHorizontal: 14, paddingVertical: 10,
  },
  backBtn: { width: 60 },
  backText: { fontSize: 14, fontWeight: '900', color: '#4a9eff' },
  headerTitle: { flex: 1, fontSize: 16, fontWeight: '900', color: '#fff', textAlign: 'center' },
  headerRight: { width: 60 },

  scroll: { flex: 1 },
  scrollContent: { paddingBottom: 16 },

  postSection: { backgroundColor: '#fff', padding: 18, gap: 8 },
  gameTag: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 6, alignSelf: 'flex-start' },
  gameTagText: { fontSize: 12, fontWeight: '900', color: '#1a1a2e' },
  postTitle: { fontSize: 20, fontWeight: '900', color: '#1a1a2e', lineHeight: 28 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  metaText: { fontSize: 12, fontWeight: '600', color: '#4a5a7a' },
  metaDot: { fontSize: 12, color: '#b0bcd4' },

  divider: { height: 1.5, backgroundColor: 'rgba(26,26,46,0.08)' },

  contentSection: { backgroundColor: '#fff', padding: 18 },
  content: { fontSize: 15, fontWeight: '500', color: '#1a1a2e', lineHeight: 24 },

  cmtSection: { backgroundColor: '#fff', padding: 16, gap: 10 },
  cmtHeader: { fontSize: 14, fontWeight: '900', color: '#1a1a2e' },
  cmtItem: { backgroundColor: '#f5f8ff', borderRadius: 8, padding: 10, gap: 3 },
  cmtNick: { fontSize: 12, fontWeight: '800', color: '#2e4a7a' },
  cmtText: { fontSize: 13, fontWeight: '500', color: '#1a1a2e', lineHeight: 19 },
  cmtDate: { fontSize: 10, color: '#999', textAlign: 'right' },
  cmtEmpty: { fontSize: 13, color: '#aac4ff', textAlign: 'center', paddingVertical: 8 },

  inputBar: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: '#0d1124', borderTopWidth: 1.5,
    borderTopColor: 'rgba(255,255,255,0.1)', padding: 10,
  },
  cmtInput: {
    flex: 1, height: 40, backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 20, borderWidth: 1, borderColor: 'rgba(74,158,255,0.4)',
    paddingHorizontal: 14, fontSize: 14, fontWeight: '500', color: '#fff',
  },
  cmtSend: {
    backgroundColor: '#4a9eff', paddingHorizontal: 14, paddingVertical: 9,
    borderRadius: 20, borderWidth: 1.5, borderColor: '#fff',
    minWidth: 52, alignItems: 'center',
  },
  cmtSendText: { fontSize: 13, fontWeight: '900', color: '#fff' },
});
