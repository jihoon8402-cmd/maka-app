import React, { useState } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, Platform, Modal,
} from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path, Circle } from 'react-native-svg';

import { TabParamList, MainStackParamList } from './types';
import { MK, FONT } from '../theme/arcade';

import HomeScreen from '../screens/HomeScreen';
import PopularScreen from '../screens/PopularScreen';
import ProfileScreen from '../screens/ProfileScreen';

type Nav = StackNavigationProp<MainStackParamList>;
const Tab = createBottomTabNavigator<TabParamList>();

// 글쓰기 선택지
const WRITE_OPTIONS: { label: string; desc: string; color: string; screen: keyof MainStackParamList }[] = [
  { label: '자유 이야기', desc: '고민 · TMI 아무거나 (익명 가능)', color: MK.sky, screen: 'WorryWrite' },
  { label: '독후감',     desc: '읽은 책 이야기',                 color: MK.mint, screen: 'BookReviewWrite' },
];

// 빈 화면 (WriteTab용 — 실제로 보이지 않음)
function EmptyScreen() { return <View style={{ flex: 1 }} />; }

export default function TabNavigator() {
  const [writeModal, setWriteModal] = useState(false);

  return (
    <>
      <Tab.Navigator
        screenOptions={{ headerShown: false }}
        tabBar={props => (
          <CustomTabBar {...props} onWritePress={() => setWriteModal(true)} />
        )}
      >
        <Tab.Screen name="HomeTab" component={HomeScreen} />
        <Tab.Screen name="PopularTab" component={PopularScreen} />
        <Tab.Screen name="WriteTab" component={EmptyScreen}
          listeners={{ tabPress: e => { e.preventDefault(); setWriteModal(true); } }} />
        <Tab.Screen name="MyTab" component={ProfileScreen} />
      </Tab.Navigator>

      <WriteModal visible={writeModal} onClose={() => setWriteModal(false)} />
    </>
  );
}

/* ── 글쓰기 선택 모달 ── */
function WriteModal({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const navigation = useNavigation<Nav>();

  function handleSelect(screen: keyof MainStackParamList) {
    onClose();
    setTimeout(() => navigation.navigate(screen as any), 100);
  }

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <TouchableOpacity style={modal.overlay} activeOpacity={1} onPress={onClose}>
        <View style={modal.sheet}>
          <View style={modal.handle} />
          <Text style={modal.title}>어디에 쓸까요?</Text>
          <View style={modal.divider} />
          {WRITE_OPTIONS.map(opt => (
            <TouchableOpacity key={opt.screen} style={modal.option}
              activeOpacity={0.7} onPress={() => handleSelect(opt.screen)}>
              <View style={[modal.optionDot, { backgroundColor: opt.color }]} />
              <View style={{ flex: 1 }}>
                <Text style={modal.optionLabel}>{opt.label}</Text>
                <Text style={modal.optionDesc}>{opt.desc}</Text>
              </View>
              <Text style={modal.optionArrow}>›</Text>
            </TouchableOpacity>
          ))}
          <TouchableOpacity style={modal.cancelBtn} onPress={onClose}>
            <Text style={modal.cancelText}>취소</Text>
          </TouchableOpacity>
        </View>
      </TouchableOpacity>
    </Modal>
  );
}

/* ── SVG 라인 아이콘 (HTML 디자인 기반) ── */
function LineIcon({ kind, color, size = 23 }: { kind: string; color: string; size?: number }) {
  const p = { fill: 'none', stroke: color, strokeWidth: 2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  if (kind === 'home') return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path {...p} d="M3 11l9-7 9 7" />
      <Path {...p} d="M5 10v9a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-9" />
      <Path {...p} d="M9.5 20v-5h5v5" />
    </Svg>
  );
  if (kind === 'flame') return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path {...p} d="M12 3c1 3-2 4-2 7a2 2 0 0 0 4 0c0-1 0-1 0-1 2 2 3 4 3 6a5 5 0 0 1-10 0c0-4 4-5 5-12z" />
    </Svg>
  );
  if (kind === 'user') return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Circle {...p} cx={12} cy={8} r={4} />
      <Path {...p} d="M4 21v-1a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v1" />
    </Svg>
  );
  return null;
}

/* ── 커스텀 탭 바 — 흰 배경 + 라인 아이콘 + 고딕 라벨 + 중앙 코인 글쓰기 ── */
interface TabBarProps {
  state: any;
  navigation: any;
  onWritePress: () => void;
}

const TAB_META: { key: string; icon: string; label: string }[] = [
  { key: 'HomeTab',    icon: 'home',  label: '홈' },
  { key: 'PopularTab', icon: 'flame', label: '인기' },
  { key: 'WriteTab',   icon: 'pen',   label: '글쓰기' },
  { key: 'MyTab',      icon: 'user',  label: '마이' },
];

const ACTIVE_COLOR = MK.primary;
const INACTIVE_COLOR = '#6E6890';

function CustomTabBar({ state, navigation, onWritePress }: TabBarProps) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[tab.wrap, { paddingBottom: Math.max(insets.bottom, 8) }]}>
      <View style={tab.bar}>
        {state.routes.map((route: any, index: number) => {
          const meta = TAB_META[index];
          const focused = state.index === index;
          const isWrite = meta.key === 'WriteTab';

          function onPress() {
            if (isWrite) { onWritePress(); return; }
            if (!focused) {
              navigation.navigate(route.name);
            }
          }

          if (isWrite) {
            return (
              <TouchableOpacity key={meta.key} style={tab.writeOuter}
                activeOpacity={0.8} onPress={onPress}>
                <View style={tab.writeBtn}>
                  <Svg width={24} height={24} viewBox="0 0 24 24">
                    <Path d="M4 20l4-1L19 8l-3-3L5 16z" fill="none" stroke="#fff" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" />
                  </Svg>
                </View>
                <Text style={tab.writeLabel}>{meta.label}</Text>
              </TouchableOpacity>
            );
          }

          const c = focused ? ACTIVE_COLOR : INACTIVE_COLOR;
          return (
            <TouchableOpacity key={meta.key} style={tab.item}
              activeOpacity={0.7} onPress={onPress}>
              <LineIcon kind={meta.icon} color={c} size={23} />
              <Text style={[tab.label, focused && tab.labelActive]}>{meta.label}</Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

/* ── 스타일 ── */
const SYSTEM_FONT = Platform.OS === 'ios' ? '-apple-system' : 'sans-serif';

const tab = StyleSheet.create({
  wrap: {
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: MK.line,
  },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingTop: 6,
  },
  item: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
    paddingVertical: 4,
  },
  label: {
    fontFamily: SYSTEM_FONT,
    fontSize: 10.5,
    fontWeight: '500',
    color: INACTIVE_COLOR,
  },
  labelActive: {
    fontWeight: '700',
    color: ACTIVE_COLOR,
  },

  // 글쓰기 중앙 버튼 — 탭바 안에 안정적으로 (튀어나오지 않음)
  writeOuter: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
    paddingVertical: 2,
  },
  writeBtn: {
    width: 54,
    height: 54,
    marginTop: -14,
    borderRadius: 27,
    backgroundColor: MK.pink,
    borderWidth: 3,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#FF6B8A',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 10,
    elevation: 8,
  },
  writeLabel: {
    fontFamily: SYSTEM_FONT,
    fontSize: 10.5,
    fontWeight: '700',
    color: MK.pinkInk,
  },
});

const modal = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: Platform.OS === 'ios' ? 36 : 20,
    gap: 4,
  },
  handle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#D4D4D4',
    alignSelf: 'center',
    marginBottom: 12,
  },
  title: {
    fontFamily: FONT.kr,
    fontSize: 19,
    color: MK.ink,
  },
  divider: {
    height: 1,
    backgroundColor: '#ECECEC',
    marginVertical: 8,
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 4,
    borderBottomWidth: 1,
    borderBottomColor: '#F5F5F4',
    gap: 12,
  },
  optionDot: { width: 40, height: 40, borderRadius: 14 },
  optionDesc: { fontSize: 12, color: MK.sub, marginTop: 2 },
  optionLabel: {
    fontFamily: FONT.kr,
    fontSize: 16,
    color: MK.ink,
  },
  optionArrow: {
    fontSize: 24,
    color: MK.faint,
  },
  cancelBtn: {
    marginTop: 8,
    alignItems: 'center',
    paddingVertical: 12,
    backgroundColor: '#F1EEFF',
    borderRadius: 14,
  },
  cancelText: {
    fontSize: 14,
    fontWeight: '700',
    color: MK.primary,
  },
});
