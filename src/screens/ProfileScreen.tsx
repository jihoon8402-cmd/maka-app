import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ActivityIndicator, ScrollView, Image, Modal, TextInput,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { MainStackParamList } from '../navigation/types';
import { supabase } from '../services/supabase';
import { fetchMyProfile, MyProfile } from '../services/profile';
import { MK, FONT, SHADOW } from '../theme/arcade';
import { AVATARS, AVATAR_KEYS, AVATAR_BG, AvatarKey, avatarSource } from '../theme/mascot';
import { BADGES, TIER_STYLE, BadgeTier, badgeName } from '../theme/badges';
import { checkContent } from '../utils/contentFilter';
import { toast } from '../components/Toast';
import { appAlert } from '../components/Dialog';
import { KeyboardScrollView, KeyboardView } from '../components/KeyboardView';

// ── 내가 쓴 글 ──
const POST_TABS = ['전체', '자유 이야기', '독후감', '상식·꿀팁'] as const;
type PostTab = typeof POST_TABS[number];
type PostType = 'worry' | 'book_review' | 'tip';
const TAB_TYPE: Record<PostTab, PostType | null> = {
  '전체': null, '자유 이야기': 'worry', '독후감': 'book_review', '상식·꿀팁': 'tip',
};
const TYPE_COLOR: Record<PostType, string> = { worry: MK.sky, book_review: MK.mint, tip: MK.peach };
const TYPE_LABEL: Record<PostType, string> = { worry: '자유 이야기', book_review: '독후감', tip: '상식·꿀팁' };

interface MyPost { id: string; type: PostType; title: string; likes: number; created_at: string }

function formatPostDate(iso: string) {
  const d = new Date(iso);
  return `${d.getMonth() + 1}.${d.getDate()}`;
}
function getTodayStr(): string {
  return new Date().toISOString().split('T')[0];
}

// ── 출석 달력 컴포넌트 ──────────────────────────────────
const DAY_NAMES = ['일', '월', '화', '수', '목', '금', '토'];
const MONTH_NAMES = ['1월','2월','3월','4월','5월','6월','7월','8월','9월','10월','11월','12월'];

function AttendanceCalendar({ attendedDays }: { attendedDays: Set<number> }) {
  const now        = new Date();
  const year       = now.getFullYear();
  const month      = now.getMonth();
  const todayDate  = now.getDate();
  const firstDay   = new Date(year, month, 1).getDay();   // 0=일
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const cells: (number | null)[] = [
    ...Array(firstDay).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];

  return (
    <View style={cal.wrap}>
      {/* 달력 헤더 */}
      <View style={cal.header}>
        <Text style={cal.title}>{year}년 {MONTH_NAMES[month]}</Text>
        <View style={cal.countBadge}>
          <Text style={cal.countText}>{attendedDays.size}일 출석</Text>
        </View>
      </View>

      {/* 요일 행 */}
      <View style={cal.dayNameRow}>
        {DAY_NAMES.map((d, i) => (
          <Text
            key={d}
            style={[cal.dayName, i === 0 && cal.dayNameSun, i === 6 && cal.dayNameSat]}
          >
            {d}
          </Text>
        ))}
      </View>

      {/* 날짜 그리드 */}
      <View style={cal.grid}>
        {cells.map((day, idx) => {
          if (day === null) return <View key={`e-${idx}`} style={cal.cell} />;

          const attended = attendedDays.has(day);
          const isToday  = day === todayDate;
          const isFuture = day > todayDate;
          const colIdx   = idx % 7;

          return (
            <View key={day} style={cal.cell}>
              <View style={[
                cal.dayCircle,
                attended  && cal.dayCircleAttended,
                isToday && !attended && cal.dayCircleToday,
              ]}>
                <Text style={[
                  cal.dayText,
                  attended  && cal.dayTextAttended,
                  isToday && !attended && cal.dayTextToday,
                  isFuture  && cal.dayTextFuture,
                  colIdx === 0 && !attended && cal.dayTextSun,
                  colIdx === 6 && !attended && cal.dayTextSat,
                ]}>
                  {day}
                </Text>
              </View>
            </View>
          );
        })}
      </View>
    </View>
  );
}

// ── 메인 화면 ──
type Nav = StackNavigationProp<MainStackParamList>;

export default function ProfileScreen() {
  const navigation = useNavigation<Nav>();
  const [me, setMe]                       = useState<MyProfile | null>(null);
  const [loading, setLoading]             = useState(true);
  const [error, setError]                 = useState<string | null>(null);
  const [earned, setEarned]               = useState<Record<string, BadgeTier>>({});
  const [attendedToday, setAttendedToday] = useState(false);
  const [attendedDays, setAttendedDays]   = useState<Set<number>>(new Set());
  const [attendLoading, setAttendLoading] = useState(false);
  const [showCalendar, setShowCalendar]   = useState(false);
  const [postTab, setPostTab]             = useState<PostTab>('전체');
  const [myPosts, setMyPosts]             = useState<MyPost[]>([]);
  const [postsLoading, setPostsLoading]   = useState(false);
  const [pickAvatar, setPickAvatar]       = useState(false);
  const [nickEdit, setNickEdit]           = useState(false);
  const [nickDraft, setNickDraft]         = useState('');
  const [nickSaving, setNickSaving]       = useState(false);

  useFocusEffect(useCallback(() => { load(); }, []));

  async function load() {
    try {
      const p = await fetchMyProfile();
      if (!p) throw new Error('로그인 정보를 불러올 수 없어요.');
      setMe(p);

      // 배지 새로 계산 (서버) → 받은 배지 불러오기. 함수가 아직 없으면 그냥 넘어감
      await supabase.rpc('refresh_my_badges');
      const { data: b } = await supabase.from('user_badges').select('badge_key, tier').eq('user_id', p.id);
      const map: Record<string, BadgeTier> = {};
      (b ?? []).forEach((r: any) => { map[r.badge_key] = r.tier; });
      setEarned(map);

      // 이번 달 출석
      const now = new Date();
      const monthStart = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01T00:00:00.000Z`;
      const { data: rows } = await supabase.from('point_history').select('created_at')
        .eq('user_id', p.id).like('action', 'attendance_%').gte('created_at', monthStart);
      const days = new Set<number>((rows ?? []).map(r => new Date(r.created_at).getDate()));
      setAttendedDays(days);
      setAttendedToday(days.has(now.getDate()));

      fetchMyPosts(p.id);
    } catch (e: any) {
      setError(e.message ?? '알 수 없는 오류');
    } finally {
      setLoading(false);
    }
  }

  async function handleAttendance() {
    if (attendedToday || attendLoading) return;
    setAttendLoading(true);
    try {
      const { data } = await supabase.rpc('add_points', { p_action: `attendance_${getTodayStr()}`, p_amount: 10 });
      setAttendedToday(true);
      if (data?.success) {
        setAttendedDays(prev => new Set([...prev, new Date().getDate()]));
        setMe(prev => prev ? { ...prev, points: data.new_points, level: data.new_level } : prev);
      }
    } finally {
      setAttendLoading(false);
    }
  }

  async function fetchMyPosts(uid: string) {
    setPostsLoading(true);
    try {
      const [worryRes, bookRes, tipRes] = await Promise.all([
        supabase.from('worries').select('id, title, likes, created_at').eq('author_id', uid).order('created_at', { ascending: false }),
        supabase.from('book_reviews').select('id, book_title, likes, created_at').eq('author_id', uid).order('created_at', { ascending: false }),
        supabase.from('tips').select('id, title, likes, created_at').eq('author_id', uid).order('created_at', { ascending: false }),
      ]);
      const all: MyPost[] = [
        ...(worryRes.data ?? []).map((r: any) => ({ id: r.id, type: 'worry' as const, title: r.title ?? '(제목 없음)', likes: r.likes ?? 0, created_at: r.created_at })),
        ...(bookRes.data ?? []).map((r: any) => ({ id: r.id, type: 'book_review' as const, title: r.book_title ?? '(제목 없음)', likes: r.likes ?? 0, created_at: r.created_at })),
        ...(tipRes.data ?? []).map((r: any) => ({ id: r.id, type: 'tip' as const, title: r.title ?? '(제목 없음)', likes: r.likes ?? 0, created_at: r.created_at })),
      ];
      all.sort((a, b) => b.created_at.localeCompare(a.created_at));
      setMyPosts(all);
    } finally {
      setPostsLoading(false);
    }
  }

  function navigateToPost(post: MyPost) {
    if (post.type === 'worry') navigation.navigate('WorryDetail', { id: post.id });
    else if (post.type === 'book_review') navigation.navigate('BookReviewDetail', { id: post.id });
    else navigation.navigate('TipDetail', { id: post.id });
  }

  // 프로필 캐릭터 바꾸기
  async function chooseAvatar(key: AvatarKey) {
    if (!me) return;
    setPickAvatar(false);
    const prev = me.avatar;
    setMe({ ...me, avatar: key });
    const { error: e } = await supabase.from('profiles').update({ avatar: key }).eq('id', me.id);
    if (e) {
      setMe(m => m ? { ...m, avatar: prev } : m);
      toast('캐릭터를 저장하지 못했어요. 잠시 후 다시 해 주세요.', 'error');
    }
  }

  // 닉네임 바꾸기 (2~10자, 금칙어 검사)
  async function saveNickname() {
    if (!me) return;
    const v = nickDraft.trim();
    if (v.length < 2 || v.length > 10) { toast('닉네임은 2~10글자로 써 주세요.', 'error'); return; }
    const chk = checkContent(v);
    if (!chk.ok) { toast(chk.reason ?? '쓸 수 없는 닉네임이에요.', 'error'); return; }
    setNickSaving(true);
    const { error: e } = await supabase.from('profiles').update({ nickname: v }).eq('id', me.id);
    setNickSaving(false);
    if (e) { toast('닉네임을 저장하지 못했어요. 잠시 후 다시 해 주세요.', 'error'); return; }
    setMe({ ...me, nickname: v });
    setNickEdit(false);
  }

  // 대표 배지 고르기 (받은 배지만)
  async function chooseRep(key: string) {
    if (!me || !earned[key]) return;
    const next = me.rep_badge === key ? null : key;
    const prev = me.rep_badge;
    setMe({ ...me, rep_badge: next });
    const { error: e } = await supabase.from('profiles').update({ rep_badge: next }).eq('id', me.id);
    if (e) {
      setMe(m => m ? { ...m, rep_badge: prev } : m);
      toast('대표 배지를 저장하지 못했어요.', 'error');
    }
  }

  const filteredPosts = useMemo(() => {
    const type = TAB_TYPE[postTab];
    return type ? myPosts.filter(p => p.type === type) : myPosts;
  }, [myPosts, postTab]);

  const earnedCount = Object.keys(earned).length;
  const rep = badgeName(me?.rep_badge);
  const avKey = (me?.avatar ?? 'cat') as AvatarKey;

  return (
    <View style={st.root}>
      <SafeAreaView style={{ flex: 1 }} edges={['top']}>
        <View style={st.header}>
          <Text style={st.headerTitle}>마이</Text>
        </View>

        <KeyboardScrollView contentContainerStyle={st.scroll} showsVerticalScrollIndicator={false}>
          {loading && <View style={st.center}><ActivityIndicator size="large" color={MK.primary} /></View>}
          {!loading && error && <View style={st.center}><Text style={st.errorText}>{error}</Text></View>}

          {!loading && me && (
            <>
              {/* 프로필 카드: 캐릭터 · 아이디 · 대표 배지 · LV/포인트 */}
              <View style={st.card}>
                <View style={st.profileRow}>
                  <TouchableOpacity onPress={() => setPickAvatar(true)} accessibilityLabel="프로필 캐릭터 바꾸기"
                    style={[st.avatar, { backgroundColor: AVATAR_BG[avKey] ?? '#FFF4DC' }]}>
                    <Image source={avatarSource(me.avatar)} style={st.avatarImg} resizeMode="contain" />
                    <View style={st.avatarEdit}><Text style={st.avatarEditText}>바꾸기</Text></View>
                  </TouchableOpacity>
                  <View style={{ flex: 1, gap: 6 }}>
                    <TouchableOpacity style={st.nickRow} onPress={() => { setNickDraft(me.nickname); setNickEdit(true); }}
                      accessibilityLabel="닉네임 바꾸기">
                      <Text style={st.nickname} numberOfLines={1}>{me.nickname}</Text>
                      <Text style={st.nickPen}>✎</Text>
                    </TouchableOpacity>
                    {rep
                      ? <View style={st.repBadge}><Text style={st.repBadgeText}>대표 · {rep}</Text></View>
                      : <Text style={st.hint}>받은 배지를 눌러 대표 배지를 골라요</Text>}
                    <View style={st.pillRow}>
                      <View style={[st.pill, { backgroundColor: MK.yellow }]}><Text style={[st.pillText, { color: '#6B4A00' }]}>LV {me.level}</Text></View>
                      <View style={[st.pill, { backgroundColor: MK.lilac }]}><Text style={[st.pillText, { color: MK.primary }]}>{me.points.toLocaleString()}P</Text></View>
                    </View>
                  </View>
                </View>
              </View>

              {/* 출석체크 */}
              <View style={st.card}>
                <View style={st.rowBetween}>
                  <Text style={st.cardTitle}>출석체크</Text>
                  <View style={{ flexDirection: 'row', gap: 8 }}>
                    <TouchableOpacity style={st.ghostBtn} onPress={() => setShowCalendar(v => !v)}>
                      <Text style={st.ghostBtnText}>{showCalendar ? '달력 닫기' : '달력 보기'}</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={[st.mainBtn, attendedToday && st.mainBtnDone]}
                      onPress={handleAttendance} disabled={attendedToday || attendLoading}>
                      {attendLoading
                        ? <ActivityIndicator size="small" color="#fff" />
                        : <Text style={st.mainBtnText}>{attendedToday ? '출석 완료' : '출석하기 +10P'}</Text>}
                    </TouchableOpacity>
                  </View>
                </View>
                {showCalendar && <AttendanceCalendar attendedDays={attendedDays} />}
              </View>

              {/* 내 배지 */}
              <View style={st.card}>
                <View style={st.rowBetween}>
                  <Text style={st.cardTitle}>내 배지</Text>
                  <Text style={st.hint}>{earnedCount}개 받음 · 눌러서 받는 방법 보기</Text>
                </View>
                <View style={st.badgeGrid}>
                  {BADGES.map(b => {
                    const tier = earned[b.key];
                    const t = TIER_STYLE[tier ?? 'none'];
                    const selected = me.rep_badge === b.key;
                    return (
                      <TouchableOpacity key={b.key}
                        onPress={() => tier ? chooseRep(b.key) : appAlert(b.name, b.how)}
                        accessibilityLabel={`${b.name} ${t.label}${selected ? ', 대표 배지' : ''}`}
                        style={[st.badgeTile, selected && st.badgeTileOn, !tier && { opacity: b.ready ? 0.75 : 0.5 }]}>
                        <View style={[st.medal, { backgroundColor: t.bg, borderColor: t.border }]}>
                          <Text style={[st.medalStar, { color: t.ink }]}>★</Text>
                        </View>
                        <Text style={st.badgeName} numberOfLines={1}>{b.name}</Text>
                        <Text style={[st.badgeTier, { color: t.ink }]}>{tier ? t.label : (b.ready ? '도전 중' : '곧 열려요')}</Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>

              {/* 내가 쓴 글 */}
              <View style={st.card}>
                <Text style={st.cardTitle}>내가 쓴 글</Text>
                <KeyboardScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingVertical: 10 }}>
                  {POST_TABS.map(tab => (
                    <TouchableOpacity key={tab} onPress={() => setPostTab(tab)}
                      style={[st.postTab, postTab === tab && st.postTabOn]}>
                      <Text style={[st.postTabText, postTab === tab && st.postTabTextOn]}>{tab}</Text>
                    </TouchableOpacity>
                  ))}
                </KeyboardScrollView>
                {postsLoading && <ActivityIndicator size="small" color={MK.primary} style={{ paddingVertical: 16 }} />}
                {!postsLoading && filteredPosts.length === 0 && <Text style={st.empty}>아직 쓴 글이 없어요</Text>}
                {!postsLoading && filteredPosts.map(post => (
                  <TouchableOpacity key={`${post.type}-${post.id}`} style={st.postItem} onPress={() => navigateToPost(post)}>
                    <View style={[st.postType, { backgroundColor: TYPE_COLOR[post.type] }]}>
                      <Text style={st.postTypeText}>{TYPE_LABEL[post.type]}</Text>
                    </View>
                    <Text style={st.postTitle} numberOfLines={1}>{post.title}</Text>
                    <Text style={st.postMeta}>{formatPostDate(post.created_at)}{post.likes > 0 ? ` · ♡ ${post.likes}` : ''}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={st.privacy}>다른 친구에게는 캐릭터 · 아이디 · 배지만 보여요.</Text>

              {me.is_admin && (
                <TouchableOpacity style={st.adminBtn} onPress={() => navigation.navigate('LineAdmin')}>
                  <Text style={st.adminBtnText}>관리자 · 주간 확인</Text>
                </TouchableOpacity>
              )}

              <TouchableOpacity style={st.logout} onPress={() => supabase.auth.signOut()}>
                <Text style={st.logoutText}>로그아웃</Text>
              </TouchableOpacity>
            </>
          )}
        </KeyboardScrollView>
      </SafeAreaView>

      {/* 닉네임 바꾸기 */}
      <Modal visible={nickEdit} transparent animationType="fade" onRequestClose={() => setNickEdit(false)}>
        <KeyboardView style={st.overlay}>
          <View style={st.sheet}>
            <Text style={st.cardTitle}>닉네임 바꾸기</Text>
            <TextInput value={nickDraft} onChangeText={setNickDraft} maxLength={10} autoFocus
              placeholder="2~10글자" placeholderTextColor={MK.faint} style={st.nickInput} />
            <Text style={st.hint}>실명이나 학교 이름은 쓰지 마세요.</Text>
            <View style={{ flexDirection: 'row', gap: 8, justifyContent: 'flex-end' }}>
              <TouchableOpacity style={st.ghostBtn} onPress={() => setNickEdit(false)}><Text style={st.ghostBtnText}>취소</Text></TouchableOpacity>
              <TouchableOpacity style={st.mainBtn} onPress={saveNickname} disabled={nickSaving}>
                {nickSaving ? <ActivityIndicator size="small" color="#fff" /> : <Text style={st.mainBtnText}>저장</Text>}
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardView>
      </Modal>

      {/* 캐릭터 고르기 */}
      <Modal visible={pickAvatar} transparent animationType="fade" onRequestClose={() => setPickAvatar(false)}>
        <TouchableOpacity style={st.overlay} activeOpacity={1} onPress={() => setPickAvatar(false)}>
          <View style={st.sheet}>
            <Text style={st.cardTitle}>내 캐릭터 고르기</Text>
            <View style={st.avatarGrid}>
              {AVATAR_KEYS.map(k => (
                <TouchableOpacity key={k} onPress={() => chooseAvatar(k)}
                  style={[st.avatarChoice, { backgroundColor: AVATAR_BG[k] }, me?.avatar === k && st.avatarChoiceOn]}>
                  <Image source={AVATARS[k]} style={{ width: 64, height: 64 }} resizeMode="contain" />
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
}

// ── 달력 스타일 ─────────────────────────────────────────
const CELL_SIZE = 36;

const cal = StyleSheet.create({
  wrap: {
    marginTop: 12,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  title: {
        fontSize: 16,
    fontWeight: '900',
    color: MK.ink,
  },
  countBadge: {
    backgroundColor: MK.primary,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 12,
  },
  countText: {
    fontSize: 11,
    fontWeight: '900',
    color: '#fff',
  },
  dayNameRow: {
    flexDirection: 'row',
    marginBottom: 4,
  },
  dayName: {
    flex: 1,
    textAlign: 'center',
    fontSize: 11,
    fontWeight: '700',
    color: MK.faint,
  },
  dayNameSun: { color: MK.pinkInk },
  dayNameSat: { color: '#3E6FD8' },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  cell: {
    width: `${100 / 7}%`,
    alignItems: 'center',
    marginBottom: 4,
  },
  dayCircle: {
    width: CELL_SIZE,
    height: CELL_SIZE,
    borderRadius: CELL_SIZE / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayCircleAttended: {
    backgroundColor: MK.primary,
  },
  dayCircleToday: {
    borderWidth: 2,
    borderColor: MK.pinkInk,
  },
  dayText: {
    fontSize: 13,
    fontWeight: '600',
    color: MK.ink,
  },
  dayTextAttended: {
    color: '#fff',
    fontWeight: '900',
  },
  dayTextToday: {
    color: MK.pinkInk,
    fontWeight: '900',
  },
  dayTextFuture: {
    color: '#ccc',
  },
  dayTextSun: { color: MK.pinkInk },
  dayTextSat: { color: '#3E6FD8' },
});

// ── 화면 스타일 ──
const st = StyleSheet.create({
  root: { flex: 1, backgroundColor: MK.bg },
  header: { paddingHorizontal: 20, paddingVertical: 14, backgroundColor: 'rgba(255,255,255,0.85)', borderBottomWidth: 1, borderBottomColor: MK.line },
  headerTitle: { fontWeight: '800', fontSize: 22, color: MK.ink },
  scroll: { padding: 16, gap: 12, paddingBottom: 40 },
  center: { paddingVertical: 80, alignItems: 'center' },
  errorText: { fontSize: 14, fontWeight: '700', color: MK.danger },

  card: { backgroundColor: '#fff', borderRadius: 22, padding: 16, ...SHADOW },
  cardTitle: { fontWeight: '800', fontSize: 18, color: MK.ink },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  hint: { fontSize: 12, color: MK.sub },

  profileRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  avatar: { width: 88, height: 88, borderRadius: 44, alignItems: 'center', justifyContent: 'center' },
  avatarImg: { width: 72, height: 72 },
  avatarEdit: { position: 'absolute', bottom: -4, backgroundColor: MK.primary, borderRadius: 10, paddingHorizontal: 8, paddingVertical: 2 },
  avatarEditText: { fontSize: 10, fontWeight: '700', color: '#fff' },
  nickname: { fontWeight: '800', fontSize: 22, color: MK.ink, flexShrink: 1 },
  nickRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  nickPen: { fontSize: 16, color: MK.faint },
  nickInput: { height: 50, borderRadius: 14, borderWidth: 1.5, borderColor: '#E4DFF5', backgroundColor: '#FAF9FF', paddingHorizontal: 14, fontSize: 16, color: MK.ink },
  repBadge: { alignSelf: 'flex-start', backgroundColor: '#FFE08A', borderWidth: 1, borderColor: '#E8B93A', borderRadius: 10, paddingHorizontal: 9, paddingVertical: 2 },
  repBadgeText: { fontSize: 12, fontWeight: '700', color: '#6B4A00' },
  pillRow: { flexDirection: 'row', gap: 6 },
  pill: { borderRadius: 12, paddingHorizontal: 10, paddingVertical: 3 },
  pillText: { fontWeight: '800', fontSize: 14 },

  ghostBtn: { height: 36, paddingHorizontal: 12, borderRadius: 18, backgroundColor: '#F1EEFF', justifyContent: 'center' },
  ghostBtnText: { fontSize: 12, fontWeight: '700', color: MK.primary },
  mainBtn: { height: 36, paddingHorizontal: 14, borderRadius: 18, backgroundColor: MK.pink, justifyContent: 'center', minWidth: 96, alignItems: 'center' },
  mainBtnDone: { backgroundColor: '#C9C2E6' },
  mainBtnText: { fontWeight: '800', fontSize: 14, color: '#fff' },

  badgeGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 },
  badgeTile: { width: '31.5%', alignItems: 'center', gap: 3, paddingVertical: 10, borderRadius: 16, borderWidth: 2, borderColor: '#EFEBF8', backgroundColor: '#fff' },
  badgeTileOn: { borderColor: MK.primary, backgroundColor: '#F4F1FF' },
  medal: { width: 46, height: 46, borderRadius: 23, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  medalStar: { fontSize: 22 },
  badgeName: { fontWeight: '800', fontSize: 13, color: MK.ink },
  badgeTier: { fontSize: 11, fontWeight: '700' },

  postTab: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16, backgroundColor: '#F4F1FF' },
  postTabOn: { backgroundColor: MK.primary },
  postTabText: { fontSize: 12.5, fontWeight: '700', color: MK.sub },
  postTabTextOn: { color: '#fff' },
  empty: { textAlign: 'center', paddingVertical: 18, fontSize: 13, color: MK.sub },
  postItem: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 11, borderTopWidth: 1, borderTopColor: MK.line },
  postType: { borderRadius: 9, paddingHorizontal: 7, paddingVertical: 2 },
  postTypeText: { fontSize: 10.5, fontWeight: '700', color: MK.ink },
  postTitle: { flex: 1, fontSize: 14, fontWeight: '600', color: MK.ink },
  postMeta: { fontSize: 11.5, color: MK.sub },

  privacy: { textAlign: 'center', fontSize: 12, color: MK.sub, marginTop: 4 },
  logout: { alignSelf: 'center', paddingHorizontal: 18, paddingVertical: 10 },
  adminBtn: { height: 48, borderRadius: 14, backgroundColor: '#2E2660', alignItems: 'center', justifyContent: 'center', marginTop: 6 },
  adminBtnText: { fontSize: 14, fontWeight: '800', color: '#FFFFFF' },
  logoutText: { fontSize: 13, fontWeight: '700', color: MK.faint, textDecorationLine: 'underline' },

  overlay: { flex: 1, backgroundColor: 'rgba(30,20,60,0.45)', justifyContent: 'center', padding: 24 },
  sheet: { backgroundColor: '#fff', borderRadius: 24, padding: 20, gap: 14 },
  avatarGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, justifyContent: 'center' },
  avatarChoice: { width: 84, height: 84, borderRadius: 42, alignItems: 'center', justifyContent: 'center', borderWidth: 3, borderColor: 'transparent' },
  avatarChoiceOn: { borderColor: MK.primary },
});
