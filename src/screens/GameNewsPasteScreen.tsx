// 관리자 — 게임 소식 초안 붙여넣기: 붙여넣기 → 미리보기 → 올리기
import React, { useCallback, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { toast } from '../components/Toast';
import { appAlert } from '../components/Dialog';
import { KeyboardScrollView } from '../components/KeyboardView';
import { AdminTabs } from './DebateAdminScreen';
import { fetchMyProfile } from '../services/profile';
import { catOf } from '../services/gameNews';
import { Body } from './GameTipDetailScreen';
import { Draft, SAMPLE, markDuplicates, parseDrafts, publishDrafts } from '../services/newsPaste';

const INK = '#2D2550', SUB = '#5E5780', FAINT = '#8A84A8', SOFT = '#F4F1FF', BLUE = '#2F4F99', LINEC = '#ECE8F7';

export default function GameNewsPasteScreen() {
  const navigation = useNavigation<any>();
  const [allowed, setAllowed] = useState<boolean | null>(null);
  const [raw, setRaw] = useState('');
  const [drafts, setDrafts] = useState<Draft[] | null>(null);
  const [showHelp, setShowHelp] = useState(false);
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState<Record<number, boolean>>({});

  useFocusEffect(useCallback(() => { fetchMyProfile().then(p => setAllowed(!!p?.is_admin)); }, []));

  async function preview() {
    if (!raw.trim()) { toast('받은 글 묶음을 붙여넣어 주세요', 'error'); return; }
    const parsed = parseDrafts(raw);
    if (!parsed.length) { toast("글을 못 찾았어요. '=== 글'로 시작하는지 확인해 주세요", 'error'); return; }
    setDrafts(await markDuplicates(parsed));
  }

  function publish() {
    if (!drafts) return;
    const n = drafts.filter(d => d.include && !d.errors.length).length;
    if (!n) { toast('올릴 글을 골라 주세요', 'error'); return; }
    appAlert('게임 소식 올리기', `${n}개 글을 지금 공개할까요?`, [
      { text: '취소', style: 'cancel' },
      { text: '올리기', onPress: async () => {
        setBusy(true);
        try {
          const done = await publishDrafts(drafts);
          toast(`${done}개 올렸어요`);
          setRaw(''); setDrafts(null);
          navigation.navigate('GameTips');
        } catch { toast('올리지 못했어요. 잠시 후 다시 해 주세요', 'error'); }
        setBusy(false);
      } },
    ]);
  }

  const toggle = (i: number) => drafts && setDrafts(drafts.map((d, j) => j === i && !d.errors.length ? { ...d, include: !d.include } : d));

  if (allowed === false) {
    return <SafeAreaView style={[st.root, { alignItems: 'center', justifyContent: 'center' }]}><Text style={{ color: FAINT }}>관리자만 볼 수 있는 화면이에요</Text></SafeAreaView>;
  }

  const count = drafts?.filter(d => d.include && !d.errors.length).length ?? 0;
  return (
    <View style={st.root}>
      <SafeAreaView style={{ flex: 1 }} edges={['top', 'bottom']}>
        <View style={st.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={st.back} accessibilityLabel="뒤로"><Text style={st.backIcon}>‹</Text></TouchableOpacity>
          <Text style={st.headerTitle}>주간 확인 (관리자)</Text>
        </View>
        <AdminTabs active="game" />

        <KeyboardScrollView contentContainerStyle={{ padding: 18, gap: 12, paddingBottom: 40 }}>
          {!drafts ? (
            <>
              <View style={st.card}>
                <Text style={st.title}>게임 소식 초안 붙여넣기</Text>
                <Text style={st.note}>Claude가 써 준 글 묶음을 통째로 복사해서 아래 칸을 길게 눌러 붙여넣으세요. 글 모양(요약 상자, 소제목, 굵은 글씨)은 앱이 알아서 맞춰요.</Text>
                <TextInput style={st.paste} multiline value={raw} onChangeText={setRaw} textAlignVertical="top"
                  placeholder={'=== 글\n종류: 꿀팁·공략\n게임: 마인크래프트\n제목: …\n요약: …\n본문:\n…'} placeholderTextColor="#A9A4C2" autoCorrect={false} autoCapitalize="none" />
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  {!!raw && <TouchableOpacity style={[st.btn, { backgroundColor: '#fff' }]} onPress={() => setRaw('')}><Text style={st.btnText}>지우기</Text></TouchableOpacity>}
                  <TouchableOpacity style={[st.btn, { flex: 1, backgroundColor: INK }]} onPress={preview}><Text style={[st.btnText, { color: '#fff' }]}>미리보기</Text></TouchableOpacity>
                </View>
              </View>
              <TouchableOpacity onPress={() => setShowHelp(v => !v)}><Text style={st.helpLink}>{showHelp ? '형식 안내 닫기' : '형식 안내 보기 ›'}</Text></TouchableOpacity>
              {showHelp && (
                <View style={st.help}>
                  <Text style={st.note}>글마다 "=== 글"로 시작해요. 종류는 알림 / 업데이트 / 이벤트·보상 / 꿀팁·공략 중 하나. 요약은 3줄까지. "본문:" 아래는 전부 본문이에요.</Text>
                  <Text style={st.code}>{SAMPLE}</Text>
                </View>
              )}
            </>
          ) : (
            <>
              <View style={st.sumBar}>
                <Text style={st.sumText}>글 {drafts.length}개 찾음 · {count}개 올릴 예정</Text>
                <TouchableOpacity onPress={() => setDrafts(null)}><Text style={st.helpLink}>다시 붙여넣기</Text></TouchableOpacity>
              </View>
              {drafts.map((d, i) => {
                const c = catOf(d.category);
                const bad = d.errors.length > 0;
                return (
                  <View key={i}
                    style={[st.item, d.include && { borderColor: BLUE }, bad && { borderColor: '#F3B3C0', backgroundColor: '#FFF6F8' }]}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      <Text style={[st.tag, { backgroundColor: c.bg, color: c.ink }]}>{c.label}</Text>
                      <Text style={st.game}>{d.game_name}</Text>
                      <View style={{ flex: 1 }} />
                      {bad ? <Text style={st.err}>빠진 칸: {d.errors.join(', ')}</Text>
                        : d.dup ? <Text style={st.err}>이미 있는 제목</Text>
                        : <TouchableOpacity onPress={() => toggle(i)} hitSlop={10} style={st.pick}>
                            <Text style={{ fontSize: 12, fontWeight: '800', color: d.include ? BLUE : FAINT }}>{d.include ? '올림' : '안 올림'}</Text>
                            <View style={[st.check, d.include && { backgroundColor: BLUE, borderColor: BLUE }]}><Text style={{ color: '#fff', fontWeight: '800', fontSize: 13 }}>{d.include ? '✓' : ''}</Text></View>
                          </TouchableOpacity>}
                    </View>
                    <Text style={st.itemTitle}>{d.title || '(제목 없음)'}</Text>
                    {d.summary.length > 0 && (
                      <View style={st.sumBox}>{d.summary.map((x, k) => <Text key={k} style={st.sumLine}>✓ {x}</Text>)}</View>
                    )}
                    {open[i] ? <Body text={d.content} /> : <Text style={st.bodyPrev} numberOfLines={4}>{d.content.replace(/^## /gm, '').replace(/\*\*/g, '')}</Text>}
                    <TouchableOpacity onPress={() => setOpen({ ...open, [i]: !open[i] })} style={st.more}>
                      <Text style={st.moreText}>{open[i] ? '접기 ▲' : '본문 전체 보기 ▼ (실제 글 모양)'}</Text>
                    </TouchableOpacity>
                  </View>
                );
              })}
              <Text style={st.note}>오른쪽 위 체크를 누르면 올릴지 말지 바꿀 수 있어요. '본문 전체 보기'로 실제 글 모양을 끝까지 확인하세요. 이미 같은 제목이 있는 글은 자동으로 빠져요.</Text>
              <TouchableOpacity style={[st.btn, { height: 54, backgroundColor: BLUE }, (!count || busy) && { opacity: 0.4 }]} disabled={!count || busy} onPress={publish}>
                {busy ? <ActivityIndicator color="#fff" /> : <Text style={[st.btnText, { color: '#fff', fontSize: 16 }]}>{count}개 올리기</Text>}
              </TouchableOpacity>
            </>
          )}
        </KeyboardScrollView>
      </SafeAreaView>
    </View>
  );
}

const st = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#FFFFFF' },
  header: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 6 },
  back: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  backIcon: { fontSize: 32, lineHeight: 34, marginTop: -3, color: INK },
  headerTitle: { fontSize: 18, fontWeight: '800', color: INK },
  card: { backgroundColor: SOFT, borderRadius: 20, padding: 16, gap: 10 },
  title: { fontSize: 16, fontWeight: '800', color: INK },
  note: { fontSize: 12.5, lineHeight: 19, color: FAINT },
  paste: { minHeight: 220, borderRadius: 14, backgroundColor: '#fff', padding: 14, fontSize: 13.5, lineHeight: 20, color: INK },
  btn: { height: 48, paddingHorizontal: 18, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  btnText: { fontSize: 14.5, fontWeight: '800', color: INK },
  helpLink: { fontSize: 13, fontWeight: '700', color: BLUE },
  help: { backgroundColor: '#FAFAFD', borderRadius: 14, padding: 14, gap: 8, borderWidth: 1, borderColor: LINEC },
  code: { fontSize: 12, lineHeight: 18, color: SUB, fontFamily: 'monospace' },
  sumBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  sumText: { fontSize: 14, fontWeight: '800', color: INK },
  item: { borderWidth: 2, borderColor: LINEC, borderRadius: 18, padding: 14, gap: 8 },
  tag: { fontSize: 11, fontWeight: '800', paddingHorizontal: 7, paddingVertical: 2, borderRadius: 5, overflow: 'hidden' },
  game: { fontSize: 12, color: FAINT },
  err: { fontSize: 11.5, fontWeight: '800', color: '#B0124A' },
  check: { width: 26, height: 26, borderRadius: 13, borderWidth: 2, borderColor: '#D9D3EE', alignItems: 'center', justifyContent: 'center' },
  itemTitle: { fontSize: 16, fontWeight: '800', color: INK, lineHeight: 23 },
  sumBox: { backgroundColor: '#F4F7FF', borderRadius: 12, padding: 10, gap: 3 },
  sumLine: { fontSize: 13, color: INK },
  pick: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  more: { alignSelf: 'flex-start', paddingVertical: 6 },
  moreText: { fontSize: 13, fontWeight: '800', color: BLUE },
  bodyPrev: { fontSize: 13, lineHeight: 20, color: SUB },
});
