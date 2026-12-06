import React from 'react';
import { View, Text, TouchableOpacity, Image, StyleSheet, ImageSourcePropType } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { MainStackParamList } from '../navigation/types';
import { MK, FONT, SHADOW } from '../theme/arcade';
import { MASCOT } from '../theme/mascot';
import Svg, { Path, Circle } from 'react-native-svg';

function BookIcon() {
  return (
    <Svg width={54} height={54} viewBox="0 0 24 24" fill="none" stroke="#1E6B45" strokeWidth={1.8} strokeLinejoin="round">
      <Path d="M4 5h6a2 2 0 0 1 2 2v12a2 2 0 0 0-2-2H4zM20 5h-6a2 2 0 0 0-2 2v12a2 2 0 0 1 2-2h6z" />
    </Svg>
  );
}

type Nav = StackNavigationProp<MainStackParamList>;

// ── 콘텐츠 카드 ──
interface CardProps {
  no: string;
  title: string;
  sub: string;
  bg: string;
  img?: ImageSourcePropType;
  icon?: React.ReactNode;     // 그림 대신 아이콘 (새 마스코트 그림 오기 전 임시)
  imgH?: number;
  tag?: string;
  tagInk?: string;
  wide?: boolean;           // 와이드: 그림 왼쪽, 글자 오른쪽
  flex?: number;
  height: number;
  onPress: () => void;
}

function Card({ no, title, sub, bg, img, icon, imgH = 96, tag, tagInk = MK.pinkInk, wide, flex = 1, height, onPress }: CardProps) {
  return (
    <TouchableOpacity activeOpacity={0.85} onPress={onPress} accessibilityRole="button" accessibilityLabel={title}
      style={[st.card, { backgroundColor: bg, flex, height }, wide && st.cardWide]}>
      <View style={st.no}><Text style={st.noText}>{no}</Text></View>
      {tag ? <View style={st.tag}><Text style={[st.tagText, { color: tagInk }]}>{tag}</Text></View> : null}
      {wide ? (
        <>
          <View style={st.wideImgBox}>{icon ?? (img ? <Image source={img} style={{ height: imgH, width: imgH }} resizeMode="contain" /> : null)}</View>
          <View style={st.wideText}>
            <Text style={st.title} numberOfLines={1}>{title}</Text>
            <Text style={st.sub} numberOfLines={1}>{sub}</Text>
          </View>
        </>
      ) : (
        <>
          <View style={st.imgBox}>{icon ?? (img ? <Image source={img} style={{ height: imgH, width: '100%' }} resizeMode="contain" /> : null)}</View>
          <View style={st.band}>
            <Text style={st.title} numberOfLines={1}>{title}</Text>
            <Text style={st.sub} numberOfLines={1}>{sub}</Text>
          </View>
        </>
      )}
    </TouchableOpacity>
  );
}

// ── 광고 · 마카 추천 슬롯 ──
// 광고가 팔리기 전에는 마카 자체 홍보가 나와요. 실제 광고가 들어오면 label="광고"로 바꿔요.
type PromoIcon = 'flame' | 'paw' | 'pen';
function PromoGlyph({ kind, color }: { kind: PromoIcon; color: string }) {
  const p = { fill: 'none', stroke: color, strokeWidth: 2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  return (
    <Svg width={24} height={24} viewBox="0 0 24 24">
      {kind === 'flame' && <Path {...p} d="M12 3c1 4 6 6 6 11a6 6 0 0 1-12 0c0-3 2-4 2-7 2 1 3 2 4 4 .5-3-.5-5 0-8z" />}
      {kind === 'pen' && <Path {...p} d="M4 20l4-1L19 8l-3-3L5 16z" />}
      {kind === 'paw' && (<>
        <Circle {...p} cx={12} cy={15} r={4} />
        <Circle {...p} cx={6} cy={10} r={1.8} /><Circle {...p} cx={18} cy={10} r={1.8} />
        <Circle {...p} cx={9.5} cy={6} r={1.8} /><Circle {...p} cx={14.5} cy={6} r={1.8} />
      </>)}
    </Svg>
  );
}

function PromoSlot({ label, title, sub, dot, icon, ink, flex = 1, height, onPress }: {
  label: string; title: string; sub: string; dot: string; icon: PromoIcon; ink: string; flex?: number; height: number; onPress: () => void;
}) {
  return (
    <TouchableOpacity activeOpacity={0.85} onPress={onPress} style={[st.promo, { flex, height }]} accessibilityRole="button" accessibilityLabel={title}>
      <View style={[st.promoDot, { backgroundColor: dot }]}><PromoGlyph kind={icon} color={ink} /></View>
      <View style={{ flex: 1 }}>
        <Text style={st.promoTitle} numberOfLines={2}>{title}</Text>
        <Text style={st.sub} numberOfLines={1}>{sub}</Text>
      </View>
      <Text style={st.promoLabel}>{label}</Text>
    </TouchableOpacity>
  );
}

export default function CardGrid() {
  const navigation = useNavigation<Nav>();
  const soon = (title: string) => navigation.navigate('ComingSoon', { title });

  return (
    <View style={st.grid}>
      {/* 1줄: 4컷 만화(2/3) + 게임 소식(1/3) */}
      <View style={st.row}>
        <Card no="01" title="4컷 만화" sub="새 에피소드 보러 가기" bg={MK.yellow} img={MASCOT.comic} imgH={112}
          tag="번쩍!" flex={2} height={180} onPress={() => navigation.navigate('MangaList')} />
        <Card no="02" title="게임 소식" sub="패치 · 이벤트 · 팁" bg={MK.blue} img={MASCOT.game} imgH={112}
          flex={1} height={180} onPress={() => navigation.navigate('GameTips')} />
      </View>

      {/* 2줄: 밸런스 게임 · 토론 (와이드) */}
      <Card no="03" title="밸런스 게임 · 토론" sub="오늘의 질문에 한 표!" bg={MK.rose} img={MASCOT.balance} imgH={98}
        tag="투표!" wide height={112} onPress={() => soon('밸런스 게임 · 토론')} />

      {/* 추천 1 (와이드) */}
      <PromoSlot label="마카 추천" title="지금 인기 있는 글 모아보기" sub="공감 많이 받은 글을 한 번에" dot={MK.mint} icon="flame" ink="#1E6B45"
        height={84} onPress={() => navigation.navigate('MainTabs', { screen: 'PopularTab' } as any)} />

      {/* 3줄: 퀴즈(1/2) + 오늘의 한 줄(1/2) */}
      <View style={st.row}>
        <Card no="04" title="퀴즈" sub="풀고 포인트 받기" bg={MK.mint} img={MASCOT.quiz} imgH={94}
          tag="+P" tagInk="#1E6B45" height={164} onPress={() => soon('퀴즈')} />
        <Card no="05" title="오늘의 한 줄" sub="영어 · 한자 · 발음 듣기" bg={MK.lilac} img={MASCOT.line} imgH={94}
          height={164} onPress={() => soon('오늘의 한 줄')} />
      </View>

      {/* 4줄: 상식·꿀팁(2/5) + 자유 이야기(3/5) */}
      <View style={st.row}>
        <Card no="06" title="상식 · 꿀팁" sub="역사 · 넌센스" bg={MK.peach} img={MASCOT.tip} imgH={98}
          flex={2} height={164} onPress={() => navigation.navigate('HoneyTip')} />
        <Card no="07" title="자유 이야기" sub="고민 · TMI 아무거나" bg={MK.sky} img={MASCOT.talk} imgH={98}
          tag="익명!" tagInk="#2F4F99" flex={3} height={164} onPress={() => navigation.navigate('Worry')} />
      </View>

      {/* 추천 2 + 3 (정사각 2개) */}
      <View style={st.row}>
        <PromoSlot label="마카 추천" title="내 캐릭터 고르기" sub="동물 친구 6마리 중에서" dot={MK.yellow} icon="paw" ink="#6B4A00"
          height={110} onPress={() => navigation.navigate('MainTabs', { screen: 'MyTab' } as any)} />
        <PromoSlot label="마카 추천" title="이야기 쓰고 포인트 받기" sub="익명으로 써도 돼요" dot={MK.rose} icon="pen" ink="#9A2A4A"
          height={110} onPress={() => navigation.navigate('WorryWrite')} />
      </View>

      {/* 5줄: 독후감 (와이드) */}
      <Card no="08" title="독후감" sub="읽은 책 이야기 나누기" bg={MK.mint} icon={<BookIcon />}
        wide height={100} onPress={() => navigation.navigate('BookReview')} />
    </View>
  );
}

const st = StyleSheet.create({
  grid: { gap: 12 },
  row: { flexDirection: 'row', gap: 12 },
  card: { borderRadius: MK.radius, overflow: 'hidden', ...SHADOW },
  cardWide: { flexDirection: 'row' },
  no: { position: 'absolute', top: 10, left: 10, zIndex: 2, backgroundColor: '#fff', borderRadius: 10, paddingHorizontal: 8, paddingVertical: 2 },
  noText: { fontFamily: 'Fredoka', fontSize: 12, color: MK.primary },
  tag: { position: 'absolute', top: 10, right: 10, zIndex: 2, backgroundColor: '#fff', paddingHorizontal: 10, paddingVertical: 3, borderTopLeftRadius: 12, borderTopRightRadius: 12, borderBottomRightRadius: 12, borderBottomLeftRadius: 3 },
  tagText: { fontFamily: FONT.kr, fontSize: 13 },
  imgBox: { flex: 1, alignItems: 'center', justifyContent: 'flex-end', paddingTop: 16 },
  band: { backgroundColor: 'rgba(255,255,255,0.9)', paddingHorizontal: 12, paddingVertical: 9 },
  wideImgBox: { width: 116, alignItems: 'center', justifyContent: 'center', paddingTop: 10 },
  wideText: { flex: 1, justifyContent: 'flex-end', paddingRight: 14, paddingBottom: 14, paddingLeft: 4 },
  title: { fontFamily: FONT.kr, fontSize: 17, color: MK.ink },
  sub: { fontSize: 12, color: MK.sub, marginTop: 1 },
  promo: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, borderRadius: MK.radius, backgroundColor: '#fff', borderWidth: 1.5, borderColor: '#E4DFF5' },
  promoDot: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  promoTitle: { fontFamily: FONT.kr, fontSize: 15, color: MK.ink },
  promoLabel: { position: 'absolute', top: 8, right: 10, fontSize: 10, fontWeight: '700', color: MK.sub },
});
