import React, { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  ScrollView, Image, ActivityIndicator, Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { MainStackParamList } from '../navigation/types';
import { supabase } from '../services/supabase';
import { showReportDialog } from '../utils/report';
import AnimatedBackground from '../components/AnimatedBackground';

type Nav   = StackNavigationProp<MainStackParamList>;
type Route = RouteProp<MainStackParamList, 'FashionDetail'>;

const SCREEN_WIDTH = Dimensions.get('window').width;

interface FashionDetail {
  id: string;
  image_url: string;
  caption: string;
  author_id: string;
  likes: number;
  created_at: string;
  profiles: { nickname: string }[];
}

function formatDate(iso: string): string {
  const d = new Date(iso);
  return `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`;
}

export default function FashionDetailScreen() {
  const navigation = useNavigation<Nav>();
  const { params } = useRoute<Route>();

  const [post, setPost]       = useState<FashionDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState<string | null>(null);
  const [liked, setLiked]     = useState(false);
  const [likeCount, setLikeCount] = useState(0);

  useEffect(() => {
    async function fetchPost() {
      const { data, error: dbErr } = await supabase
        .from('fashion_posts')
        .select('id, image_url, caption, author_id, likes, created_at, profiles!fashion_posts_author_id_profiles_fkey(nickname)')
        .eq('id', params.id)
        .single();

      if (dbErr) {
        setError(dbErr.message);
      } else {
        const p = data as FashionDetail;
        setPost(p);
        setLikeCount(p.likes);
      }
      setLoading(false);
    }
    fetchPost();
  }, [params.id]);

  async function handleLike() {
    if (!post || liked) return;
    setLiked(true);
    setLikeCount(likeCount + 1);
    const { data } = await supabase.rpc('increment_counter', { p_table: 'fashion_posts', p_id: post.id });
    if (data?.value != null) setLikeCount(data.value);
  }

  function handleReport() {
    if (post) showReportDialog('fashion_post', post.id);
  }

  return (
    <View style={styles.root}>
      <AnimatedBackground bgColor="#fff0f5" textColor="#ffb3c6" />

      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>

        {/* 헤더 */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <Text style={styles.backText}>← 뒤로</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>스타일 구경 👀</Text>
          <TouchableOpacity onPress={handleReport} style={styles.headerRight}>
            <Text style={{ fontSize: 12, fontWeight: '700', color: '#bbb', textAlign: 'right' }}>신고</Text>
          </TouchableOpacity>
        </View>

        {/* 로딩 */}
        {loading && (
          <View style={styles.center}>
            <ActivityIndicator size="large" color="#ff85a1" />
            <Text style={styles.loadingText}>불러오는 중...</Text>
          </View>
        )}

        {/* 에러 */}
        {!loading && error && (
          <View style={styles.center}>
            <Text style={styles.errorEmoji}>😢</Text>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        )}

        {/* 본문 */}
        {!loading && post && (
          <>
            <ScrollView
              style={styles.scroll}
              contentContainerStyle={styles.scrollContent}
              showsVerticalScrollIndicator={false}
            >
              {/* 정방형 이미지 */}
              <Image
                source={{ uri: post.image_url }}
                style={styles.image}
                resizeMode="cover"
              />

              {/* 정보 카드 */}
              <View style={styles.infoCard}>
                <View style={styles.authorRow}>
                  <View style={styles.authorBadge}>
                    <Text style={styles.authorEmoji}>👤</Text>
                  </View>
                  <View>
                    <Text style={styles.authorName}>{post.profiles[0]?.nickname ?? '익명'}</Text>
                    <Text style={styles.date}>{formatDate(post.created_at)}</Text>
                  </View>
                </View>

                {post.caption ? (
                  <>
                    <View style={styles.captionDivider} />
                    <Text style={styles.caption}>{post.caption}</Text>
                  </>
                ) : null}
              </View>

              <View style={styles.bottomPad} />
            </ScrollView>

            {/* 좋아요 버튼 */}
            <View style={styles.likeBar}>
              <TouchableOpacity
                style={[styles.likeBtn, liked && styles.likeBtnActive]}
                activeOpacity={0.8}
                onPress={handleLike}
                disabled={liked}
              >
                <Text style={styles.likeEmoji}>{liked ? '❤️' : '🤍'}</Text>
                <Text style={[styles.likeText, liked && styles.likeTextActive]}>
                  {likeCount.toLocaleString()}
                </Text>
              </TouchableOpacity>
            </View>
          </>
        )}

      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#fff0f5' },
  safe: { flex: 1, backgroundColor: 'transparent' },

  /* 헤더 */
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(255,255,255,0.78)',
    borderBottomWidth: 1.5,
    borderBottomColor: 'rgba(255,133,161,0.25)',
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  backBtn: { width: 60 },
  backText: { fontSize: 14, fontWeight: '900', color: '#ff2d55' },
  headerTitle: { fontSize: 17, fontWeight: '900', color: '#1a0010' },
  headerRight: { width: 60 },

  /* 상태 */
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 },
  loadingText: { fontSize: 14, fontWeight: '700', color: '#c2185b' },
  errorEmoji: { fontSize: 48 },
  errorText: { fontSize: 14, fontWeight: '700', color: '#ff2d55', textAlign: 'center' },

  /* 스크롤 */
  scroll: { flex: 1 },
  scrollContent: { paddingBottom: 16 },

  /* 이미지 */
  image: {
    width: SCREEN_WIDTH,
    height: SCREEN_WIDTH,
    backgroundColor: '#fce4ec',
  },

  /* 정보 카드 */
  infoCard: {
    backgroundColor: '#fff',
    marginHorizontal: 16,
    marginTop: 16,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1.5,
    borderColor: 'rgba(255,133,161,0.3)',
    shadowColor: '#ff85a1',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 3,
    gap: 12,
  },
  authorRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  authorBadge: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#fce4ec',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'rgba(255,133,161,0.4)',
  },
  authorEmoji: { fontSize: 20 },
  authorName: { fontSize: 15, fontWeight: '900', color: '#1a0010' },
  date: { fontSize: 12, fontWeight: '600', color: '#aaa', marginTop: 1 },
  captionDivider: { height: 1, backgroundColor: '#fce4ec' },
  caption: { fontSize: 15, fontWeight: '600', color: '#333', lineHeight: 22 },

  bottomPad: { height: 80 },

  /* 좋아요 */
  likeBar: { position: 'absolute', bottom: 24, alignSelf: 'center' },
  likeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#fff',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 32,
    borderWidth: 2,
    borderColor: 'rgba(255,133,161,0.6)',
    shadowColor: '#ff85a1',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 8,
    elevation: 4,
  },
  likeBtnActive: { backgroundColor: '#ffe4ec', borderColor: '#ff2d55' },
  likeEmoji: { fontSize: 22 },
  likeText: { fontSize: 16, fontWeight: '900', color: '#555' },
  likeTextActive: { color: '#ff2d55' },
});
