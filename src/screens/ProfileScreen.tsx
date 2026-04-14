import React, { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  ActivityIndicator, ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { MainStackParamList } from '../navigation/types';
import { supabase } from '../services/supabase';
import AnimatedBackground from '../components/AnimatedBackground';

interface Profile {
  nickname: string;
  birth_date: string | null;
  level: number;
  points: number;
}

function getTodayStr(): string {
  return new Date().toISOString().split('T')[0]; // YYYY-MM-DD
}

function formatBirthDate(raw: string | null): string {
  if (!raw) return '미등록';
  const d = new Date(raw);
  if (isNaN(d.getTime())) return '미등록';
  return `${d.getFullYear()}년 ${d.getMonth() + 1}월 ${d.getDate()}일`;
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

// ── 메인 화면 ───────────────────────────────────────────
type Nav = StackNavigationProp<MainStackParamList>;

export default function ProfileScreen() {
  const navigation = useNavigation<Nav>();
  const [profile, setProfile]             = useState<Profile | null>(null);
  const [loading, setLoading]             = useState(true);
  const [error, setError]                 = useState<string | null>(null);
  const [attendedToday, setAttendedToday] = useState(false);
  const [attendedDays, setAttendedDays]   = useState<Set<number>>(new Set());
  const [attendLoading, setAttendLoading] = useState(false);
  const [showCalendar, setShowCalendar]   = useState(false);

  useEffect(() => {
    async function fetchProfile() {
      try {
        const { data: { user }, error: userErr } = await supabase.auth.getUser();
        if (userErr || !user) throw new Error('로그인 정보를 불러올 수 없어요.');

        const { data, error: dbErr } = await supabase
          .from('profiles')
          .select('nickname, birth_date, level, points')
          .eq('id', user.id)
          .single();

        if (dbErr) throw new Error(dbErr.message);
        setProfile(data as Profile);

        // 이번 달 출석 기록 조회
        const now        = new Date();
        const monthStart = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01T00:00:00.000Z`;
        const { data: rows } = await supabase
          .from('point_history')
          .select('created_at')
          .eq('user_id', user.id)
          .eq('action', 'attendance')
          .gte('created_at', monthStart);

        const days = new Set<number>((rows ?? []).map(r => new Date(r.created_at).getDate()));
        setAttendedDays(days);
        setAttendedToday(days.has(now.getDate()));
      } catch (e: any) {
        setError(e.message ?? '알 수 없는 오류');
      } finally {
        setLoading(false);
      }
    }

    fetchProfile();
  }, []);

  async function handleAttendance() {
    if (attendedToday || attendLoading) return;
    setAttendLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      // 중복 방지: DB에서 한 번 더 확인
      const today = getTodayStr();
      const { data: existing } = await supabase
        .from('point_history')
        .select('id')
        .eq('user_id', user.id)
        .eq('action', 'attendance')
        .gte('created_at', `${today}T00:00:00.000Z`)
        .maybeSingle();

      if (existing) {
        setAttendedToday(true);
        return;
      }

      // 출석 기록 insert
      await supabase.from('point_history').insert({
        user_id: user.id,
        action: 'attendance',
        points: 10,
      });

      // 포인트 업데이트
      const { data: prof } = await supabase
        .from('profiles')
        .select('points')
        .eq('id', user.id)
        .single();

      const newPoints = (prof?.points ?? 0) + 10;
      await supabase
        .from('profiles')
        .update({ points: newPoints })
        .eq('id', user.id);

      // 로컬 상태 반영
      const todayDate = new Date().getDate();
      setAttendedToday(true);
      setAttendedDays(prev => new Set([...prev, todayDate]));
      setProfile(prev => prev ? { ...prev, points: newPoints } : prev);
    } finally {
      setAttendLoading(false);
    }
  }

  return (
    <View style={styles.root}>
      <AnimatedBackground />

      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>

        {/* 헤더 */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <Text style={styles.backText}>← 뒤로</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>내 프로필</Text>
          <View style={styles.headerRight} />
        </View>

        <ScrollView
          contentContainerStyle={styles.scroll}
          showsVerticalScrollIndicator={false}
        >

          {/* 로딩 */}
          {loading && (
            <View style={styles.center}>
              <ActivityIndicator size="large" color="#ff2d55" />
              <Text style={styles.loadingText}>불러오는 중...</Text>
            </View>
          )}

          {/* 에러 */}
          {!loading && error && (
            <View style={styles.center}>
              <Text style={styles.errorEmoji}>😢</Text>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          )}

          {/* 프로필 카드 */}
          {!loading && profile && (
            <>
              {/* 아바타 + 닉네임 */}
              <View style={styles.card}>
                <View style={styles.avatarWrap}>
                  <View style={styles.avatar}>
                    <Text style={styles.avatarEmoji}>🦉</Text>
                  </View>
                </View>
                <Text style={styles.nickname}>{profile.nickname}</Text>

                {/* 레벨 / 포인트 뱃지 */}
                <View style={styles.badgeRow}>
                  <View style={[styles.badge, styles.badgeLv]}>
                    <Text style={styles.badgeLabel}>LEVEL</Text>
                    <Text style={styles.badgeValue}>LV.{profile.level}</Text>
                  </View>
                  <View style={[styles.badge, styles.badgePt]}>
                    <Text style={styles.badgeLabel}>POINT</Text>
                    <Text style={styles.badgeValue}>{profile.points.toLocaleString()}P</Text>
                  </View>
                </View>
              </View>

              {/* 정보 카드 */}
              <View style={styles.infoCard}>
                <View style={styles.infoRow}>
                  <Text style={styles.infoLabel}>생년월일</Text>
                  <Text style={styles.infoValue}>{formatBirthDate(profile.birth_date)}</Text>
                </View>
              </View>

              {/* 출석체크 카드 */}
              <View style={styles.attendCard}>
                {/* 카드 헤더: 제목 + 버튼들 */}
                <View style={styles.attendHeader}>
                  <Text style={styles.attendTitle}>출석체크</Text>
                  <View style={styles.attendBtnRow}>
                    <TouchableOpacity
                      style={styles.calToggleBtn}
                      activeOpacity={0.75}
                      onPress={() => setShowCalendar(v => !v)}
                    >
                      <Text style={styles.calToggleText}>
                        {showCalendar ? '달력 닫기 ▲' : '달력 보기 ▼'}
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.attendBtn, attendedToday && styles.attendBtnDone]}
                      activeOpacity={0.75}
                      onPress={handleAttendance}
                      disabled={attendedToday || attendLoading}
                    >
                      {attendLoading
                        ? <ActivityIndicator size="small" color="#fff" />
                        : <Text style={styles.attendBtnText}>
                            {attendedToday ? '출석 완료 ✅' : '출석하기 +10P'}
                          </Text>
                      }
                    </TouchableOpacity>
                  </View>
                </View>

                {/* 달력 (토글) */}
                {showCalendar && <AttendanceCalendar attendedDays={attendedDays} />}
              </View>

              {/* 친구 관리 버튼 */}
              <TouchableOpacity
                style={styles.friendsBtn}
                activeOpacity={0.75}
                onPress={() => navigation.navigate('Friends')}
              >
                <Text style={styles.friendsBtnText}>👥 친구 관리</Text>
              </TouchableOpacity>
            </>
          )}

        </ScrollView>

        {/* 로그아웃 — 우측 하단 고정 */}
        <TouchableOpacity
          style={styles.logoutBtn}
          onPress={() => supabase.auth.signOut()}
        >
          <Text style={styles.logoutText}>로그아웃</Text>
        </TouchableOpacity>

      </SafeAreaView>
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
    fontSize: 14,
    fontWeight: '900',
    color: '#000',
    letterSpacing: 0.5,
  },
  countBadge: {
    backgroundColor: '#00c853',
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
    color: '#888',
  },
  dayNameSun: { color: '#ff2d55' },
  dayNameSat: { color: '#3b82f6' },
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
    backgroundColor: '#00c853',
  },
  dayCircleToday: {
    borderWidth: 2,
    borderColor: '#ff2d55',
  },
  dayText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#333',
  },
  dayTextAttended: {
    color: '#fff',
    fontWeight: '900',
  },
  dayTextToday: {
    color: '#ff2d55',
    fontWeight: '900',
  },
  dayTextFuture: {
    color: '#ccc',
  },
  dayTextSun: { color: '#ff2d55' },
  dayTextSat: { color: '#3b82f6' },
});

// ── 화면 스타일 ─────────────────────────────────────────
const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#e0fdf4',
  },
  safe: {
    flex: 1,
    backgroundColor: 'transparent',
  },

  /* 헤더 */
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(255,255,255,0.75)',
    borderBottomWidth: 1.5,
    borderBottomColor: 'rgba(0,0,0,0.15)',
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  backBtn: { width: 60 },
  backText: {
    fontSize: 14,
    fontWeight: '900',
    color: '#ff2d55',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '900',
    color: '#000',
    letterSpacing: 1,
  },
  headerRight: { width: 60 },

  /* 스크롤 */
  scroll: {
    paddingHorizontal: 18,
    paddingTop: 28,
    paddingBottom: 80,
    gap: 16,
  },

  /* 로딩 / 에러 */
  center: {
    alignItems: 'center',
    paddingTop: 80,
    gap: 12,
  },
  loadingText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#555',
  },
  errorEmoji: { fontSize: 48 },
  errorText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#ff2d55',
    textAlign: 'center',
  },

  /* 프로필 메인 카드 */
  card: {
    backgroundColor: 'rgba(255,255,255,0.85)',
    borderRadius: 16,
    borderWidth: 2,
    borderColor: '#000',
    paddingVertical: 28,
    paddingHorizontal: 20,
    alignItems: 'center',
    gap: 12,
    shadowColor: '#000',
    shadowOffset: { width: 4, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 5,
  },
  avatarWrap: { marginBottom: 4 },
  avatar: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: '#FF8C00',
    borderWidth: 3,
    borderColor: '#000',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarEmoji: { fontSize: 48 },
  nickname: {
    fontSize: 26,
    fontWeight: '900',
    color: '#000',
    letterSpacing: 0.5,
  },

  /* 뱃지 행 */
  badgeRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 4,
  },
  badge: {
    flex: 1,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#000',
    paddingVertical: 10,
    alignItems: 'center',
    gap: 2,
    shadowColor: '#000',
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 3,
  },
  badgeLv: { backgroundColor: '#ff2d55' },
  badgePt: { backgroundColor: '#00c853' },
  badgeLabel: {
    fontSize: 10,
    fontWeight: '900',
    color: 'rgba(255,255,255,0.8)',
    letterSpacing: 1,
  },
  badgeValue: {
    fontSize: 20,
    fontWeight: '900',
    color: '#fff',
    letterSpacing: 0.5,
  },

  /* 정보 카드 */
  infoCard: {
    backgroundColor: 'rgba(255,255,255,0.85)',
    borderRadius: 14,
    borderWidth: 2,
    borderColor: '#000',
    paddingHorizontal: 18,
    paddingVertical: 14,
    shadowColor: '#000',
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 3,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  infoLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: '#555',
    flex: 1,
  },
  infoValue: {
    fontSize: 14,
    fontWeight: '900',
    color: '#000',
  },

  /* 출석체크 카드 */
  attendCard: {
    backgroundColor: 'rgba(255,255,255,0.85)',
    borderRadius: 14,
    borderWidth: 2,
    borderColor: '#000',
    paddingHorizontal: 16,
    paddingVertical: 16,
    shadowColor: '#000',
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 3,
  },
  attendHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  attendTitle: {
    fontSize: 15,
    fontWeight: '900',
    color: '#000',
    letterSpacing: 0.5,
  },
  attendBtnRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  calToggleBtn: {
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: '#aaa',
    backgroundColor: 'rgba(0,0,0,0.04)',
  },
  calToggleText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#666',
  },
  attendBtn: {
    backgroundColor: '#ff2d55',
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: '#000',
    minWidth: 110,
    alignItems: 'center',
  },
  attendBtnDone: {
    backgroundColor: '#00c853',
    borderColor: '#000',
  },
  attendBtnText: {
    fontSize: 12,
    fontWeight: '900',
    color: '#fff',
  },

  /* 친구 관리 버튼 */
  friendsBtn: {
    alignSelf: 'flex-start',
    borderWidth: 1.5,
    borderColor: '#00c853',
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 7,
    backgroundColor: 'rgba(255,255,255,0.85)',
  },
  friendsBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#00c853',
  },

  /* 로그아웃 — 우측 하단 고정 */
  logoutBtn: {
    position: 'absolute',
    bottom: 30,
    right: 24,
    borderWidth: 1,
    borderColor: '#ff2d55',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  logoutText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#ff2d55',
  },
});
