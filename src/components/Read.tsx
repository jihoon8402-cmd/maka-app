// 글 읽기 화면 공용 부품 — 2026-12 리뉴얼
// 헤더(게시판 이름) · 작성자 줄(동그란 프로필) · 공감/댓글/신고 줄 · 댓글 한 개
import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import Svg, { Path, Circle } from 'react-native-svg';
import { MK, FONT } from '../theme/arcade';

/* ── 아이콘 (이모지 대신 선 아이콘) ── */
export function Icon({ name, size = 18, color = MK.sub, fill }: { name: 'heart' | 'chat' | 'eye' | 'flag' | 'trash'; size?: number; color?: string; fill?: string }) {
  const p = { fill: 'none', stroke: color, strokeWidth: 2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {name === 'heart' && <Path {...p} fill={fill ?? 'none'} d="M12 20s-7-4.4-9.2-8.6C1.4 8.6 3 5 6.6 5c2 0 3.4 1.1 4.4 2.5C12 6.1 13.4 5 15.4 5 19 5 20.6 8.6 19.2 11.4 17 15.6 12 20 12 20z" />}
      {name === 'chat' && <Path {...p} d="M4 5h16v11H9l-5 4z" />}
      {name === 'eye' && (<><Path {...p} d="M2 12s3.6-6 10-6 10 6 10 6-3.6 6-10 6S2 12 2 12z" /><Circle {...p} cx={12} cy={12} r={2.6} /></>)}
      {name === 'flag' && <Path {...p} d="M5 21V4m0 0h11l-2 4 2 4H5" />}
      {name === 'trash' && <Path {...p} d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" />}
    </Svg>
  );
}

/* ── 헤더: 뒤로 + 게시판 이름 (색 점) ── */
export function ReadHeader({ board, color, onBack }: { board: string; color: string; onBack: () => void }) {
  return (
    <View style={st.header}>
      <TouchableOpacity onPress={onBack} style={st.back} accessibilityLabel="뒤로">
        <Text style={st.backIcon}>‹</Text>
      </TouchableOpacity>
      <View style={[st.boardDot, { backgroundColor: color }]} />
      <Text style={st.board}>{board}</Text>
    </View>
  );
}

/* ── 말머리 칩 ── */
export function Chip({ label, color, ink = MK.ink }: { label: string; color: string; ink?: string }) {
  return <View style={[st.chip, { backgroundColor: color }]}><Text style={[st.chipText, { color: ink }]}>{label}</Text></View>;
}

/* ── 동그란 프로필 (익명은 회색 물음표, 나머지는 첫 글자) ── */
const AV_COLORS = ['#FFE08A', '#CFE0FF', '#FFD6E0', '#D9F2E3', '#E6DBFF', '#FFE2C6'];
export function Avatar({ name, size = 40, official }: { name?: string | null; size?: number; official?: boolean }) {
  const anon = !name || name === '익명';
  const ch = official ? 'M' : anon ? '?' : name!.trim().charAt(0);
  const bg = official ? MK.primary : anon ? '#ECE9F5' : AV_COLORS[(name!.charCodeAt(0) || 0) % AV_COLORS.length];
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: bg, alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ fontFamily: official ? FONT.en : FONT.kr, fontSize: size * 0.42, color: official ? '#fff' : anon ? MK.faint : MK.ink }}>{ch}</Text>
    </View>
  );
}

/* ── 작성자 줄 ── */
export function AuthorRow({ name, date, views, official }: { name?: string | null; date: string; views?: number; official?: boolean }) {
  return (
    <View style={st.author}>
      <Avatar name={name} official={official} />
      <View style={{ flex: 1 }}>
        <Text style={st.authorName}>{official ? '마카 운영팀' : (name || '익명')}</Text>
        <View style={st.authorMeta}>
          <Text style={st.meta}>{date}</Text>
          {views != null && (<><Text style={st.meta}>·</Text><Icon name="eye" size={14} color={MK.faint} /><Text style={st.meta}>{views}</Text></>)}
        </View>
      </View>
    </View>
  );
}

/* ── 공감 · 댓글 · 신고 줄 (본문 바로 아래) ── */
export function ReactionRow({ liked, likeCount, onLike, commentCount, isAdmin, onReport, onDelete }: {
  liked: boolean; likeCount: number; onLike: () => void; commentCount?: number;
  isAdmin?: boolean; onReport: () => void; onDelete?: () => void;
}) {
  return (
    <View style={st.reactions}>
      <TouchableOpacity onPress={onLike} disabled={liked} accessibilityLabel={`공감 ${likeCount}`}
        style={[st.likeBtn, liked && st.likeBtnOn]}>
        <Icon name="heart" size={20} color={liked ? '#fff' : MK.pinkInk} fill={liked ? '#fff' : 'none'} />
        <Text style={[st.likeText, liked && { color: '#fff' }]}>공감 {likeCount}</Text>
      </TouchableOpacity>
      {commentCount != null && (
        <View style={st.cmtCount}>
          <Icon name="chat" size={18} color={MK.primary} />
          <Text style={st.cmtCountText}>{commentCount}</Text>
        </View>
      )}
      <TouchableOpacity style={st.report} onPress={isAdmin ? onDelete : onReport}>
        <Icon name={isAdmin ? 'trash' : 'flag'} size={15} color={isAdmin ? MK.danger : MK.faint} />
        <Text style={[st.reportText, isAdmin && { color: MK.danger }]}>{isAdmin ? '삭제' : '신고'}</Text>
      </TouchableOpacity>
    </View>
  );
}

/* ── 댓글 한 개 ── */
export function CommentItem({ name, date, content }: { name?: string | null; date: string; content: string }) {
  return (
    <View style={st.cmt}>
      <Avatar name={name} size={32} />
      <View style={{ flex: 1, gap: 4 }}>
        <View style={st.cmtTop}>
          <Text style={st.cmtName}>{name || '익명'}</Text>
          <Text style={st.meta}>{date}</Text>
        </View>
        <View style={st.bubble}><Text style={st.cmtText}>{content}</Text></View>
      </View>
    </View>
  );
}

export const readStyles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#FFFFFF' },
  content: { paddingHorizontal: 22, paddingTop: 20, paddingBottom: 40 },
  title: { fontSize: 22, fontWeight: '800', lineHeight: 31, color: MK.ink, marginTop: 10 },
  sub: { fontSize: 14.5, lineHeight: 21, color: MK.sub, marginTop: 6 },
  body: { fontSize: 16.5, lineHeight: 29, color: '#2E2A40', marginTop: 22 },
  image: { width: '100%', aspectRatio: 4 / 3, borderRadius: 18, marginTop: 18, backgroundColor: '#F1EEFF' },
  cmtSection: { backgroundColor: '#F7F5FD', paddingHorizontal: 22, paddingTop: 20, paddingBottom: 30, gap: 16, flexGrow: 1 },
  cmtHeader: { fontSize: 16, fontWeight: '800', color: MK.ink },
  cmtEmpty: { fontSize: 13.5, color: MK.sub, textAlign: 'center', paddingVertical: 16 },
});

const st = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 10, paddingVertical: 6, backgroundColor: '#FFFFFF', borderBottomWidth: 1, borderBottomColor: '#EFEDF5' },
  back: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  backIcon: { fontSize: 32, lineHeight: 34, marginTop: -3, color: MK.ink },
  boardDot: { width: 10, height: 10, borderRadius: 5 },
  board: { fontSize: 15, fontWeight: '700', color: MK.sub },
  chip: { alignSelf: 'flex-start', borderRadius: 10, paddingHorizontal: 10, paddingVertical: 4 },
  chipText: { fontSize: 12, fontWeight: '700' },
  author: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 16 },
  authorName: { fontSize: 14.5, fontWeight: '700', color: MK.ink },
  authorMeta: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 },
  meta: { fontSize: 12.5, color: MK.faint },
  reactions: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 28 },
  likeBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 42, paddingHorizontal: 16, borderRadius: 21, borderWidth: 1.5, borderColor: '#FFC2CF', backgroundColor: '#FFF4F6' },
  likeBtnOn: { backgroundColor: MK.pink, borderColor: MK.pink },
  likeText: { fontSize: 14.5, fontWeight: '800', color: MK.pinkInk },
  cmtCount: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 42, paddingHorizontal: 14, borderRadius: 21, backgroundColor: '#F1EEFF' },
  cmtCountText: { fontSize: 14.5, fontWeight: '800', color: MK.primary },
  report: { marginLeft: 'auto', flexDirection: 'row', alignItems: 'center', gap: 4, padding: 8 },
  reportText: { fontSize: 13, color: MK.faint },
  cmt: { flexDirection: 'row', gap: 10 },
  cmtTop: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  cmtName: { fontSize: 13.5, fontWeight: '700', color: MK.ink },
  bubble: { alignSelf: 'flex-start', backgroundColor: '#FFFFFF', borderRadius: 16, borderTopLeftRadius: 4, paddingHorizontal: 14, paddingVertical: 10, maxWidth: '100%' },
  cmtText: { fontSize: 14.5, lineHeight: 21, color: '#2E2A40' },
});
