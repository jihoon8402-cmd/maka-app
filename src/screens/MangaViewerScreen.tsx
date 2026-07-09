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

type Nav   = StackNavigationProp<MainStackParamList>;
type Route = RouteProp<MainStackParamList, 'MangaViewer'>;

const SCREEN_WIDTH = Dimensions.get('window').width;

interface MangaDetail {
  id: string;
  title: string;
  author: string;
  images: string[];
  likes: number;
}

export default function MangaViewerScreen() {
  const navigation  = useNavigation<Nav>();
  const { params }  = useRoute<Route>();

  const [manga, setManga]     = useState<MangaDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState<string | null>(null);
  const [liked, setLiked]     = useState(false);
  const [likeCount, setLikeCount] = useState(0);

  useEffect(() => {
    async function fetchManga() {
      const { data, error: dbErr } = await supabase
        .from('mangas')
        .select('id, title, author, images, likes')
        .eq('id', params.id)
        .single();

      if (dbErr) {
        setError(dbErr.message);
      } else {
        const m = data as MangaDetail;
        setManga(m);
        setLikeCount(m.likes);
      }
      setLoading(false);
    }
    fetchManga();
  }, [params.id]);

  async function handleLike() {
    if (!manga || liked) return;
    setLiked(true);
    setLikeCount(likeCount + 1);
    const { data } = await supabase.rpc('increment_counter', { p_table: 'mangas', p_id: manga.id });
    if (data?.value != null) setLikeCount(data.value);
  }

  return (
    <View style={styles.root}>
      <AnimatedBackground />

      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>

        {/* 헤더 */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <Text style={styles.backText}>← 뒤로</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle} numberOfLines={1}>{params.title}</Text>
          <View style={styles.headerRight} />
        </View>

        {/* 로딩 */}
        {loading && (
          <View style={styles.center}>
            <ActivityIndicator size="large" color="#ff2d55" />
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

        {/* 만화 뷰어 */}
        {!loading && manga && (
          <>
            <ScrollView
              style={styles.scroll}
              contentContainerStyle={styles.scrollContent}
              showsVerticalScrollIndicator={false}
            >
              {/* 작가 정보 */}
              <View style={styles.metaRow}>
                <Text style={styles.author}>✏️ {manga.author}</Text>
              </View>

              {/* 이미지 세로 나열 */}
              {manga.images.length > 0 ? (
                manga.images.map((uri, idx) => (
                  <Image
                    key={idx}
                    source={{ uri }}
                    style={styles.comicImage}
                    resizeMode="contain"
                  />
                ))
              ) : (
                <View style={styles.noImage}>
                  <Text style={styles.noImageEmoji}>🖼️</Text>
                  <Text style={styles.noImageText}>이미지가 없어요</Text>
                </View>
              )}

              <View style={styles.bottomPad} />
            </ScrollView>

            {/* 좋아요 버튼 — 하단 고정 */}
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
  root: { flex: 1, backgroundColor: '#e0fdf4' },
  safe: { flex: 1, backgroundColor: 'transparent' },

  /* 헤더 */
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(255,255,255,0.75)',
    borderBottomWidth: 1.5,
    borderBottomColor: 'rgba(0,0,0,0.15)',
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  backBtn: { width: 60 },
  backText: { fontSize: 14, fontWeight: '900', color: '#ff2d55' },
  headerTitle: {
    flex: 1,
    fontSize: 16,
    fontWeight: '900',
    color: '#000',
    letterSpacing: 0.5,
    textAlign: 'center',
  },
  headerRight: { width: 60 },

  /* 상태 */
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 },
  loadingText: { fontSize: 14, fontWeight: '700', color: '#555' },
  errorEmoji: { fontSize: 48 },
  errorText: { fontSize: 14, fontWeight: '700', color: '#ff2d55', textAlign: 'center' },

  /* 스크롤 */
  scroll: { flex: 1 },
  scrollContent: { paddingBottom: 16 },

  /* 작가 */
  metaRow: {
    paddingHorizontal: 18,
    paddingVertical: 10,
    backgroundColor: 'rgba(255,255,255,0.6)',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0,0,0,0.08)',
  },
  author: { fontSize: 13, fontWeight: '700', color: '#555' },

  /* 이미지 */
  comicImage: {
    width: SCREEN_WIDTH,
    height: SCREEN_WIDTH * (4 / 3),
    backgroundColor: '#fff',
  },

  /* 이미지 없을 때 */
  noImage: {
    height: 240,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  noImageEmoji: { fontSize: 48 },
  noImageText: { fontSize: 14, fontWeight: '700', color: '#aaa' },

  bottomPad: { height: 80 },

  /* 좋아요 바 */
  likeBar: {
    position: 'absolute',
    bottom: 24,
    alignSelf: 'center',
  },
  likeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(255,255,255,0.92)',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 32,
    borderWidth: 2,
    borderColor: '#000',
    shadowColor: '#000',
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 4,
  },
  likeBtnActive: {
    backgroundColor: '#ffe4ec',
    borderColor: '#ff2d55',
  },
  likeEmoji: { fontSize: 22 },
  likeText: {
    fontSize: 16,
    fontWeight: '900',
    color: '#333',
  },
  likeTextActive: { color: '#ff2d55' },
});
