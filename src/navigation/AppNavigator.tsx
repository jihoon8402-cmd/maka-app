import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { Session } from '@supabase/supabase-js';

import { supabase } from '../services/supabase';
import { AuthStackParamList, MainStackParamList } from './types';

// Auth 화면
import LoginScreen  from '../screens/auth/LoginScreen';
import SignUpScreen from '../screens/auth/SignUpScreen';

// 탭 네비게이터
import TabNavigator from './TabNavigator';

// Main 화면 (스택 — 탭 위에 push)
import MangaListScreen     from '../screens/MangaListScreen';
import MangaViewerScreen   from '../screens/MangaViewerScreen';
import GameTipsScreen      from '../screens/GameTipsScreen';
import GameTipDetailScreen from '../screens/GameTipDetailScreen';
import GameTipWriteScreen  from '../screens/GameTipWriteScreen';
import WorryScreen         from '../screens/WorryScreen';
import WorryDetailScreen   from '../screens/WorryDetailScreen';
import WorryWriteScreen    from '../screens/WorryWriteScreen';
import BookReviewScreen       from '../screens/BookReviewScreen';
import BookReviewDetailScreen from '../screens/BookReviewDetailScreen';
import BookReviewWriteScreen  from '../screens/BookReviewWriteScreen';
import TipsScreen             from '../screens/TipsScreen';
import TipDetailScreen        from '../screens/TipDetailScreen';
import TipWriteScreen         from '../screens/TipWriteScreen';
import ComingSoonScreen       from '../screens/ComingSoonScreen';
import BalanceScreen          from '../screens/BalanceScreen';
import BalanceAdminScreen     from '../screens/BalanceAdminScreen';
import DebateScreen           from '../screens/DebateScreen';
import DebateReadScreen       from '../screens/DebateReadScreen';
import DebateWriteScreen      from '../screens/DebateWriteScreen';
import DebateAdminScreen      from '../screens/DebateAdminScreen';
import LineScreen             from '../screens/LineScreen';
import QuizScreen             from '../screens/QuizScreen';
import LineAdminScreen        from '../screens/LineAdminScreen';
import MangaUploadScreen      from '../screens/MangaUploadScreen';
import GameNewsPasteScreen    from '../screens/GameNewsPasteScreen';
import BookMonthAdminScreen   from '../screens/BookMonthAdminScreen';

const Auth = createStackNavigator<AuthStackParamList>();
const Main = createStackNavigator<MainStackParamList>();

function AuthNavigator() {
  return (
    <Auth.Navigator screenOptions={{ headerShown: false }}>
      <Auth.Screen name="Login"  component={LoginScreen} />
      <Auth.Screen name="SignUp" component={SignUpScreen} />
    </Auth.Navigator>
  );
}

function MainNavigator() {
  return (
    <Main.Navigator screenOptions={{ headerShown: false }}>
      {/* 하단 탭 (홈/인기/글쓰기/마이) */}
      <Main.Screen name="MainTabs" component={TabNavigator} />

      {/* 상세 · 작성 화면 (탭 위에 push) */}
      <Main.Screen name="MangaList"   component={MangaListScreen} />
      <Main.Screen name="MangaViewer" component={MangaViewerScreen} />

      <Main.Screen name="GameTips"      component={GameTipsScreen} />
      <Main.Screen name="GameTipDetail" component={GameTipDetailScreen} />
      <Main.Screen name="GameTipWrite"  component={GameTipWriteScreen} />

      {/* 자유 이야기 (예전 고민 털어놓기 + TMI) */}
      <Main.Screen name="Worry"       component={WorryScreen} />
      <Main.Screen name="WorryDetail" component={WorryDetailScreen} />
      <Main.Screen name="WorryWrite"  component={WorryWriteScreen} />

      <Main.Screen name="BookReview"       component={BookReviewScreen} />
      <Main.Screen name="BookReviewDetail" component={BookReviewDetailScreen} />
      <Main.Screen name="BookReviewWrite"  component={BookReviewWriteScreen} />

      {/* 상식 · 꿀팁 (예전 흔한 꿀팁) */}
      <Main.Screen name="HoneyTip"  component={TipsScreen} />
      <Main.Screen name="TipDetail" component={TipDetailScreen} />
      <Main.Screen name="TipWrite"  component={TipWriteScreen} />

      {/* 아직 없는 카드 (퀴즈 · 오늘의 한 줄 · 밸런스) */}
      <Main.Screen name="ComingSoon" component={ComingSoonScreen} />

      {/* 밸런스 게임 */}
      <Main.Screen name="Balance"      component={BalanceScreen} />
      <Main.Screen name="BalanceAdmin" component={BalanceAdminScreen} />
      <Main.Screen name="Debate"       component={DebateScreen} />
      <Main.Screen name="DebateRead"   component={DebateReadScreen} />
      <Main.Screen name="DebateWrite"  component={DebateWriteScreen} />
      <Main.Screen name="DebateAdmin"  component={DebateAdminScreen} />
      <Main.Screen name="Line"         component={LineScreen} />
      <Main.Screen name="Quiz"         component={QuizScreen} />
      <Main.Screen name="LineAdmin"    component={LineAdminScreen} />
      <Main.Screen name="MangaUpload"  component={MangaUploadScreen} />
      <Main.Screen name="GameNewsPaste" component={GameNewsPasteScreen} />
      <Main.Screen name="BookMonthAdmin" component={BookMonthAdminScreen} />
    </Main.Navigator>
  );
}

export default function AppNavigator() {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setLoading(false);
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      setLoading(false);
    });
    return () => subscription.unsubscribe();
  }, []);

  if (loading) {
    return (
      <View style={splash.root}>
        <Text style={splash.title}>MAKA</Text>
        <Text style={splash.sub}>마카</Text>
      </View>
    );
  }

  return (
    <NavigationContainer>
      {session ? <MainNavigator /> : <AuthNavigator />}
    </NavigationContainer>
  );
}

const splash = StyleSheet.create({
  root: {
    flex: 1, backgroundColor: '#F4F1FF',
    alignItems: 'center', justifyContent: 'center', gap: 4,
  },
  title: { fontFamily: 'Fredoka', fontSize: 52, color: '#4B3F8C', letterSpacing: 6 },
  sub:   { fontFamily: 'Jua', fontSize: 18, color: '#5E5780', letterSpacing: 4 },
});
