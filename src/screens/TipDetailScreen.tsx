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

type Nav   = StackNavigationProp<MainStackParamList>;
type Route = RouteProp<MainStackParamList, 'TipDetail'>;

const SW = Dimensions.get('window').width;
const CAT_COLORS: Record<string, string> = {
  '공부': '#4dd0e1', '생활': '#aed581', '요리': '#ffcc80',
  '게임': '#80cbc4', '기타': '#ce93d8',
};

interface Tip {
  id: string; title: string; category: string;
  content: string; image_url: string | null;
  likes: number; created_at: string;
  profiles: { nickname: string }[];
}

function formatDate(iso: string) {
  const d = new Date(iso);
  return `${d.getFullYear()}.${String(d.getMonth()+1).padStart(2,'0')}.${String(d.getDate()).padStart(2,'0')}`;
}

export default function TipDetailScreen() {
  const navigation = useNavigation<Nav>();
  const { params } = useRoute<Route>();
  const [tip, setTip]         = useState<Tip | null>(null);
  const [loading, setLoading] = useState(true);
  const [liked, setLiked]     = useState(false);
  const [likeCount, setLikeCount] = useState(0);

  useEffect(() => {
    (async () => {
      const { data } = await supabase
        .from('tips')
        .select('id, title, category, content, image_url, likes, created_at, profiles!tips_author_id_profiles_fkey(nickname)')
        .eq('id', params.id).single();
      if (data) { setTip(data as Tip); setLikeCount((data as Tip).likes); }
      setLoading(false);
    })();
  }, [params.id]);

  async function handleLike() {
    if (!tip || liked) return;
    setLiked(true);
    setLikeCount(c => c + 1);
    const { data } = await supabase.rpc('increment_counter', { p_table: 'tips', p_id: tip.id });
    if (data?.value != null) setLikeCount(data.value);
  }

  function handleReport() {
    if (tip) showReportDialog('tip', tip.id);
  }

  return (
    <View style={styles.root}>
      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <Text style={styles.backText}>← 뒤로</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle} numberOfLines={1}>흔한 꿀팁</Text>
          <TouchableOpacity onPress={handleReport} style={styles.headerRight}>
            <Text style={{ fontSize: 12, fontWeight: '700', color: '#6a8a9a', textAlign: 'right' }}>신고</Text>
          </TouchableOpacity>
        </View>

        {loading && <View style={styles.center}><ActivityIndicator size="large" color="#4dd0e1" /></View>}

        {!loading && tip && (
          <>
            <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent}
              showsVerticalScrollIndicator={false}>
              <View style={styles.infoSection}>
                <View style={[styles.catTag, { backgroundColor: CAT_COLORS[tip.category] ?? '#80deea' }]}>
                  <Text style={styles.catTagText}>{tip.category}</Text>
                </View>
                <Text style={styles.title}>{tip.title}</Text>
                <View style={styles.metaRow}>
                  <Text style={styles.metaText}>{tip.profiles[0]?.nickname ?? '익명'}</Text>
                  <Text style={styles.metaDot}>·</Text>
                  <Text style={styles.metaText}>{formatDate(tip.created_at)}</Text>
                </View>
              </View>
              <View style={styles.divider} />
              {tip.image_url ? (
                <Image source={{ uri: tip.image_url }} style={styles.image} resizeMode="cover" />
              ) : null}
              <View style={styles.contentSection}>
                <Text style={styles.content}>{tip.content}</Text>
              </View>
              <View style={{ height: 90 }} />
            </ScrollView>

            <View style={styles.likeBar}>
              <TouchableOpacity style={[styles.likeBtn, liked && styles.likeBtnActive]}
                onPress={handleLike} disabled={liked}>
                <Text style={styles.likeEmoji}>{liked ? '👍' : '👍'}</Text>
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
  root: { flex: 1, backgroundColor: '#1a3a4a' },
  safe: { flex: 1, backgroundColor: 'transparent' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: 'rgba(255,255,255,0.07)',
    borderBottomWidth: 1.5, borderBottomColor: 'rgba(255,255,255,0.1)',
    paddingHorizontal: 14, paddingVertical: 10,
  },
  backBtn: { width: 60 },
  backText: { fontSize: 14, fontWeight: '900', color: '#4dd0e1' },
  headerTitle: { flex: 1, fontSize: 16, fontWeight: '900', color: '#fff', textAlign: 'center' },
  headerRight: { width: 60 },
  scroll: { flex: 1 }, scrollContent: { paddingBottom: 16 },
  infoSection: { backgroundColor: '#fff', padding: 18, gap: 8 },
  catTag: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 6, alignSelf: 'flex-start' },
  catTagText: { fontSize: 12, fontWeight: '900', color: '#1a3a4a' },
  title: { fontSize: 20, fontWeight: '900', color: '#1a3a4a', lineHeight: 28 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  metaText: { fontSize: 12, fontWeight: '600', color: '#4a6a7a' },
  metaDot: { fontSize: 12, color: '#aabbc4' },
  divider: { height: 1.5, backgroundColor: 'rgba(26,58,74,0.1)' },
  image: { width: SW, height: SW * 0.55, backgroundColor: '#0d2030' },
  contentSection: { backgroundColor: '#fff', padding: 18 },
  content: { fontSize: 15, fontWeight: '500', color: '#1a3a4a', lineHeight: 24 },
  likeBar: { position: 'absolute', bottom: 24, alignSelf: 'center' },
  likeBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: '#fff', paddingHorizontal: 24, paddingVertical: 12,
    borderRadius: 32, borderWidth: 2, borderColor: '#4dd0e1',
    shadowColor: '#4dd0e1', shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4, shadowRadius: 8, elevation: 4,
  },
  likeBtnActive: { backgroundColor: '#e0f7fa', borderColor: '#00acc1' },
  likeEmoji: { fontSize: 22 },
  likeText: { fontSize: 16, fontWeight: '900', color: '#1a3a4a' },
  likeTextActive: { color: '#00acc1' },
});
