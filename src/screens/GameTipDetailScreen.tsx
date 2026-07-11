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
import AnimatedBackground from '../components/AnimatedBackground';
import { showReportDialog } from '../utils/report';

type Nav   = StackNavigationProp<MainStackParamList>;
type Route = RouteProp<MainStackParamList, 'GameTipDetail'>;

const GAME_TAG_COLORS: Record<string, string> = {
  '마인크래프트': '#4caf50',
  '브롤스타즈':   '#ff9800',
  '로블록스':     '#e53935',
  '포트나이트':   '#5c6bc0',
  '기타':         '#7986cb',
};
function gameTagColor(name: string): string {
  return GAME_TAG_COLORS[name] ?? '#7986cb';
}

const SCREEN_WIDTH = Dimensions.get('window').width;

interface GameTipDetail {
  id: string;
  title: string;
  game_name: string;
  content: string;
  image_url: string | null;
  views: number;
  likes: number;
  created_at: string;
  profiles: { nickname: string }[];
}

function formatDate(iso: string): string {
  const d = new Date(iso);
  return `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`;
}

export default function GameTipDetailScreen() {
  const navigation = useNavigation<Nav>();
  const { params } = useRoute<Route>();

  const [tip, setTip]         = useState<GameTipDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState<string | null>(null);
  const [liked, setLiked]     = useState(false);
  const [likeCount, setLikeCount] = useState(0);

  useEffect(() => {
    async function fetchTip() {
      const { data, error: dbErr } = await supabase
        .from('game_tips')
        .select('id, title, game_name, content, image_url, views, likes, created_at, profiles!game_tips_author_id_profiles_fkey(nickname)')
        .eq('id', params.id)
        .single();

      if (dbErr) {
        setError(dbErr.message);
      } else {
        const t = data as GameTipDetail;
        setTip(t);
        setLikeCount(t.likes);
        // 조회수 증가 (RPC로 처리 — RLS 우회)
        await supabase.rpc('increment_counter', { p_table: 'game_tips', p_id: t.id, p_column: 'views' });
      }
      setLoading(false);
    }
    fetchTip();
  }, [params.id]);

  async function handleLike() {
    if (!tip || liked) return;
    setLiked(true);
    setLikeCount(likeCount + 1);
    const { data } = await supabase.rpc('increment_counter', { p_table: 'game_tips', p_id: tip.id });
    if (data?.value != null) setLikeCount(data.value);
  }

  function handleReport() {
    if (tip) showReportDialog('game_tip', tip.id);
  }

  return (
    <View style={styles.root}>
      <AnimatedBackground bgColor="#f0f4ff" textColor="#c5d0e8" />

      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>

        {/* 헤더 */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <Text style={styles.backText}>← 뒤로</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle} numberOfLines={1}>게임 팁</Text>
          <TouchableOpacity onPress={handleReport} style={styles.headerRight}>
            <Text style={{ fontSize: 12, fontWeight: '700', color: '#c0c8e0', textAlign: 'right' }}>신고</Text>
          </TouchableOpacity>
        </View>

        {/* 로딩 */}
        {loading && (
          <View style={styles.center}>
            <ActivityIndicator size="large" color="#00c853" />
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
        {!loading && tip && (
          <>
            <ScrollView
              style={styles.scroll}
              contentContainerStyle={styles.scrollContent}
              showsVerticalScrollIndicator={false}
            >
              {/* 제목 영역 */}
              <View style={styles.titleSection}>
                <View style={[styles.gameTag, { backgroundColor: gameTagColor(tip.game_name) }]}>
                  <Text style={styles.gameTagText}>{tip.game_name}</Text>
                </View>
                <Text style={styles.title}>{tip.title}</Text>
                <View style={styles.metaRow}>
                  <Text style={styles.metaText}>{tip.profiles[0]?.nickname ?? '익명'}</Text>
                  <Text style={styles.metaDot}>·</Text>
                  <Text style={styles.metaText}>{formatDate(tip.created_at)}</Text>
                  <Text style={styles.metaDot}>·</Text>
                  <Text style={styles.metaText}>👁 {tip.views}</Text>
                </View>
              </View>

              <View style={styles.divider} />

              {/* 이미지 */}
              {tip.image_url && (
                <Image
                  source={{ uri: tip.image_url }}
                  style={styles.image}
                  resizeMode="cover"
                />
              )}

              {/* 본문 */}
              <View style={styles.contentWrap}>
                <Text style={styles.content}>{tip.content}</Text>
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
  root: { flex: 1, backgroundColor: '#f0f4ff' },
  safe: { flex: 1, backgroundColor: 'transparent' },

  /* 헤더 */
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#5c6bc0',
    borderBottomWidth: 0,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  backBtn: { width: 60 },
  backText: { fontSize: 14, fontWeight: '900', color: '#ffffff' },
  headerTitle: { flex: 1, fontSize: 16, fontWeight: '900', color: '#ffffff', textAlign: 'center' },
  headerRight: { width: 60 },

  /* 상태 */
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 },
  loadingText: { fontSize: 14, fontWeight: '700', color: '#5c6bc0' },
  errorEmoji: { fontSize: 48 },
  errorText: { fontSize: 14, fontWeight: '700', color: '#e53935', textAlign: 'center' },

  /* 스크롤 */
  scroll: { flex: 1 },
  scrollContent: { paddingBottom: 16 },

  /* 제목 영역 */
  titleSection: {
    paddingHorizontal: 18,
    paddingVertical: 18,
    backgroundColor: '#ffffff',
    gap: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#dde3f0',
  },
  gameTag: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
    alignSelf: 'flex-start',
  },
  gameTagText: { fontSize: 12, fontWeight: '900', color: '#fff' },
  title: { fontSize: 20, fontWeight: '900', color: '#2c3060', lineHeight: 28 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  metaText: { fontSize: 12, fontWeight: '600', color: '#6672a0' },
  metaDot: { fontSize: 12, color: '#c0c8e0' },

  divider: { height: 1.5, backgroundColor: '#dde3f0' },

  /* 이미지 */
  image: {
    width: SCREEN_WIDTH,
    height: SCREEN_WIDTH * 0.6,
    backgroundColor: '#dde3f0',
  },

  /* 본문 */
  contentWrap: { padding: 18, backgroundColor: '#ffffff' },
  content: {
    fontSize: 15,
    fontWeight: '500',
    color: '#2c3060',
    lineHeight: 24,
  },

  bottomPad: { height: 80 },

  /* 좋아요 */
  likeBar: { position: 'absolute', bottom: 24, alignSelf: 'center' },
  likeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#ffffff',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 32,
    borderWidth: 2,
    borderColor: '#5c6bc0',
    shadowColor: '#5c6bc0',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  likeBtnActive: { backgroundColor: '#ffe4ec', borderColor: '#ff2d55' },
  likeEmoji: { fontSize: 22 },
  likeText: { fontSize: 16, fontWeight: '900', color: '#2c3060' },
  likeTextActive: { color: '#ff2d55' },
});
