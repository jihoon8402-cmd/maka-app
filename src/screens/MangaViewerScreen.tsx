import React, { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  ScrollView, Image, ActivityIndicator, Dimensions, Alert, Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { MainStackParamList } from '../navigation/types';
import { supabase } from '../services/supabase';
import { showReportDialog } from '../utils/report';
import { PIX, FONT } from '../theme/arcade';

type Nav   = StackNavigationProp<MainStackParamList>;
type Route = RouteProp<MainStackParamList, 'MangaViewer'>;

const SCREEN_WIDTH = Dimensions.get('window').width;
const MIN_INK = '#171717';
const MIN_LINE = '#ECECEC';
const MIN_SUB = '#8A8A8E';
const MIN_BG = '#FAFAF9';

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
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (user) supabase.from('profiles').select('is_admin').eq('id', user.id).maybeSingle()
        .then(({ data }) => setIsAdmin(data?.is_admin === true));
    });
    (async () => {
      const { data, error: dbErr } = await supabase
        .from('mangas')
        .select('id, title, author, images, likes')
        .eq('id', params.id)
        .single();

      if (dbErr) { setError(dbErr.message); }
      else {
        const m = data as MangaDetail;
        setManga(m);
        setLikeCount(m.likes);
      }
      setLoading(false);
    })();
  }, [params.id]);

  async function handleLike() {
    if (!manga || liked) return;
    setLiked(true);
    setLikeCount(likeCount + 1);
    const { data } = await supabase.rpc('increment_counter', { p_table: 'mangas', p_id: manga.id });
    if (data?.value != null) setLikeCount(data.value);
  }

  async function handleDelete() {
    Alert.alert('만화 삭제', '이 만화를 정말 삭제하시겠습니까?', [
      { text: '취소', style: 'cancel' },
      { text: '삭제', style: 'destructive', onPress: async () => {
        const { error } = await supabase.rpc('admin_delete_post', { p_table: 'mangas', p_id: params.id });
        if (error) Alert.alert('삭제 실패', error.message);
        else navigation.goBack();
      }},
    ]);
  }

  function handleReport() {
    if (manga) showReportDialog('manga', manga.id);
  }

  return (
    <View style={styles.root}>
      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>

        {/* 헤더 */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBox}>
            <Text style={styles.backIcon}>◀</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>글 읽기</Text>
        </View>

        {loading && (
          <View style={styles.center}>
            <ActivityIndicator size="large" color={MIN_INK} />
          </View>
        )}

        {!loading && error && (
          <View style={styles.center}>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        )}

        {!loading && manga && (
          <>
            <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent}
              showsVerticalScrollIndicator={false}>

              <Text style={styles.title}>{manga.title}</Text>
              <Text style={styles.meta}>✏️ {manga.author}</Text>

              <View style={styles.divider} />

              {manga.images.length > 0 ? (
                manga.images.map((uri, idx) => (
                  <Image key={idx} source={{ uri }} style={styles.comicImage} resizeMode="contain" />
                ))
              ) : (
                <View style={styles.noImage}>
                  <Text style={{ fontSize: 48 }}>🖼️</Text>
                  <Text style={{ fontSize: 14, color: MIN_SUB }}>이미지가 없어요</Text>
                </View>
              )}
            </ScrollView>

            {/* 하단 바 */}
            <View style={styles.bottomBar}>
              <TouchableOpacity style={styles.bottomAction} onPress={handleLike} disabled={liked}>
                <Text style={styles.bottomActionText}>{liked ? '♥' : '♡'}</Text>
                <Text style={styles.bottomActionBold}>{likeCount}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.bottomReport}
                onPress={isAdmin ? handleDelete : handleReport}>
                <Text style={isAdmin ? styles.bottomDeleteText : styles.bottomReportText}>
                  {isAdmin ? '삭제' : '⚑ 신고'}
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
  root: { flex: 1, backgroundColor: MIN_BG },
  safe: { flex: 1 },

  header: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1, borderBottomColor: MIN_LINE,
    paddingHorizontal: 16, paddingVertical: 14, gap: 10,
  },
  backBox: {
    width: 34, height: 34,
    backgroundColor: PIX.ink,
    alignItems: 'center', justifyContent: 'center',
    ...Platform.select({
      ios: { shadowColor: PIX.ink, shadowOffset: { width: 2, height: 2 }, shadowOpacity: 1, shadowRadius: 0 },
      android: { elevation: 2 },
    }),
  },
  backIcon: { fontFamily: FONT.pixEN, fontSize: 13, color: '#FFFFFF' },
  headerTitle: { fontFamily: FONT.pixKR, fontSize: 14, color: PIX.ink, flex: 1 },

  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10 },
  errorText: { fontSize: 14, fontWeight: '600', color: '#E53935' },

  scroll: { flex: 1 },
  scrollContent: { paddingHorizontal: 20, paddingTop: 22, paddingBottom: 100 },

  title: { fontWeight: '800', fontSize: 20, color: MIN_INK, lineHeight: 28 },
  meta: { fontSize: 12.5, color: MIN_SUB, marginTop: 10 },
  divider: { height: 1, backgroundColor: MIN_LINE, marginVertical: 18 },

  comicImage: {
    width: SCREEN_WIDTH - 40,
    height: (SCREEN_WIDTH - 40) * (4 / 3),
    backgroundColor: '#fff',
    borderRadius: 4,
    marginBottom: 4,
  },
  noImage: { height: 240, alignItems: 'center', justifyContent: 'center', gap: 10 },

  bottomBar: {
    backgroundColor: '#FFFFFF', borderTopWidth: 1, borderTopColor: MIN_LINE,
    paddingHorizontal: 20, paddingVertical: 10,
    flexDirection: 'row', alignItems: 'center', gap: 18,
  },
  bottomAction: {
    flexDirection: 'row', alignItems: 'center', gap: 7,
    paddingHorizontal: 14, paddingVertical: 10,
    borderRadius: 24, backgroundColor: '#F5F5F4',
  },
  bottomActionText: { fontSize: 20, color: MIN_INK },
  bottomActionBold: { fontSize: 16, fontWeight: '700', color: MIN_INK },
  bottomReport: { marginLeft: 'auto' },
  bottomReportText: { fontSize: 13, color: MIN_SUB },
  bottomDeleteText: { fontSize: 13, color: '#E53935', fontWeight: '700' },
});
