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
type Route = RouteProp<MainStackParamList, 'TipDetail'>;

interface Tip {
  id: string; title: string; category: string;
  content: string; image_url: string | null;
  likes: number; created_at: string;
  profiles: { nickname: string }[];
}

function formatDate(iso: string) {
  const dt = new Date(iso);
  return `${dt.getFullYear()}.${String(dt.getMonth()+1).padStart(2,'0')}.${String(dt.getDate()).padStart(2,'0')}`;
}

export default function TipDetailScreen() {
  const navigation = useNavigation<Nav>();
  const { params } = useRoute<Route>();
  const [tip, setTip]         = useState<Tip | null>(null);
  const [loading, setLoading] = useState(true);
  const [liked, setLiked]     = useState(false);
  const [likeCount, setLikeCount] = useState(0);
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (user) supabase.from('profiles').select('is_admin').eq('id', user.id).maybeSingle()
        .then(({ data }) => setIsAdmin(data?.is_admin === true));
    });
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

  async function handleDelete() {
    appAlert('글 삭제', '이 글을 정말 삭제하시겠습니까?', [
      { text: '취소', style: 'cancel' },
      { text: '삭제', style: 'destructive', onPress: async () => {
        const { data, error } = await supabase.rpc('admin_delete_post', { p_table: 'tips', p_id: params.id });
        if (error) toast('삭제하지 못했어요. 잠시 후 다시 해 주세요', 'error');
        else navigation.goBack();
      }},
    ]);
  }

  return (
    <View style={r.root}>
      <SafeAreaView style={{ flex: 1 }} edges={['top', 'bottom']}>
        <ReadHeader board="상식 · 꿀팁" color={BOARD_SIG.tip} onBack={() => navigation.goBack()} />

        {loading && <View style={d.center}><ActivityIndicator size="large" color="#4B3F8C" /></View>}

        {!loading && tip && (
          <ScrollView style={{ flex: 1 }} contentContainerStyle={r.content} showsVerticalScrollIndicator={false}>
            {!!tip.category && <Chip label={tip.category} color={CAT_COLORS.tip[tip.category] ?? BOARD_SIG.tip} />}
            <Text style={r.title}>{tip.title}</Text>
            <AuthorRow name={tip.profiles[0]?.nickname} date={formatDate(tip.created_at)} />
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
