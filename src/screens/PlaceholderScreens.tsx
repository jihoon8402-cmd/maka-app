import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';

function PlaceholderScreen({ title, emoji }: { title: string; emoji: string }) {
  const navigation = useNavigation();
  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <View style={styles.container}>
        <Text style={styles.emoji}>{emoji}</Text>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.desc}>준비 중입니다</Text>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <Text style={styles.backText}>← 돌아가기</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: '#e0fdf4',
  },
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  emoji: {
    fontSize: 56,
    marginBottom: 4,
  },
  title: {
    fontSize: 22,
    fontWeight: '900',
    fontStyle: 'italic',
    color: '#000',
    letterSpacing: 1,
  },
  desc: {
    fontSize: 14,
    color: '#888',
    fontWeight: '600',
  },
  backBtn: {
    marginTop: 20,
    backgroundColor: '#ff2d55',
    paddingHorizontal: 24,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: '#000',
  },
  backText: {
    fontSize: 14,
    fontWeight: '900',
    color: '#fff',
  },
});

export function ComicScreen()       { return <PlaceholderScreen title="4컷 만화"        emoji="📖" />; }
export function GameTipScreen()     { return <PlaceholderScreen title="게임 팁"         emoji="🎮" />; }
export function WorryScreen()       { return <PlaceholderScreen title="고민 털어놓기"    emoji="💬" />; }
export function FashionScreen()     { return <PlaceholderScreen title="트렌드 패션"     emoji="👗" />; }
export function RobloxScreen()      { return <PlaceholderScreen title="게임 친구 구하기" emoji="🎯" />; }
export function OldTMIScreen()      { return <PlaceholderScreen title="오늘의 TMI"      emoji="🤫" />; }
export function FoodScreen()        { return <PlaceholderScreen title="맛집 & 먹거리"   emoji="🍔" />; }
export function MoneyTipScreen()    { return <PlaceholderScreen title="용돈 꿀팁"       emoji="💰" />; }
export function MinecraftScreen()   { return <PlaceholderScreen title="마인크래프트"    emoji="⛏️" />; }
export function FriendsScreen()     { return <PlaceholderScreen title="친구"            emoji="👥" />; }
export function OldBookReviewScreen()  { return <PlaceholderScreen title="독후감 & 책"  emoji="📚" />; }
export function OldHoneyTipScreen()    { return <PlaceholderScreen title="흔한 꿀팁"    emoji="🍯" />; }
export function OldYoutubePickScreen() { return <PlaceholderScreen title="유튜브 추천"  emoji="▶️" />; }
