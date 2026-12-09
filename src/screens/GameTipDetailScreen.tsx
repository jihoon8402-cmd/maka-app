// 게임 소식 글 읽기: 표시 → 제목 → 한눈에 요약 → 본문(## 소제목) → 비공식 문구 → 도움됐어 → 같은 게임 소식 → 댓글
import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { MainStackParamList } from '../navigation/types';
import { supabase } from '../services/supabase';
import { RichText } from '../utils/richText';
import { CommentItem, readStyles as r } from '../components/Read';
import { detailStyles as d } from '../styles/detailScreen';
import { showReportDialog } from '../utils/report';
import { checkContent } from '../utils/contentFilter';
import { toast } from '../components/Toast';
import { appAlert } from '../components/Dialog';
import { KeyboardView } from '../components/KeyboardView';
import { NewsCat, ago, catOf, fetchRelated } from '../services/gameNews';
import { CatIcon } from './GameTipsScreen';

type Nav = StackNavigationProp<MainStackParamList>;
type Route = RouteProp<MainStackParamList, 'GameTipDetail'>;
const INK = '#1F1B33', SUB = '#5E5780', FAINT = '#8A84A8', LINE = '#EFEDF5', BLUE = '#2F4F99';

type Tip = {
  id: string; title: string; game_name: string | null; category: NewsCat; content: string; summary: string[];
  views: number; likes: number; created_at: string; is_official: boolean; profiles: { nickname: string }[] | { nickname: string } | null;
};
type Cmt = { id: string; content: string; created_at: string; profiles: any };

function nick(p: any) { return Array.isArray(p) ? p[0]?.nickname : p?.nickname; }

/** "## 소제목" 줄은 소제목으로, 나머지는 문단으로 (**굵게** 지원) */
export function Body({ text }: { text: string }) {
  const blocks = (text ?? '').split(/\n{2,}/);
  return (
    <View style={{ gap: 14, marginTop: 18 }}>
      {blocks.map((b, i) => {
        const lines = b.split('\n');
        return (
          <View key={i} style={{ gap: 6 }}>
            {lines.map((ln, j) => ln.startsWith('## ')
              ? <Text key={j} style={s.h2}>{ln.slice(3)}</Text>
              : ln.trim() ? <RichText key={j} style={s.p} text={ln} /> : null)}
          </View>
        );
      })}
    </View>
  );
}

export default function GameTipDetailScreen() {
  const navigation = useNavigation<Nav>();
  const { params } = useRoute<Route>();
  const [tip, setTip] = useState<Tip | null>(null);
  const [related, setRelated] = useState<{ id: string; title: string; category: NewsCat }[]>([]);
  const [comments, setComments] = useState<Cmt[]>([]);
  const [loading, setLoading] = useState(true);
  const [liked, setLiked] = useState(false);
  const [likeCount, setLikeCount] = useState(0);
  const [isAdmin, setIsAdmin] = useState(false);
  const [myId, setMyId] = useState<string | null>(null);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);

  const loadComments = useCallback(async () => {
    const { data } = await supabase.from('post_comments')
      .select('id, content, created_at, profiles!post_comments_author_id_profiles_fkey(nickname)')
      .eq('post_type', 'game_tip').eq('post_id', params.id).order('created_at', { ascending: true });
    setComments((data as any) ?? []);
  }, [params.id]);

  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (!user) return;
      setMyId(user.id);
      supabase.from('profiles').select('is_admin').eq('id', user.id).maybeSingle().then(({ data }) => setIsAdmin(data?.is_admin === true));
    });
    (async () => {
      const { data } = await supabase.from('game_tips')
        .select('id, title, game_name, category, content, summary, views, likes, created_at, is_official, profiles!game_tips_author_id_profiles_fkey(nickname)')
        .eq('id', params.id).maybeSingle();
      const t = data as Tip | null;
      setTip(t); setLoading(false);
      if (!t) return;
      setLikeCount(t.likes);
      loadComments();
      supabase.rpc('increment_counter', { p_table: 'game_tips', p_id: t.id, p_column: 'views' });
      if (t.game_name) setRelated(await fetchRelated(t.game_name, t.id));
    })();
  }, [params.id, loadComments]);

  async function like() {
    if (!tip || liked) return;
    setLiked(true); setLikeCount(likeCount + 1);
    const { data } = await supabase.rpc('increment_counter', { p_table: 'game_tips', p_id: tip.id });
    if (data?.value != null) setLikeCount(data.value);
  }

  function menu() {
    if (!tip) return;
    const btns: any[] = [];
    if (isAdmin) btns.push({ text: '삭제', style: 'destructive', onPress: () => appAlert('글 삭제', '이 글을 지울까요?', [
      { text: '취소', style: 'cancel' },
      { text: '삭제', style: 'destructive', onPress: async () => {
        const { error } = await supabase.rpc('admin_delete_post', { p_table: 'game_tips', p_id: tip.id });
        if (error) toast('삭제하지 못했어요', 'error'); else navigation.goBack();
      } },
    ]) });
    else btns.push({ text: '신고하기', onPress: () => showReportDialog('game_tip', tip.id) });
    btns.push({ text: '닫기', style: 'cancel' });
    appAlert('', '', btns, { sheet: true });
  }

  async function send() {
    const t = text.trim();
    if (!t || !myId || sending) return;
    const chk = checkContent(t);
    if (!chk.ok) { toast(chk.reason ?? '쓸 수 없는 말이 있어요', 'error'); return; }
    setSending(true);
    const { error } = await supabase.from('post_comments').insert({ post_type: 'game_tip', post_id: params.id, author_id: myId, content: t });
    setSending(false);
    if (error) { toast('댓글을 올리지 못했어요. 잠시 후 다시 해 주세요', 'error'); return; }
    setText(''); loadComments();
  }

  const c = catOf(tip?.category);
  return (
    <View style={{ flex: 1, backgroundColor: '#FFFFFF' }}>
      <SafeAreaView style={{ flex: 1 }} edges={['top', 'bottom']}>
        <View style={s.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={s.back} accessibilityLabel="뒤로"><Text style={s.backIcon}>‹</Text></TouchableOpacity>
          <Text style={s.headerTitle}>게임 소식</Text>
          <TouchableOpacity onPress={menu} style={s.back} accessibilityLabel="더 보기"><Text style={{ fontSize: 22, color: SUB }}>⋯</Text></TouchableOpacity>
        </View>

        {loading ? <ActivityIndicator color={BLUE} style={{ marginTop: 50 }} /> : !tip ? (
          <Text style={{ textAlign: 'center', color: FAINT, marginTop: 60 }}>지워진 글이에요</Text>
        ) : (
          <KeyboardView style={{ flex: 1 }}>
            <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 30 }} keyboardShouldPersistTaps="handled">
              <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}>
                <View style={[s.chip, { backgroundColor: c.bg }]}><CatIcon d={c.icon} color={c.ink} size={13} /><Text style={[s.chipText, { color: c.ink }]}>{c.label}</Text></View>
                {!!tip.game_name && <Text style={s.gameChip}>{tip.game_name}</Text>}
              </View>
              <Text style={s.title}>{tip.title}</Text>
              <View style={s.author}>
                <View style={s.avatar}><Text style={s.avatarText}>M</Text></View>
                <View style={{ gap: 1 }}>
                  <Text style={s.name}>{tip.is_official ? '마카' : nick(tip.profiles) ?? '마카'}{tip.is_official ? <Text style={s.official}>  공식</Text> : null}</Text>
                  <Text style={s.meta}>{ago(tip.created_at)} · 조회 {tip.views}</Text>
                </View>
              </View>

              {tip.summary?.length > 0 && (
                <View style={s.summary}>
                  <Text style={s.sumTitle}>한눈에 요약</Text>
                  {tip.summary.map((line, i) => <Text key={i} style={s.sumLine}>✓ {line}</Text>)}
                </View>
              )}

              <Body text={tip.content} />

              <Text style={s.notice}>이 글은 마카가 직접 정리한 비공식 글이에요. 게임사와는 관계없고, 게임 이름과 내용의 권리는 각 게임사에 있어요.</Text>

              <TouchableOpacity onPress={like} activeOpacity={0.85} style={[s.likeBtn, liked && { backgroundColor: '#FF8FA8' }]}>
                <Text style={[s.likeText, liked && { color: '#fff' }]}>♥ 도움됐어 {likeCount}</Text>
              </TouchableOpacity>

              {related.length > 0 && (
                <View style={{ marginTop: 26 }}>
                  <Text style={s.section}>{tip.game_name} 다른 소식</Text>
                  {related.map(rl => {
                    const rc = catOf(rl.category);
                    return (
                      <TouchableOpacity key={rl.id} style={s.relRow} onPress={() => navigation.push('GameTipDetail', { id: rl.id })}>
                        <Text style={[s.tag, { backgroundColor: rc.bg, color: rc.ink }]}>{rc.label}</Text>
                        <Text style={s.relTitle} numberOfLines={1}>{rl.title}</Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              )}

              <View style={r.cmtSection}>
                <Text style={r.cmtHeader}>댓글 {comments.length}</Text>
                {comments.length === 0 && <Text style={r.cmtEmpty}>첫 댓글을 남겨봐요</Text>}
                {comments.map(cm => <CommentItem key={cm.id} name={nick(cm.profiles)} date={ago(cm.created_at)} content={cm.content} />)}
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
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 10, paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: LINE },
  back: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  backIcon: { fontSize: 32, lineHeight: 34, marginTop: -3, color: INK },
  headerTitle: { fontSize: 15, fontWeight: '700', color: SUB },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 9, paddingVertical: 4, borderRadius: 8 },
  chipText: { fontSize: 12, fontWeight: '800' },
  gameChip: { fontSize: 12.5, fontWeight: '700', color: SUB, backgroundColor: '#F4F2FA', paddingHorizontal: 9, paddingVertical: 4, borderRadius: 8, overflow: 'hidden' },
  title: { fontSize: 22, fontWeight: '800', color: INK, lineHeight: 31, marginTop: 12 },
  author: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 12 },
  avatar: { width: 32, height: 32, borderRadius: 16, backgroundColor: BLUE, alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: '#fff', fontWeight: '800' },
  name: { fontSize: 13.5, fontWeight: '800', color: INK },
  official: { fontSize: 11, fontWeight: '800', color: BLUE },
  meta: { fontSize: 12, color: FAINT },
  summary: { marginTop: 18, backgroundColor: '#F4F7FF', borderRadius: 16, padding: 16, gap: 8 },
  sumTitle: { fontSize: 13, fontWeight: '800', color: BLUE },
  sumLine: { fontSize: 14.5, lineHeight: 22, color: INK },
  h2: { fontSize: 17, fontWeight: '800', color: INK, marginTop: 6 },
  p: { fontSize: 16, lineHeight: 28, color: INK },
  notice: { marginTop: 22, fontSize: 11.5, lineHeight: 18, color: '#A9A4C2' },
  likeBtn: { alignSelf: 'center', marginTop: 22, height: 44, paddingHorizontal: 22, borderRadius: 22, borderWidth: 1.5, borderColor: '#FF8FA8', alignItems: 'center', justifyContent: 'center' },
  likeText: { fontSize: 14, fontWeight: '800', color: '#B0124A' },
  section: { fontSize: 15, fontWeight: '800', color: INK, marginBottom: 6 },
  relRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 11, borderTopWidth: 1, borderTopColor: LINE },
  tag: { fontSize: 11, fontWeight: '800', paddingHorizontal: 7, paddingVertical: 2, borderRadius: 5, overflow: 'hidden' },
  relTitle: { flex: 1, fontSize: 14, fontWeight: '700', color: INK },
});
