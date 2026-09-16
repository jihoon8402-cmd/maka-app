import React, { useEffect, useState } from 'react';
import {
  View, Text, TouchableOpacity,
  ScrollView, Image, ActivityIndicator, Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { MainStackParamList } from '../navigation/types';
import { supabase } from '../services/supabase';
import { showReportDialog } from '../utils/report';
import { detailStyles as d } from '../styles/detailScreen';

type Nav   = StackNavigationProp<MainStackParamList>;
type Route = RouteProp<MainStackParamList, 'GameTipDetail'>;

interface GameTipDetail {
  id: string; title: string; game_name: string;
  content: string; image_url: string | null;
  views: number; likes: number; created_at: string;
  is_official: boolean;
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
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    checkAdmin();
    (async () => {
      const { data, error: dbErr } = await supabase
        .from('game_tips')
        .select('id, title, game_name, content, image_url, views, likes, created_at, is_official, profiles!game_tips_author_id_profiles_fkey(nickname)')
        .eq('id', params.id).single();

      if (dbErr) { setError(dbErr.message); }
      else {
        const t = data as GameTipDetail;
        setTip(t);
        setLikeCount(t.likes);
        await supabase.rpc('increment_counter', { p_table: 'game_tips', p_id: t.id, p_column: 'views' });
      }
      setLoading(false);
    })();
  }, [params.id]);

  async function checkAdmin() {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const { data } = await supabase.from('profiles').select('is_admin').eq('id', user.id).maybeSingle();
    setIsAdmin(data?.is_admin === true);
  }

  async function handleLike() {
    if (!tip || liked) return;
    setLiked(true);
    setLikeCount(likeCount + 1);
    const { data } = await supabase.rpc('increment_counter', { p_table: 'game_tips', p_id: tip.id });
    if (data?.value != null) setLikeCount(data.value);
  }

  async function handleDelete() {
    Alert.alert('글 삭제', '이 글을 정말 삭제하시겠습니까?', [
      { text: '취소', style: 'cancel' },
      { text: '삭제', style: 'destructive', onPress: async () => {
        const { data, error } = await supabase.rpc('admin_delete_post', { p_table: 'game_tips', p_id: params.id });
        if (error) Alert.alert('삭제 실패', error.message);
        else navigation.goBack();
      }},
    ]);
  }

  function handleReport() {
    if (tip) showReportDialog('game_tip', tip.id);
  }

  return (
    <View style={d.root}>
      <SafeAreaView style={d.safe} edges={['top', 'bottom']}>

        <View style={d.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={d.backBox}>
            <Text style={d.backIcon}>◀</Text>
          </TouchableOpacity>
          <Text style={d.headerTitle}>글 읽기</Text>
        </View>

        {loading && <View style={d.center}><ActivityIndicator size="large" color="#171717" /></View>}
        {!loading && error && <View style={d.center}><Text style={d.errorText}>{error}</Text></View>}

        {!loading && tip && (
          <>
            <ScrollView style={d.scroll} contentContainerStyle={d.scrollContent}
              showsVerticalScrollIndicator={false}>

              {tip.is_official && (
                <View style={{ alignSelf: 'flex-start', backgroundColor: '#FFD54F', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 4, borderWidth: 1.5, borderColor: '#E6BE00', marginBottom: 8 }}>
                  <Text style={{ fontSize: 11, fontWeight: '900', color: '#5C4A00' }}>공식 공략</Text>
                </View>
              )}
              <Text style={d.title}>{tip.title}</Text>
              <View style={d.metaRow}>
                <Text style={d.metaText}>{tip.is_official ? '마카 운영팀' : (tip.profiles[0]?.nickname ?? '익명')}</Text>
                <Text style={d.metaDot}>·</Text>
                <Text style={d.metaText}>{formatDate(tip.created_at)}</Text>
                <Text style={d.metaDot}>·</Text>
                <Text style={d.metaText}>👁 {tip.views}</Text>
              </View>

              <View style={d.divider} />

              <Text style={d.body}>{tip.content}</Text>

              {tip.image_url && (
                <Image source={{ uri: tip.image_url }} style={d.image} resizeMode="cover" />
              )}
            </ScrollView>

            {/* 하단 바 */}
            <View style={d.bottomBar}>
              <TouchableOpacity style={d.bottomAction} onPress={handleLike} disabled={liked}>
                <Text style={d.bottomActionText}>{liked ? '♥' : '♡'}</Text>
                <Text style={d.bottomActionBold}>{likeCount}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={d.bottomReport}
                onPress={isAdmin ? handleDelete : handleReport}>
                <Text style={isAdmin ? d.bottomDeleteText : d.bottomReportText}>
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
