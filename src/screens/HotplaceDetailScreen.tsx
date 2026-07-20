import React, { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  ScrollView, Image, ActivityIndicator, Dimensions, Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { MainStackParamList } from '../navigation/types';
import { supabase } from '../services/supabase';
import { showReportDialog } from '../utils/report';

type Nav   = StackNavigationProp<MainStackParamList>;
type Route = RouteProp<MainStackParamList, 'HotplaceDetail'>;

const SCREEN_WIDTH = Dimensions.get('window').width;

interface HotplaceDetail {
  id: string;
  name: string;
  region: string;
  address: string | null;
  description: string | null;
  image_url: string | null;
  travel_tip: string | null;
  likes: number;
}

export default function HotplaceDetailScreen() {
  const navigation = useNavigation<Nav>();
  const { params } = useRoute<Route>();

  const [place, setPlace]       = useState<HotplaceDetail | null>(null);
  const [loading, setLoading]   = useState(true);
  const [error, setError]       = useState<string | null>(null);
  const [liked, setLiked]       = useState(false);
  const [likeCount, setLikeCount] = useState(0);
  const [isAdmin, setIsAdmin]   = useState(false);

  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (user) supabase.from('profiles').select('is_admin').eq('id', user.id).maybeSingle()
        .then(({ data }) => setIsAdmin(data?.is_admin === true));
    });
    async function fetchPlace() {
      const { data, error: dbErr } = await supabase
        .from('hotplaces')
        .select('id, name, region, address, description, image_url, travel_tip, likes')
        .eq('id', params.id)
        .single();

      if (dbErr) {
        setError(dbErr.message);
      } else {
        const p = data as HotplaceDetail;
        setPlace(p);
        setLikeCount(p.likes ?? 0);
      }
      setLoading(false);
    }
    fetchPlace();
  }, [params.id]);

  async function handleLike() {
    if (!place || liked) return;
    setLiked(true);
    setLikeCount(likeCount + 1);
    const { data } = await supabase.rpc('increment_counter', { p_table: 'hotplaces', p_id: place.id });
    if (data?.value != null) setLikeCount(data.value);
  }

  function handleReport() {
    if (place) showReportDialog('hotplace', place.id);
  }

  async function handleDelete() {
    Alert.alert('글 삭제', '이 글을 정말 삭제하시겠습니까?', [
      { text: '취소', style: 'cancel' },
      { text: '삭제', style: 'destructive', onPress: async () => {
        const { data, error } = await supabase.rpc('admin_delete_post', { p_table: 'hotplaces', p_id: params.id });
        if (error) Alert.alert('삭제 실패', error.message);
        else navigation.goBack();
      }},
    ]);
  }

  return (
    <View style={styles.root}>
      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>

        {/* 헤더 */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <Text style={styles.backText}>← 뒤로</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle} numberOfLines={1}>핫플 &amp; 여행</Text>
          {isAdmin ? (
            <TouchableOpacity onPress={handleDelete} style={styles.headerRight}>
              <Text style={{ fontSize: 12, fontWeight: '700', color: '#E53935', textAlign: 'right' }}>삭제</Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity onPress={handleReport} style={styles.headerRight}>
              <Text style={{ fontSize: 12, fontWeight: '700', color: '#5a7a9a', textAlign: 'right' }}>신고</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* 로딩 */}
        {loading && (
          <View style={styles.center}>
            <ActivityIndicator size="large" color="#2e86c1" />
            <Text style={styles.loadingText}>불러오는 중...</Text>
          </View>
        )}

        {/* 에러 */}
        {!loading && error && (
          <View style={styles.center}>
            <Text style={styles.stateEmoji}>😢</Text>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        )}

        {/* 본문 */}
        {!loading && place && (
          <>
            <ScrollView
              style={styles.scroll}
              contentContainerStyle={styles.scrollContent}
              showsVerticalScrollIndicator={false}
            >
              {/* 대표 이미지 */}
              {place.image_url ? (
                <Image
                  source={{ uri: place.image_url }}
                  style={styles.heroImage}
                  resizeMode="cover"
                />
              ) : (
                <View style={[styles.heroImage, styles.heroImagePlaceholder]}>
                  <Text style={styles.heroEmoji}>🗺️</Text>
                </View>
              )}

              {/* 정보 영역 */}
              <View style={styles.infoSection}>
                <View style={styles.infoTop}>
                  <View style={styles.regionTag}>
                    <Text style={styles.regionTagText}>{place.region}</Text>
                  </View>
                </View>
                <Text style={styles.placeName}>{place.name}</Text>
                {place.address ? (
                  <View style={styles.addressRow}>
                    <Text style={styles.addressIcon}>📍</Text>
                    <Text style={styles.addressText}>{place.address}</Text>
                  </View>
                ) : null}
              </View>

              <View style={styles.divider} />

              {/* 설명 본문 */}
              {place.description ? (
                <View style={styles.descSection}>
                  <Text style={styles.sectionLabel}>소개</Text>
                  <Text style={styles.descText}>{place.description}</Text>
                </View>
              ) : null}

              {/* 여행 동선 추천 */}
              {place.travel_tip ? (
                <>
                  <View style={styles.divider} />
                  <View style={styles.travelTipSection}>
                    <Text style={styles.travelTipLabel}>🧭 여행 동선 추천</Text>
                    <Text style={styles.travelTipText}>{place.travel_tip}</Text>
                  </View>
                </>
              ) : null}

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
  root: { flex: 1, backgroundColor: '#e6f3ff' },
  safe: { flex: 1, backgroundColor: 'transparent' },

  /* 헤더 */
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(255,255,255,0.9)',
    borderBottomWidth: 1.5,
    borderBottomColor: '#b8d8f0',
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  backBtn: { width: 60 },
  backText: { fontSize: 14, fontWeight: '900', color: '#2e86c1' },
  headerTitle: { flex: 1, fontSize: 16, fontWeight: '900', color: '#1a3a5c', textAlign: 'center' },
  headerRight: { width: 60 },

  /* 상태 */
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 },
  loadingText: { fontSize: 14, fontWeight: '700', color: '#2e86c1' },
  stateEmoji: { fontSize: 48 },
  errorText: { fontSize: 14, fontWeight: '700', color: '#e74c3c', textAlign: 'center' },

  /* 스크롤 */
  scroll: { flex: 1 },
  scrollContent: { paddingBottom: 16 },

  /* 히어로 이미지 */
  heroImage: {
    width: SCREEN_WIDTH,
    height: SCREEN_WIDTH * 0.62,
  },
  heroImagePlaceholder: {
    backgroundColor: '#c8e4f5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroEmoji: { fontSize: 64 },

  /* 정보 */
  infoSection: {
    backgroundColor: '#ffffff',
    paddingHorizontal: 18,
    paddingVertical: 16,
    gap: 8,
  },
  infoTop: { flexDirection: 'row' },
  regionTag: {
    backgroundColor: '#2e86c1',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
    alignSelf: 'flex-start',
  },
  regionTagText: { fontSize: 12, fontWeight: '900', color: '#ffffff' },
  placeName: { fontSize: 22, fontWeight: '900', color: '#1a3a5c', lineHeight: 30 },
  addressRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 4 },
  addressIcon: { fontSize: 14, marginTop: 1 },
  addressText: { fontSize: 13, fontWeight: '600', color: '#5a7a9a', flex: 1, lineHeight: 19 },

  divider: { height: 1.5, backgroundColor: '#d0e8f8' },

  /* 설명 */
  descSection: {
    backgroundColor: '#ffffff',
    paddingHorizontal: 18,
    paddingVertical: 16,
    gap: 8,
  },
  sectionLabel: { fontSize: 13, fontWeight: '900', color: '#2e86c1', letterSpacing: 0.5 },
  descText: { fontSize: 15, fontWeight: '500', color: '#1a3a5c', lineHeight: 24 },

  /* 여행 동선 */
  travelTipSection: {
    backgroundColor: '#f0f8ff',
    paddingHorizontal: 18,
    paddingVertical: 16,
    gap: 10,
    borderLeftWidth: 4,
    borderLeftColor: '#2e86c1',
    marginHorizontal: 12,
    marginTop: 12,
    borderRadius: 8,
  },
  travelTipLabel: { fontSize: 14, fontWeight: '900', color: '#1a3a5c' },
  travelTipText: { fontSize: 14, fontWeight: '500', color: '#2c5f80', lineHeight: 22 },

  bottomPad: { height: 90 },

  /* 좋아요 */
  likeBar: { position: 'absolute', bottom: 24, alignSelf: 'center' },
  likeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#ffffff',
    paddingHorizontal: 28,
    paddingVertical: 13,
    borderRadius: 32,
    borderWidth: 2,
    borderColor: '#2e86c1',
    shadowColor: '#2e86c1',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 8,
    elevation: 4,
  },
  likeBtnActive: { backgroundColor: '#fff0f3', borderColor: '#e74c3c' },
  likeEmoji: { fontSize: 22 },
  likeText: { fontSize: 16, fontWeight: '900', color: '#1a3a5c' },
  likeTextActive: { color: '#e74c3c' },
});
