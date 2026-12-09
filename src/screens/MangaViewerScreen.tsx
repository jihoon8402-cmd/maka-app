// 4컷 만화 보기: 컷 그림 → 재밌어 → 다음 화 예고(연재) → 이전/다음 화 → 댓글
import React, { useCallback, useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, TextInput, ScrollView, Image, ActivityIndicator, Dimensions, Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { MainStackParamList } from '../navigation/types';
import { supabase } from '../services/supabase';
import { showReportDialog } from '../utils/report';
import { checkContent } from '../utils/contentFilter';
import { MK, FONT } from '../theme/arcade';
import { MASCOT } from '../theme/mascot';
import { ReadHeader, AuthorRow, ReactionRow, CommentItem, readStyles as r } from '../components/Read';
import { detailStyles as d } from '../styles/detailScreen';
import { toast } from '../components/Toast';
import { appAlert } from '../components/Dialog';
import { KIND_LABEL, MangaKind, fetchNextEpisode, kstDate, longDay } from '../services/manga';
import { KeyboardView } from '../components/KeyboardView';

type Nav   = StackNavigationProp<MainStackParamList>;
type Route = RouteProp<MainStackParamList, 'MangaViewer'>;

const W = Dimensions.get('window').width - 40;

interface MangaDetail {
  id: string; title: string; author: string; images: string[]; likes: number;
  kind: MangaKind | null; series_id: string | null; episode: number | null; publish_at: string;
}
type Cmt = { id: string; content: string; created_at: string; profiles: { nickname: string }[] };
type Nb = { id: string; title: string; episode: number | null } | null;

function timeAgo(iso: string) {
  const m = Math.floor((Date.now() - new Date(iso).getTime()) / 60000);
  if (m < 1) return '방금';
  if (m < 60) return `${m}분 전`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}시간 전`;
  const dd = Math.floor(h / 24);
  return dd < 7 ? `${dd}일 전` : new Date(iso).toLocaleDateString('ko-KR');
}

/** 그림 비율 그대로 보여주기 */
function ComicImage({ uri }: { uri: string }) {
  const [ratio, setRatio] = useState(1);
  useEffect(() => { Image.getSize(uri, (w, h) => w && h && setRatio(h / w), () => {}); }, [uri]);
  return <Image source={{ uri }} style={{ width: W, height: W * ratio, borderRadius: 14, backgroundColor: '#FAF9FF' }} resizeMode="contain" />;
}

export default function MangaViewerScreen() {
  const navigation = useNavigation<Nav>();
  const { params } = useRoute<Route>();

  const [manga, setManga] = useState<MangaDetail | null>(null);
  const [seriesTitle, setSeriesTitle] = useState('');
  const [next, setNext] = useState<{ episode: number | null; publish_at: string } | null>(null);
  const [prevEp, setPrevEp] = useState<Nb>(null);
  const [nextEp, setNextEp] = useState<Nb>(null);
  const [comments, setComments] = useState<Cmt[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [liked, setLiked] = useState(false);
  const [likeCount, setLikeCount] = useState(0);
  const [isAdmin, setIsAdmin] = useState(false);
  const [myId, setMyId] = useState<string | null>(null);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);

  const loadComments = useCallback(async () => {
    const { data } = await supabase.from('post_comments')
      .select('id, content, created_at, profiles!post_comments_author_id_profiles_fkey(nickname)')
      .eq('post_type', 'manga').eq('post_id', params.id).order('created_at', { ascending: true });
    setComments((data as any) ?? []);
  }, [params.id]);

  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (!user) return;
      setMyId(user.id);
      supabase.from('profiles').select('is_admin').eq('id', user.id).maybeSingle().then(({ data }) => setIsAdmin(data?.is_admin === true));
    });
    (async () => {
      const { data, error: dbErr } = await supabase.from('mangas')
        .select('id, title, author, images, likes, kind, series_id, episode, publish_at').eq('id', params.id).single();
      if (dbErr || !data) { setError('만화를 불러오지 못했어요'); setLoading(false); return; }
      const m = data as MangaDetail;
      setManga(m); setLikeCount(m.likes);
      setLoading(false);
      loadComments();
      if (m.series_id) {
        const [s, n, p, nx] = await Promise.all([
          supabase.from('manga_series').select('title').eq('id', m.series_id).maybeSingle(),
          fetchNextEpisode(m.series_id),
          m.episode ? supabase.from('mangas').select('id, title, episode').eq('series_id', m.series_id).eq('episode', m.episode - 1).maybeSingle() : Promise.resolve({ data: null }),
          m.episode ? supabase.from('mangas').select('id, title, episode').eq('series_id', m.series_id).eq('episode', m.episode + 1).maybeSingle() : Promise.resolve({ data: null }),
        ]);
        setSeriesTitle((s.data as any)?.title ?? '');
        setNext(n); setPrevEp((p as any).data ?? null); setNextEp((nx as any).data ?? null);
      }
    })();
  }, [params.id, loadComments]);

  async function handleLike() {
    if (!manga || liked) return;
    setLiked(true); setLikeCount(likeCount + 1);
    const { data } = await supabase.rpc('increment_counter', { p_table: 'mangas', p_id: manga.id });
    if (data?.value != null) setLikeCount(data.value);
  }

  function handleDelete() {
    appAlert('만화 삭제', '이 만화를 정말 삭제할까요?', [
      { text: '취소', style: 'cancel' },
      { text: '삭제', style: 'destructive', onPress: async () => {
        const { error: e } = await supabase.rpc('admin_delete_post', { p_table: 'mangas', p_id: params.id });
        if (e) toast('삭제하지 못했어요. 잠시 후 다시 해 주세요', 'error'); else navigation.goBack();
      } },
    ]);
  }

  async function send() {
    const t = text.trim();
    if (!t || !myId || sending) return;
    const chk = checkContent(t);
    if (!chk.ok) { toast(chk.reason ?? '쓸 수 없는 말이 있어요', 'error'); return; }
    setSending(true);
    const { error: e } = await supabase.from('post_comments').insert({ post_type: 'manga', post_id: params.id, author_id: myId, content: t });
    setSending(false);
    if (e) { toast('댓글을 올리지 못했어요. 잠시 후 다시 해 주세요', 'error'); return; }
    setText(''); loadComments();
  }

  const go = (n: Nb) => n && navigation.replace('MangaViewer', { id: n.id, title: n.title });
  const dday = next ? Math.max(0, Math.round((new Date(kstDate(next.publish_at) + 'T00:00:00Z').getTime() - new Date(kstDate(new Date()) + 'T00:00:00Z').getTime()) / 86400000)) : 0;
  const label = manga?.kind === 'series' && manga.episode ? `${seriesTitle || '연재'} · ${manga.episode}화` : manga?.kind ? KIND_LABEL[manga.kind] : '';

  return (
    <View style={r.root}>
      <SafeAreaView style={{ flex: 1 }} edges={['top', 'bottom']}>
        <ReadHeader board="4컷 만화" color="#FFE08A" onBack={() => navigation.goBack()} />

        {loading && <View style={s.center}><ActivityIndicator size="large" color={MK.primary} /></View>}
        {!loading && error && <View style={s.center}><Text style={{ color: MK.sub }}>{error}</Text></View>}

        {!loading && manga && (
          <KeyboardView style={{ flex: 1 }}>
            <ScrollView style={{ flex: 1 }} contentContainerStyle={r.content} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
              {!!label && <Text style={s.label}>{label}</Text>}
              <Text style={[r.title, { marginTop: 4 }]}>{manga.title}</Text>
              <AuthorRow name={manga.author} date={new Date(manga.publish_at).toLocaleDateString('ko-KR')} />

              <View style={{ marginTop: 20, gap: 10 }}>
                {manga.images.length > 0 ? manga.images.map((uri, i) => <ComicImage key={i} uri={uri} />) : (
                  <View style={s.noImage}>
                    <Image source={MASCOT.comic} style={{ width: 120, height: 120 }} resizeMode="contain" />
                    <Text style={{ fontSize: 14, color: MK.sub }}>아직 그림이 올라오지 않았어요</Text>
                  </View>
                )}
              </View>

              <ReactionRow liked={liked} likeCount={likeCount} onLike={handleLike} commentCount={comments.length}
                isAdmin={isAdmin} onReport={() => showReportDialog('manga', manga.id)} onDelete={handleDelete} />

              {manga.kind === 'series' && (
                <View style={s.teaser}>
                  <View style={{ flex: 1, gap: 5 }}>
                    <Text style={s.teaserTag}>다음 화 예고</Text>
                    <Text style={s.teaserTitle}>{next ? `${next.episode ?? ''}화 · ${longDay(kstDate(next.publish_at))} 공개` : '다음 화를 준비하고 있어요'}</Text>
                    {!!seriesTitle && <Text style={s.teaserSub}>{seriesTitle}은 매주 같은 요일에 올라와요</Text>}
                  </View>
                  {next && <Text style={s.dday}>{dday === 0 ? 'D-DAY' : `D-${dday}`}</Text>}
                </View>
              )}
              {manga.kind === 'horror' && (
                <View style={[s.teaser, { backgroundColor: '#1F1B33' }]}>
                  <View style={{ flex: 1, gap: 5 }}>
                    <Text style={s.teaserTag}>괴담의 날</Text>
                    <Text style={s.teaserTitle}>매주 금요일, 으스스한 이야기가 올라와요</Text>
                  </View>
                </View>
              )}

              {manga.kind === 'series' && (prevEp || nextEp) && (
                <View style={{ flexDirection: 'row', gap: 8, marginTop: 14 }}>
                  <TouchableOpacity style={[s.navBtn, !prevEp && { opacity: 0.4 }]} disabled={!prevEp} onPress={() => go(prevEp)}>
                    <Text style={s.navText}>‹ {prevEp ? `${prevEp.episode}화` : '이전 화'}</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={[s.navBtn, !nextEp && { opacity: 0.4 }]} disabled={!nextEp} onPress={() => go(nextEp)}>
                    <Text style={s.navText}>{nextEp ? `${nextEp.episode}화` : next ? `${next.episode}화 · ${kstDate(next.publish_at).slice(5).replace('-', '.')} 공개` : '다음 화'} ›</Text>
                  </TouchableOpacity>
                </View>
              )}

              <View style={r.cmtSection}>
                <Text style={r.cmtHeader}>댓글 {comments.length}</Text>
                {comments.length === 0 && <Text style={r.cmtEmpty}>첫 댓글을 남겨봐요</Text>}
                {comments.map(c => <CommentItem key={c.id} name={c.profiles?.[0]?.nickname ?? (c.profiles as any)?.nickname} date={timeAgo(c.created_at)} content={c.content} />)}
              </View>
            </ScrollView>

            <View style={d.inputBar}>
              <TextInput style={d.inputField} placeholder="댓글을 남겨주세요" placeholderTextColor="#8A84A8"
                value={text} onChangeText={setText} maxLength={200} returnKeyType="send" onSubmitEditing={send} />
              <TouchableOpacity style={[d.inputSend, sending && d.inputSendDisabled]} onPress={send} disabled={sending}>
                {sending ? <ActivityIndicator size="small" color="#fff" /> : <Text style={d.inputSendText}>등록</Text>}
              </TouchableOpacity>
            </View>
          </KeyboardView>
        )}
      </SafeAreaView>
    </View>
  );
}

const s = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  label: { alignSelf: 'flex-start', fontSize: 12.5, fontWeight: '800', color: '#8A5A00', backgroundColor: '#FFF1C7', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8, overflow: 'hidden' },
  noImage: { height: 240, alignItems: 'center', justifyContent: 'center', gap: 10, borderRadius: 18, backgroundColor: '#FFF9E6' },
  teaser: { marginTop: 20, backgroundColor: '#2D2550', borderRadius: 20, padding: 18, flexDirection: 'row', alignItems: 'center', gap: 12 },
  teaserTag: { fontSize: 12, fontWeight: '800', color: '#C9C1F2' },
  teaserTitle: { fontSize: 16.5, fontWeight: '800', color: '#FFFFFF', lineHeight: 23 },
  teaserSub: { fontSize: 12.5, color: '#A9A1D6' },
  dday: { fontFamily: FONT.pixEN, fontSize: 26, color: '#FFE08A' },
  navBtn: { flex: 1, height: 46, borderRadius: 14, backgroundColor: '#F4F1FF', alignItems: 'center', justifyContent: 'center' },
  navText: { fontSize: 14, fontWeight: '700', color: MK.primary },
});
