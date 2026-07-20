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
    Alert.alert('글 삭제', '이 글을 정말 삭제하시겠습니까?', [
      { text: '취소', style: 'cancel' },
      { text: '삭제', style: 'destructive', onPress: async () => {
        const { data, error } = await supabase.rpc('admin_delete_post', { p_table: 'tips', p_id: params.id });
        if (error) Alert.alert('삭제 실패', error.message);
        else navigation.goBack();
      }},
    ]);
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

        {!loading && tip && (
          <>
            <ScrollView style={d.scroll} contentContainerStyle={d.scrollContent}
              showsVerticalScrollIndicator={false}>

              <Text style={d.title}>{tip.title}</Text>
              <View style={d.metaRow}>
                <Text style={d.metaText}>{tip.profiles[0]?.nickname ?? '익명'}</Text>
                <Text style={d.metaDot}>·</Text>
                <Text style={d.metaText}>{formatDate(tip.created_at)}</Text>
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
