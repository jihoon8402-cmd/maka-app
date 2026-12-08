// 홈 — 중학생 버전 (2026-12-07)
// 예전 파스텔 버전은 git 이름표 pastel-v1 에 저장돼 있어요.
import React, { useCallback, useEffect, useState } from 'react';
import { Image, RefreshControl, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Path } from 'react-native-svg';
import { MainStackParamList } from '../navigation/types';
import { supabase } from '../services/supabase';
import { fetchMyProfile, MyProfile } from '../services/profile';
import { fetchHot, fetchTopIssue, fetchComics, fetchTalks, HotItem, HOT_LABEL, HOT_SCREEN } from '../services/feed';
import { BalanceQuestion, BalanceSummary, fetchLatestQuestion, fetchSummary, kstToday } from '../services/balance';
import { DebateTopic, DebateSummary, fetchLatestTopic, fetchSummary as fetchDebateSummary, isOpen as isDebateOpen, isDebateDay } from '../services/debate';
import { FONT } from '../theme/arcade';
import { MASCOT, avatarSource, AVATAR_BG, AvatarKey } from '../theme/mascot';

type Nav = StackNavigationProp<MainStackParamList>;

const INK = '#1F1B33';
const SUB = '#6B6585';
const FAINT = '#8A84A8';
const LINE = '#EFEDF5';
const PURPLE = '#4B3F8C';
const DEEP = '#2E2660';

// 바로가기 8개
const MENUS: { label: string; bg: string; ink: string; d: string; go: (n: Nav) => void }[] = [
  { label: '4컷 만화', bg: '#FFF1C7', ink: '#8A5A00', d: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z', go: n => n.navigate('MangaList') },
  { label: '게임 소식', bg: '#E3ECFF', ink: '#2F4F99', d: 'M6 9h12a3 3 0 0 1 3 3v1a3 3 0 0 1-5 2l-1-1h-6l-1 1a3 3 0 0 1-5-2v-1a3 3 0 0 1 3-3zM8 11v3M6.5 12.5h3', go: n => n.navigate('GameTips') },
  { label: '밸런스·토론', bg: '#FFE3EA', ink: '#9A2A4A', d: 'M12 3v18M7 21h10M4 7h16M4 7l-2.5 6h5zM20 7l-2.5 6h5z', go: n => n.navigate(isDebateDay() ? 'Debate' : 'Balance') },
  { label: '퀴즈', bg: '#DDF3E6', ink: '#1E6B45', d: 'M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .9-1 1.7M12 17h.01M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z', go: n => n.navigate('ComingSoon', { title: '퀴즈' }) },
  { label: '오늘의 한 줄', bg: '#ECE5FF', ink: PURPLE, d: 'M4 6h16M4 12h10M4 18h7', go: n => n.navigate('ComingSoon', { title: '오늘의 한 줄' }) },
  { label: '상식·꿀팁', bg: '#FFE9D6', ink: '#8A4A12', d: 'M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.4 1 1.1 1 1.8V16h5v-.3c0-.7.4-1.4 1-1.8A6 6 0 0 0 12 3z', go: n => n.navigate('HoneyTip') },
  { label: '자유 이야기', bg: '#E3ECFF', ink: '#2F4F99', d: 'M4 5h16v11H9l-5 4z', go: n => n.navigate('Worry') },
  { label: '독후감', bg: '#DDF3E6', ink: '#1E6B45', d: 'M4 5h6a2 2 0 0 1 2 2v12a2 2 0 0 0-2-2H4zM20 5h-6a2 2 0 0 0-2 2v12a2 2 0 0 1 2-2h6z', go: n => n.navigate('BookReview') },
];
const THUMB = ['#E3ECFF', '#DDF3E6', '#FFE3EA', '#FFE9D6'];
const COMIC_BG = ['#FFF1C7', '#E3ECFF', '#FFE3EA', '#DDF3E6'];

export default function HomeScreen() {
  const navigation = useNavigation<Nav>();
  const [me, setMe] = useState<MyProfile | null>(null);
  const [issue, setIssue] = useState<{ id: string; title: string; game_name: string | null } | null>(null);
  const [hot, setHot] = useState<HotItem[]>([]);
  const [comics, setComics] = useState<{ id: string; title: string; thumbnail_url: string | null }[]>([]);
  const [talks, setTalks] = useState<{ id: string; title: string; content: string | null; category: string | null }[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [bq, setBq] = useState<BalanceQuestion | null>(null);
  const [bsum, setBsum] = useState<BalanceSummary | null>(null);
  const [dt, setDt] = useState<DebateTopic | null>(null);
  const [dsum, setDsum] = useState<DebateSummary | null>(null);

  // 웰컴 포인트 (최초 1회 — 서버에서 중복 지급 막음)
  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (user) supabase.rpc('add_points', { p_action: 'welcome', p_amount: 50 });
    });
  }, []);

  const load = useCallback(async () => {
    const [p, i, h, c, t] = await Promise.all([fetchMyProfile(), fetchTopIssue(), fetchHot(4), fetchComics(6), fetchTalks(3)]);
    setMe(p); setIssue(i); setHot(h); setComics(c); setTalks(t);
    const q = await fetchLatestQuestion();
    setBq(q); setBsum(q ? await fetchSummary(q.id) : null);
    const d = await fetchLatestTopic();
    const open = d && isDebateOpen(d) ? d : null;
    setDt(open); setDsum(open ? await fetchDebateSummary(open.id) : null);
  }, []);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  async function onRefresh() { setRefreshing(true); await load(); setRefreshing(false); }

  const avKey = (me?.avatar ?? 'cat') as AvatarKey;

  return (
    <View style={st.root}>
      <StatusBar style="dark" />
      <SafeAreaView style={{ flex: 1 }} edges={['top']}>
        {/* 헤더: 로고 | 내 캐릭터 */}
        <View style={st.header}>
          <Text style={st.logo}>MAKA</Text>
          <TouchableOpacity onPress={() => navigation.navigate('MainTabs', { screen: 'MyTab' } as any)}
            accessibilityLabel="마이" style={[st.avatar, { backgroundColor: AVATAR_BG[avKey] ?? '#FFF4DC' }]}>
            <Image source={avatarSource(me?.avatar)} style={{ width: 30, height: 30 }} resizeMode="contain" />
          </TouchableOpacity>
        </View>

        <ScrollView contentContainerStyle={st.content} showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={PURPLE} />}>

          {/* 오늘의 이슈 배너 */}
          <TouchableOpacity activeOpacity={0.9} style={st.banner} disabled={!issue}
            onPress={() => issue && navigation.navigate('GameTipDetail', { id: issue.id })}>
            <Image source={MASCOT.bannerToday} style={st.bannerImg} resizeMode="cover" />
            <LinearGradient colors={['rgba(20,14,50,0)', 'rgba(20,14,50,0.8)']} style={st.bannerFade} />
            <View style={st.bannerText}>
              <Text style={st.bannerTag}>오늘의 이슈</Text>
              <Text style={st.bannerTitle} numberOfLines={2}>{issue?.title ?? '오늘의 마카 소식을 준비하고 있어요'}</Text>
              {!!issue && <Text style={st.bannerMeta}>게임 소식{issue.game_name ? ` · ${issue.game_name}` : ''}</Text>}
            </View>
          </TouchableOpacity>

          {/* 바로가기 */}
          <View style={st.menuGrid}>
            {MENUS.map(m => (
              <TouchableOpacity key={m.label} style={st.menu} onPress={() => m.go(navigation)} accessibilityLabel={m.label}>
                <View style={[st.menuIcon, { backgroundColor: m.bg }]}>
                  <Svg width={24} height={24} viewBox="0 0 24 24">
                    <Path d={m.d} fill="none" stroke={m.ink} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
                  </Svg>
                </View>
                <Text style={st.menuLabel} numberOfLines={1}>{m.label}</Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* 지금 핫한 글 */}
          <View style={st.section}>
            <SectionHead title="지금 핫한 글" more={() => navigation.navigate('MainTabs', { screen: 'PopularTab' } as any)} />
            {hot.length === 0 && <Text style={st.empty}>아직 인기 글이 없어요. 첫 글의 주인공이 되어 봐!</Text>}
            {hot.map((h, i) => (
              <TouchableOpacity key={`${h.kind}-${h.id}`} style={st.hotRow} onPress={() => navigation.navigate(HOT_SCREEN[h.kind], { id: h.id })}>
                <Text style={[st.rank, { color: i < 3 ? '#FF6F91' : '#A9A4C2' }]}>{i + 1}</Text>
                <View style={{ flex: 1, minWidth: 0, gap: 3 }}>
                  <Text style={st.hotTitle} numberOfLines={1}>{h.title}</Text>
                  <Text style={st.meta}>{HOT_LABEL[h.kind]} · ♡ {h.likes}{h.comments ? ` · 댓글 ${h.comments}` : ''}</Text>
                </View>
                <View style={[st.thumb, { backgroundColor: THUMB[i % THUMB.length] }]} />
              </TouchableOpacity>
            ))}
          </View>

          {/* 4컷 만화 */}
          <View style={[st.section, { paddingHorizontal: 0 }]}>
            <View style={{ paddingHorizontal: 18 }}>
              <SectionHead title="4컷 만화" more={() => navigation.navigate('MangaList')} moreLabel="전체" />
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12, paddingHorizontal: 18 }}>
              {comics.length === 0 && <Text style={st.empty}>곧 첫 화가 올라와요</Text>}
              {comics.map((c, i) => (
                <TouchableOpacity key={c.id} style={{ width: 150, gap: 8 }}
                  onPress={() => navigation.navigate('MangaViewer', { id: c.id, title: c.title })}>
                  <View style={[st.comicThumb, { backgroundColor: COMIC_BG[i % COMIC_BG.length] }]}>
                    {c.thumbnail_url
                      ? <Image source={{ uri: c.thumbnail_url }} style={StyleSheet.absoluteFillObject} resizeMode="cover" />
                      : <Image source={MASCOT.comic} style={{ height: 128, width: 128 }} resizeMode="contain" />}
                    {i === 0 && <Text style={st.newTag}>NEW</Text>}
                  </View>
                  <Text style={st.comicTitle} numberOfLines={1}>{c.title}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>

          {/* 진행 중인 토론 (수·목, 토·일) — 없으면 밸런스 게임 */}
          {dt ? (
            <TouchableOpacity activeOpacity={0.9} style={[st.balance, { backgroundColor: '#134B5F' }]} onPress={() => navigation.navigate('Debate')}>
              <Text style={[st.balanceTag, { color: '#9FE3D0' }]}>이번 토론 · {dt.end_date === kstToday() ? '오늘 자정 마감' : '내일 자정 마감'}</Text>
              <Text style={st.balanceQ}>{dt.topic}</Text>
              {dsum && dsum.pro + dsum.con + dsum.mid > 0 && (
                <View style={{ flexDirection: 'row', height: 10, borderRadius: 5, overflow: 'hidden' }}>
                  {dsum.pro > 0 && <View style={{ flex: dsum.pro, backgroundColor: '#6FD3B0' }} />}
                  {dsum.mid > 0 && <View style={{ flex: dsum.mid, backgroundColor: '#B9B2D8' }} />}
                  {dsum.con > 0 && <View style={{ flex: dsum.con, backgroundColor: '#FF8FA8' }} />}
                </View>
              )}
              <Text style={st.balanceNote}>
                {dsum?.mine ? `내 글 올림 · 글 ${dsum.pro + dsum.con + dsum.mid}개 · 친구들 생각 보러 가기`
                  : `찬성? 반대? 내 생각 남기기${dsum ? ` · 글 ${dsum.pro + dsum.con + dsum.mid}개` : ''}`}
              </Text>
            </TouchableOpacity>
          ) : (
          <TouchableOpacity activeOpacity={0.9} style={st.balance} onPress={() => navigation.navigate('Balance')}>
            <Text style={st.balanceTag}>{bq && bq.publish_date === kstToday() ? '오늘의 밸런스 게임' : '밸런스 게임'}</Text>
            <Text style={st.balanceQ}>{bq?.question ?? '곧 첫 질문이 올라와요!'}</Text>
            {bq && (
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <View style={[st.balanceBtn, { backgroundColor: '#FFFFFF' }, bsum?.mine === 'A' && st.balanceMine]}>
                  <Text style={[st.balanceBtnText, { color: DEEP }]} numberOfLines={2}>{bq.option_a}</Text>
                </View>
                <View style={[st.balanceBtn, { backgroundColor: '#FF8FA8' }, bsum?.mine === 'B' && st.balanceMine]}>
                  <Text style={[st.balanceBtnText, { color: '#3B0A1C' }]} numberOfLines={2}>{bq.option_b}</Text>
                </View>
              </View>
            )}
            <Text style={st.balanceNote}>
              {!bq ? '월 · 화 · 금마다 새 질문이 올라와요'
                : bsum?.mine ? `내 선택: ${bsum.mine} · ${bsum.a + bsum.b}명 참여 · 친구들 이유 보러 가기`
                : bq.publish_date === kstToday() ? '눌러서 고르면 +2P · 친구들 선택 비율이 보여요' : '지난 질문 결과 보러 가기'}
            </Text>
          </TouchableOpacity>
          )}

          {/* 자유 이야기 */}
          <View style={st.section}>
            <SectionHead title="자유 이야기" more={() => navigation.navigate('Worry')} />
            {talks.length === 0 && <Text style={st.empty}>첫 이야기를 써 볼래?</Text>}
            {talks.map(t => (
              <TouchableOpacity key={t.id} style={st.talkRow} onPress={() => navigation.navigate('WorryDetail', { id: t.id })}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  {!!t.category && <Text style={st.talkCat}>{t.category}</Text>}
                  <Text style={st.hotTitle} numberOfLines={1}>{t.title}</Text>
                </View>
                {!!t.content && <Text style={st.talkPreview} numberOfLines={1}>{t.content}</Text>}
              </TouchableOpacity>
            ))}
          </View>
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

function SectionHead({ title, more, moreLabel = '더보기' }: { title: string; more: () => void; moreLabel?: string }) {
  return (
    <View style={st.sectionHead}>
      <Text style={st.sectionTitle}>{title}</Text>
      <TouchableOpacity onPress={more} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
        <Text style={st.more}>{moreLabel}</Text>
      </TouchableOpacity>
    </View>
  );
}

const st = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#FFFFFF' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 18, paddingTop: 8, paddingBottom: 8 },
  logo: { fontFamily: FONT.en, fontSize: 26, letterSpacing: 2, color: PURPLE },
  avatar: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },

  content: { paddingTop: 4, paddingBottom: 30, gap: 26 },

  banner: { marginHorizontal: 18, height: 210, borderRadius: 20, overflow: 'hidden', backgroundColor: '#BFE3FF' },
  bannerImg: { position: 'absolute', top: 0, right: 0, height: 210, width: 210 * (1080 / 527) },
  bannerFade: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 140 },
  bannerText: { position: 'absolute', left: 18, right: 18, bottom: 16, gap: 6 },
  bannerTag: { alignSelf: 'flex-start', fontSize: 11, fontWeight: '800', color: INK, backgroundColor: '#FFE08A', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6, overflow: 'hidden' },
  bannerTitle: { fontSize: 20, fontWeight: '800', lineHeight: 27, color: '#FFFFFF' },
  bannerMeta: { fontSize: 12, color: 'rgba(255,255,255,0.8)' },

  menuGrid: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 12, rowGap: 14 },
  menu: { width: '25%', alignItems: 'center', gap: 7 },
  menuIcon: { width: 52, height: 52, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  menuLabel: { fontSize: 12, fontWeight: '700', color: '#3A3552' },

  section: { paddingHorizontal: 18, gap: 12 },
  sectionHead: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' },
  sectionTitle: { fontSize: 18, fontWeight: '800', color: INK },
  more: { fontSize: 13, color: FAINT },
  empty: { fontSize: 13.5, color: FAINT, paddingVertical: 10 },

  hotRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  rank: { width: 22, fontFamily: FONT.en, fontSize: 18 },
  hotTitle: { flexShrink: 1, fontSize: 15, fontWeight: '700', color: INK },
  meta: { fontSize: 12, color: FAINT },
  thumb: { width: 48, height: 48, borderRadius: 12 },

  comicThumb: { height: 150, borderRadius: 16, overflow: 'hidden', alignItems: 'center', justifyContent: 'flex-end' },
  newTag: { position: 'absolute', top: 8, left: 8, fontSize: 11, fontWeight: '800', color: '#fff', backgroundColor: 'rgba(31,27,51,0.75)', paddingHorizontal: 7, paddingVertical: 2, borderRadius: 6, overflow: 'hidden' },
  comicTitle: { fontSize: 14, fontWeight: '700', color: INK },

  balance: { marginHorizontal: 18, borderRadius: 20, backgroundColor: DEEP, padding: 20, gap: 14 },
  balanceTag: { fontSize: 12, fontWeight: '800', color: '#FFE08A' },
  balanceQ: { fontSize: 19, fontWeight: '800', color: '#FFFFFF', lineHeight: 26 },
  balanceBtn: { flex: 1, minHeight: 56, borderRadius: 14, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 10, paddingVertical: 8 },
  balanceBtnText: { fontSize: 15, fontWeight: '800', textAlign: 'center' },
  balanceMine: { borderWidth: 3, borderColor: '#FFE08A' },
  balanceNote: { fontSize: 12, color: 'rgba(255,255,255,0.7)' },

  talkRow: { gap: 5, paddingVertical: 13, borderTopWidth: 1, borderTopColor: LINE },
  talkCat: { fontSize: 11, fontWeight: '800', color: '#2F4F99', backgroundColor: '#E3ECFF', paddingHorizontal: 7, paddingVertical: 2, borderRadius: 6, overflow: 'hidden' },
  talkPreview: { fontSize: 13, color: SUB },
});
