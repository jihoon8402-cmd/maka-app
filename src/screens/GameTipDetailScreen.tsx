import React, { useEffect, useState } from 'react';
import {
  View, Text, TouchableOpacity,
  ScrollView, Image, ActivityIndicator, } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { MainStackParamList } from '../navigation/types';
import { supabase } from '../services/supabase';
import { RichText } from '../utils/richText';
import { ReadHeader, Chip, AuthorRow, ReactionRow, readStyles as r } from '../components/Read';
import { BOARD_SIG, CAT_COLORS } from '../styles/listScreen';
import { showReportDialog } from '../utils/report';
import { detailStyles as d } from '../styles/detailScreen';
import { toast } from '../components/Toast';
import { appAlert } from '../components/Dialog';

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
    appAlert('글 삭제', '이 글을 정말 삭제하시겠습니까?', [
      { text: '취소', style: 'cancel' },
      { text: '삭제', style: 'destructive', onPress: async () => {
        const { data, error } = await supabase.rpc('admin_delete_post', { p_table: 'game_tips', p_id: params.id });
        if (error) toast('삭제하지 못했어요. 잠시 후 다시 해 주세요', 'error');
        else navigation.goBack();
      }},
    ]);
  }

  function handleReport() {
    if (tip) showReportDialog('game_tip', tip.id);
  }

  return (
    <View style={r.root}>
      <SafeAreaView style={{ flex: 1 }} edges={['top', 'bottom']}>
        <ReadHeader board="게임 소식 · 팁" color={BOARD_SIG.game} onBack={() => navigation.goBack()} />

        {loading && <View style={d.center}><ActivityIndicator size="large" color="#4B3F8C" /></View>}
        {!loading && error && <View style={d.center}><Text style={d.errorText}>{error}</Text></View>}

        {!loading && tip && (
          <ScrollView style={{ flex: 1 }} contentContainerStyle={r.content} showsVerticalScrollIndicator={false}>
            <View style={{ flexDirection: 'row', gap: 6 }}>
              {tip.is_official && <Chip label="공식" color="#FFE08A" ink="#6B4A00" />}
              {!!tip.game_name && <Chip label={tip.game_name} color={CAT_COLORS.game[tip.game_name] ?? BOARD_SIG.game} />}
            </View>
            <Text style={r.title}>{tip.title}</Text>
            <AuthorRow name={tip.profiles[0]?.nickname} official={tip.is_official} date={formatDate(tip.created_at)} views={tip.views} />
            <RichText style={r.body} text={tip.content} />
            {tip.image_url && <Image source={{ uri: tip.image_url }} style={r.image} resizeMode="cover" />}
            <ReactionRow liked={liked} likeCount={likeCount} onLike={handleLike}
              isAdmin={isAdmin} onReport={handleReport} onDelete={handleDelete} />
          </ScrollView>
        )}
      </SafeAreaView>
    </View>
  );
}
