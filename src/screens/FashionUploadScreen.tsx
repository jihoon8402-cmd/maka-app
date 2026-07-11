import React, { useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  TextInput, KeyboardAvoidingView, Platform,
  ScrollView, ActivityIndicator, Image, Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import * as ImagePicker from 'expo-image-picker';
import { readAsStringAsync, EncodingType } from 'expo-file-system/legacy';
import { decode } from 'base64-arraybuffer';
import { supabase } from '../services/supabase';
import AnimatedBackground from '../components/AnimatedBackground';
import { checkContent } from '../utils/contentFilter';

export default function FashionUploadScreen() {
  const navigation = useNavigation();

  const [imageUri, setImageUri]   = useState<string | null>(null);
  const [caption, setCaption]     = useState('');
  const [loading, setLoading]     = useState(false);
  const [error, setError]         = useState('');

  async function pickImage() {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('권한 필요', '사진 라이브러리 접근 권한이 필요해요.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });

    if (!result.canceled) {
      setImageUri(result.assets[0].uri);
      setError('');
    }
  }

  async function handleSubmit() {
    if (!imageUri) { setError('사진을 선택해주세요.'); return; }
    if (caption.trim()) { const captionCheck = checkContent(caption); if (!captionCheck.ok) { setError(captionCheck.reason!); return; } }

    setError('');
    setLoading(true);

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { setError('로그인이 필요합니다.'); setLoading(false); return; }

      // 이미지 → base64 → ArrayBuffer 변환 후 Supabase Storage 업로드
      const base64 = await readAsStringAsync(imageUri, { encoding: EncodingType.Base64 });
      const filename = `${user.id}/${Date.now()}.jpg`;

      const { data: uploadData, error: uploadErr } = await supabase.storage
        .from('fashion-posts')
        .upload(filename, decode(base64), { contentType: 'image/jpeg', upsert: false });

      if (uploadErr) throw uploadErr;

      const { data: { publicUrl } } = supabase.storage
        .from('fashion-posts')
        .getPublicUrl(uploadData.path);

      // DB insert
      const { error: dbErr } = await supabase.from('fashion_posts').insert({
        image_url: publicUrl,
        caption:   caption.trim(),
        author_id: user.id,
      });

      if (dbErr) throw dbErr;

      navigation.goBack();
    } catch (e: any) {
      setError(e.message ?? '업로드 중 오류가 발생했어요.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <View style={styles.root}>
      <AnimatedBackground bgColor="#fff0f5" textColor="#ffb3c6" />

      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>

        {/* 헤더 */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.cancelBtn}>
            <Text style={styles.cancelText}>취소</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>스타일 올리기</Text>
          <TouchableOpacity
            style={[styles.submitBtn, loading && styles.submitBtnDisabled]}
            onPress={handleSubmit}
            disabled={loading}
          >
            {loading
              ? <ActivityIndicator size="small" color="#fff" />
              : <Text style={styles.submitText}>등록</Text>
            }
          </TouchableOpacity>
        </View>

        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.kav}
        >
          <ScrollView
            contentContainerStyle={styles.scroll}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >

            {!!error && (
              <View style={styles.errorBox}>
                <Text style={styles.errorText}>{error}</Text>
              </View>
            )}

            {/* 사진 선택 영역 */}
            <TouchableOpacity style={styles.imagePicker} activeOpacity={0.85} onPress={pickImage}>
              {imageUri ? (
                <Image source={{ uri: imageUri }} style={styles.preview} resizeMode="cover" />
              ) : (
                <View style={styles.imagePlaceholder}>
                  <Text style={styles.imagePlaceholderEmoji}>📷</Text>
                  <Text style={styles.imagePlaceholderText}>사진 선택하기</Text>
                  <Text style={styles.imagePlaceholderSub}>탭해서 갤러리에서 골라요</Text>
                </View>
              )}
            </TouchableOpacity>

            {imageUri && (
              <TouchableOpacity onPress={pickImage} style={styles.rePickBtn}>
                <Text style={styles.rePickText}>📷 다른 사진 고르기</Text>
              </TouchableOpacity>
            )}

            {/* 캡션 */}
            <View style={styles.field}>
              <Text style={styles.label}>캡션 <Text style={styles.optional}>(선택)</Text></Text>
              <TextInput
                style={styles.input}
                placeholder='예: "오늘 학교 가는 날 💙"'
                placeholderTextColor="#f4a4bb"
                value={caption}
                onChangeText={t => { setCaption(t); setError(''); }}
                returnKeyType="done"
                maxLength={60}
              />
              <Text style={styles.counter}>{caption.length}/60</Text>
            </View>

          </ScrollView>
        </KeyboardAvoidingView>

      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#fff0f5' },
  safe: { flex: 1, backgroundColor: 'transparent' },
  kav: { flex: 1 },

  /* 헤더 */
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(255,255,255,0.78)',
    borderBottomWidth: 1.5,
    borderBottomColor: 'rgba(255,133,161,0.25)',
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  cancelBtn: { width: 52 },
  cancelText: { fontSize: 14, fontWeight: '700', color: '#aaa' },
  headerTitle: { fontSize: 17, fontWeight: '900', color: '#1a0010' },
  submitBtn: {
    backgroundColor: '#ff85a1',
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: '#fff',
    minWidth: 52,
    alignItems: 'center',
    shadowColor: '#ff2d55',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 3,
  },
  submitBtnDisabled: { opacity: 0.6 },
  submitText: { fontSize: 14, fontWeight: '900', color: '#fff' },

  /* 폼 */
  scroll: { padding: 20, gap: 20 },

  errorBox: {
    backgroundColor: 'rgba(255,45,85,0.08)',
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: '#ff2d55',
    padding: 12,
  },
  errorText: { fontSize: 13, fontWeight: '700', color: '#ff2d55' },

  /* 이미지 피커 */
  imagePicker: {
    width: '100%',
    aspectRatio: 1,
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: 'rgba(255,133,161,0.5)',
    borderStyle: 'dashed',
  },
  preview: { width: '100%', height: '100%' },
  imagePlaceholder: {
    flex: 1,
    backgroundColor: 'rgba(255,240,245,0.9)',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  imagePlaceholderEmoji: { fontSize: 52 },
  imagePlaceholderText: { fontSize: 16, fontWeight: '900', color: '#ff85a1' },
  imagePlaceholderSub: { fontSize: 12, fontWeight: '600', color: '#f4a4bb' },

  rePickBtn: {
    alignSelf: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: 'rgba(255,133,161,0.15)',
    borderWidth: 1.5,
    borderColor: 'rgba(255,133,161,0.4)',
  },
  rePickText: { fontSize: 13, fontWeight: '700', color: '#c2185b' },

  /* 캡션 필드 */
  field: { gap: 6 },
  label: { fontSize: 13, fontWeight: '800', color: '#5a0020' },
  optional: { fontSize: 12, fontWeight: '600', color: '#f4a4bb' },
  input: {
    height: 48,
    backgroundColor: 'rgba(255,255,255,0.9)',
    borderRadius: 10,
    borderWidth: 2,
    borderColor: 'rgba(255,133,161,0.4)',
    paddingHorizontal: 14,
    fontSize: 14,
    fontWeight: '600',
    color: '#1a0010',
  },
  counter: { fontSize: 11, fontWeight: '600', color: '#f4a4bb', textAlign: 'right' },
});
