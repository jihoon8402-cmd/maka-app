import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { RootStackParamList } from '../navigation/types';
import MangaCard from './MangaCard';

type Nav = StackNavigationProp<RootStackParamList>;

function AdCard() {
  return (
    <View style={styles.adCard}>
      <View style={styles.adBadge}>
        <Text style={styles.adBadgeText}>AD</Text>
      </View>
      <Text style={styles.adEmoji}>📢</Text>
      <Text style={styles.adTitle}>광고 준비 중</Text>
      <Text style={styles.adDesc}>이 자리에 광고가 들어올 예정이에요</Text>
    </View>
  );
}

export default function CardGrid() {
  const navigation = useNavigation<Nav>();

  return (
    <View style={styles.grid}>

      {/* Row 1: 4컷만화(flex:3) + 게임팁(flex:2) */}
      <View style={[styles.row, { height: 185 }]}>
        <TouchableOpacity style={{ flex: 3 }} activeOpacity={0.85} onPress={() => navigation.navigate('MangaList')}>
          <MangaCard num={1} title="4컷 만화"  emoji="📖" bgColor="#ff2d55" sfxText="번쩍!" />
        </TouchableOpacity>
        <TouchableOpacity style={{ flex: 2 }} activeOpacity={0.85} onPress={() => navigation.navigate('GameTips')}>
          <MangaCard num={2} title="게임 팁"   emoji="🎮" bgColor="#00c853" sfxText="꿀팁!" />
        </TouchableOpacity>
      </View>

      {/* Row 2: 고민털어놓기 전체 */}
      <View style={[styles.row, { height: 155 }]}>
        <TouchableOpacity style={{ flex: 1 }} activeOpacity={0.85} onPress={() => navigation.navigate('Worry')}>
          <MangaCard num={3} title="고민 털어놓기" emoji="💬" bgColor="#0091ea" sfxText="익명!" />
        </TouchableOpacity>
      </View>

      {/* Row 3: 트렌드패션 + 핫플/여행 */}
      <View style={[styles.row, { height: 180 }]}>
        <TouchableOpacity style={{ flex: 5 }} activeOpacity={0.85} onPress={() => navigation.navigate('Fashion')}>
          <MangaCard num={4} title="오늘 뭐 입었어?" emoji="👗" bgColor="#aa00ff" sfxText="핫해!" />
        </TouchableOpacity>
        <TouchableOpacity style={{ flex: 5 }} activeOpacity={0.85} onPress={() => navigation.navigate('Hotplace')}>
          <MangaCard num={5} title="핫플 & 여행" emoji="🗺️" bgColor="#ff6d00" sfxText="고고!" />
        </TouchableOpacity>
      </View>

      {/* 광고 슬롯 */}
      <AdCard />

      {/* Row 4: 로블록스 친구구하기 + 오늘의 TMI */}
      <View style={[styles.row, { height: 170 }]}>
        <TouchableOpacity style={{ flex: 6 }} activeOpacity={0.85} onPress={() => navigation.navigate('Roblox')}>
          <MangaCard num={6} title="로블록스 친구" emoji="🎯" bgColor="#e53935" />
        </TouchableOpacity>
        <TouchableOpacity style={{ flex: 4 }} activeOpacity={0.85} onPress={() => navigation.navigate('TMI')}>
          <MangaCard num={7} title="오늘의 TMI"    emoji="🤫" bgColor="#6a1b9a" />
        </TouchableOpacity>
      </View>

      {/* Row 5: 맛집/먹거리 + 용돈꿀팁 */}
      <View style={[styles.row, { height: 170 }]}>
        <TouchableOpacity style={{ flex: 5 }} activeOpacity={0.85} onPress={() => navigation.navigate('Food')}>
          <MangaCard num={8} title="맛집 & 먹거리" emoji="🍔" bgColor="#ff6f00" />
        </TouchableOpacity>
        <TouchableOpacity style={{ flex: 5 }} activeOpacity={0.85} onPress={() => navigation.navigate('MoneyTip')}>
          <MangaCard num={9} title="용돈 꿀팁"      emoji="💰" bgColor="#2e7d32" />
        </TouchableOpacity>
      </View>

      {/* Row 6: 마인크래프트 전체 */}
      <View style={[styles.row, { height: 150 }]}>
        <TouchableOpacity style={{ flex: 1 }} activeOpacity={0.85} onPress={() => navigation.navigate('Minecraft')}>
          <MangaCard num={10} title="마인크래프트" emoji="⛏️" bgColor="#00897b" />
        </TouchableOpacity>
      </View>

    </View>
  );
}

const styles = StyleSheet.create({
  grid: {
    gap: 18,
  },
  row: {
    flexDirection: 'row',
    gap: 5,
  },
  adCard: {
    height: 80,
    borderRadius: 9,
    borderWidth: 2.5,
    borderColor: '#000',
    borderStyle: 'dashed',
    backgroundColor: 'rgba(255,255,255,0.7)',
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: 16,
  },
  adBadge: {
    backgroundColor: '#bdbdbd',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  adBadgeText: {
    fontSize: 10,
    fontWeight: '900',
    color: '#fff',
  },
  adEmoji: {
    fontSize: 24,
  },
  adTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#555',
  },
  adDesc: {
    fontSize: 10,
    color: '#999',
    position: 'absolute',
    bottom: 8,
    right: 12,
  },
});
