import React, { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  ScrollView, Image, ActivityIndicator, Dimensions, Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { MainStackParamList } from '../navigation/types';
import { supabase } from '../services/supabase';
import { showReportDialog } from '../utils/report';
import { MK, FONT, SHADOW } from '../theme/arcade';
import { MASCOT } from '../theme/mascot';
import { ReadHeader, AuthorRow, ReactionRow, readStyles as r } from '../components/Read';
import { toast } from '../components/Toast';
import { appAlert } from '../components/Dialog';

type Nav   = StackNavigationProp<MainStackParamList>;
type Route = RouteProp<MainStackParamList, 'MangaViewer'>;

const SCREEN_WIDTH = Dimensions.get('window').width;
const MIN_INK = MK.ink;
const MIN_LINE = MK.line;
const MIN_SUB = MK.sub;
const MIN_BG = MK.bg;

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
    appAlert('만화 삭제', '이 만화를 정말 삭제하시겠습니까?', [
      { text: '취소', style: 'cancel' },
      { text: '삭제', style: 'destructive', onPress: async () => {
        const { error } = await supabase.rpc('admin_delete_post', { p_table: 'mangas', p_id: params.id });
        if (error) toast('삭제하지 못했어요. 잠시 후 다시 해 주세요', 'error');
        else navigation.goBack();
      }},
    ]);
  }

  function handleReport() {
    if (manga) showReportDialog('manga', manga.id);
  }

  return (
    <View style={r.root}>
      <SafeAreaView style={{ flex: 1 }} edges={['top', 'bottom']}>
        <ReadHeader board="4컷 만화" color="#FFE08A" onBack={() => navigation.goBack()} />

        {loading && <View style={styles.center}><ActivityIndicator size="large" color={MK.primary} /></View>}
        {!loading && error && <View style={styles.center}><Text style={styles.errorText}>{error}</Text></View>}

        {!loading && manga && (
          <ScrollView style={{ flex: 1 }} contentContainerStyle={r.content} showsVerticalScrollIndicator={false}>
            <Text style={[r.title, { marginTop: 0 }]}>{manga.title}</Text>
            <AuthorRow name={manga.author} date="마카 만화" />

            <View style={{ marginTop: 20, gap: 12 }}>
              {manga.images.length > 0 ? (
                manga.images.map((uri, idx) => (
                  <Image key={idx} source={{ uri }} style={styles.comicImage} resizeMode="contain" />
                ))
              ) : (
                <View style={styles.noImage}>
                  <Image source={MASCOT.comic} style={{ width: 120, height: 120 }} resizeMode="contain" />
                  <Text style={{ fontSize: 14, color: MK.sub }}>아직 그림이 올라오지 않았어요</Text>
                </View>
              )}
            </View>

            <ReactionRow liked={liked} likeCount={likeCount} onLike={handleLike}
              isAdmin={isAdmin} onReport={handleReport} onDelete={handleDelete} />
          </ScrollView>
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
    paddingHorizontal: 12, paddingVertical: 10, gap: 8,
  },
  backBox: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: '#F1EEFF',
    alignItems: 'center', justifyContent: 'center',
  },
  backIcon: { fontSize: 28, lineHeight: 30, marginTop: -2, color: MK.primary },
  headerTitle: { fontFamily: FONT.kr, fontSize: 19, color: MK.ink, flex: 1 },

  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10 },
  errorText: { fontSize: 14, fontWeight: '600', color: '#E53935' },

  scroll: { flex: 1 },
  scrollContent: { paddingHorizontal: 20, paddingTop: 22, paddingBottom: 100 },

  title: { fontFamily: FONT.kr, fontSize: 22, color: MIN_INK, lineHeight: 30 },
  meta: { fontSize: 12.5, color: MIN_SUB, marginTop: 10 },
  divider: { height: 1, backgroundColor: MIN_LINE, marginVertical: 18 },

  comicImage: {
    width: SCREEN_WIDTH - 44,
    height: (SCREEN_WIDTH - 44) * (4 / 3),
    backgroundColor: '#FAF9FF',
    borderRadius: 16,
  },
  noImage: { height: 240, alignItems: 'center', justifyContent: 'center', gap: 10, borderRadius: 18, backgroundColor: '#FFF9E6' },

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
