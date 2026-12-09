import React, { useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  TextInput, Platform,
  ScrollView, ActivityIndicator, Modal, FlatList,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { MainStackParamList } from '../navigation/types';
import { supabase } from '../services/supabase';
import { checkContent } from '../utils/contentFilter';
import { PIX, FONT } from '../theme/arcade';
import { writeStyles } from '../styles/writeScreen';
import { KeyboardView } from '../components/KeyboardView';
import { NEWS_CATS, NewsCat } from '../services/gameNews';

type Nav = StackNavigationProp<MainStackParamList>;

const MIN_INK = '#2D2550';
const MIN_LINE = '#ECE8F7';
const MIN_SUB = '#8A84A8';
const MIN_BG = '#F4F1FF';

const GAME_OPTIONS = [
  '마인크래프트', '브롤스타즈', '로블록스', '포트나이트',
  '발로란트', '롤', '배틀그라운드', '기타',
] as const;

export default function GameTipWriteScreen() {
  const navigation = useNavigation<Nav>();

  const [gameName, setGameName]   = useState('');
  const [title, setTitle]         = useState('');
  const [content, setContent]     = useState('');
  const [category, setCategory]   = useState<NewsCat>('tip');
  const [summary, setSummary]     = useState<string[]>(['', '', '']);
  const [loading, setLoading]     = useState(false);
  const [error, setError]         = useState('');
  const [showPicker, setShowPicker] = useState(false);

  async function handleSubmit() {
    if (!gameName.trim()) { setError('게임을 선택해주세요.'); return; }
    if (!title.trim())    { setError('제목을 입력해주세요.'); return; }
    if (!content.trim())  { setError('본문을 입력해주세요.'); return; }
    const titleCheck = checkContent(title);
    if (!titleCheck.ok) { setError(titleCheck.reason!); return; }
    const contentCheck = checkContent(content);
    if (!contentCheck.ok) { setError(contentCheck.reason!); return; }

    setError('');
    setLoading(true);

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      setError('로그인이 필요합니다.');
      setLoading(false);
      return;
    }

    // 관리자 여부 확인 → 공식 글 마킹
    const { data: profile } = await supabase
      .from('profiles').select('is_admin').eq('id', user.id).maybeSingle();
    const official = profile?.is_admin === true;

    const { error: dbErr } = await supabase.from('game_tips').insert({
      game_name: gameName.trim(),
      title: title.trim(),
      content: content.trim(),
      category,
      summary: summary.map(x => x.trim()).filter(Boolean),
      author_id: user.id,
      is_official: official,
    });

    if (dbErr) {
      setError(dbErr.message);
      setLoading(false);
    } else {
      navigation.goBack();
    }
  }

  return (
    <View style={styles.root}>
      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>

        {/* 헤더 */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBox}>
            <Text style={styles.backIcon}>‹</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>게임 소식 쓰기</Text>
          <TouchableOpacity
            style={[styles.submitBtn, loading && styles.submitBtnDisabled]}
            onPress={handleSubmit}
            disabled={loading}>
            {loading
              ? <ActivityIndicator size="small" color="#fff" />
              : <Text style={styles.submitText}>등록</Text>}
          </TouchableOpacity>
        </View>

        <KeyboardView
          style={styles.kav}>
          <ScrollView
            contentContainerStyle={styles.scroll}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}>

            {!!error && (
              <View style={styles.errorBox}>
                <Text style={styles.errorText}>{error}</Text>
              </View>
            )}

            {/* 게임명 — 선택 옵션 */}
            <View style={styles.field}>
              <Text style={styles.label}>게임 선택 <Text style={styles.required}>*</Text></Text>
              <TouchableOpacity style={styles.picker} onPress={() => setShowPicker(true)} activeOpacity={0.7}>
                <Text style={[styles.pickerText, !gameName && styles.pickerPlaceholder]}>
                  {gameName || '게임을 선택하세요'}
                </Text>
                <Text style={styles.pickerArrow}>▼</Text>
              </TouchableOpacity>
            </View>

            {/* 종류 */}
            <View style={styles.field}>
              <Text style={styles.label}>종류 <Text style={styles.required}>*</Text></Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                {NEWS_CATS.map(c => (
                  <TouchableOpacity key={c.key} onPress={() => setCategory(c.key)}
                    style={{ paddingHorizontal: 12, paddingVertical: 8, borderRadius: 14, backgroundColor: c.bg, borderWidth: 2, borderColor: category === c.key ? c.ink : 'transparent' }}>
                    <Text style={{ fontSize: 13, fontWeight: '800', color: c.ink }}>{c.label}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* 제목 */}
            <View style={styles.field}>
              <Text style={styles.label}>제목 <Text style={styles.required}>*</Text></Text>
              <TextInput
                style={styles.input}
                placeholder="팁 제목을 입력하세요"
                placeholderTextColor={MIN_SUB}
                value={title}
                onChangeText={t => { setTitle(t); setError(''); }}
                returnKeyType="next"
                maxLength={60}
              />
              <Text style={styles.counter}>{title.length}/60</Text>
            </View>

            {/* 한눈에 요약 */}
            <View style={styles.field}>
              <Text style={styles.label}>한눈에 요약 <Text style={styles.optional}>(3줄, 초등학생도 이것만 읽고 알 수 있게)</Text></Text>
              {summary.map((v, i) => (
                <TextInput key={i} style={[styles.input, { marginTop: i ? 6 : 0 }]} value={v} maxLength={50}
                  onChangeText={t => setSummary(summary.map((x, j) => j === i ? t : x))}
                  placeholder={['언제까지: 12월 31일까지', '어떻게: 매일 접속해서 미션 하기', '받는 것: 한정 모자 + 배지'][i]} placeholderTextColor={MIN_SUB} />
              ))}
            </View>

            {/* 본문 */}
            <View style={styles.field}>
              <Text style={styles.label}>본문 <Text style={styles.required}>*</Text></Text>
              <TextInput
                style={styles.textarea}
                placeholder={"본문을 써 주세요.\n## 로 시작하는 줄은 소제목이 돼요 (예: ## 1. 첫째 날 할 일)\n**굵게** 쓰면 굵은 글씨"}
                placeholderTextColor={MIN_SUB}
                value={content}
                onChangeText={t => { setContent(t); setError(''); }}
                multiline
                textAlignVertical="top"
                maxLength={2000}
              />
              <Text style={styles.counter}>{content.length}/2000</Text>
            </View>

          </ScrollView>
        </KeyboardView>

      </SafeAreaView>

      {/* 게임 선택 모달 */}
      <Modal visible={showPicker} transparent animationType="fade" onRequestClose={() => setShowPicker(false)}>
        <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPress={() => setShowPicker(false)}>
          <View style={styles.modalBox}>
            <Text style={styles.modalTitle}>게임 선택</Text>
            <View style={styles.modalDivider} />
            {GAME_OPTIONS.map(game => (
              <TouchableOpacity key={game} style={[styles.modalOption, gameName === game && styles.modalOptionActive]}
                onPress={() => { setGameName(game); setShowPicker(false); setError(''); }}>
                <Text style={[styles.modalOptionText, gameName === game && styles.modalOptionTextActive]}>
                  {game}
                </Text>
                {gameName === game && <Text style={styles.modalCheck}>✓</Text>}
              </TouchableOpacity>
            ))}
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
}

const styles = writeStyles;
