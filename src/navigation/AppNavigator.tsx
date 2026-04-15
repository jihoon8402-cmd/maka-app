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

// Main 화면
import HomeScreen          from '../screens/HomeScreen';
import ProfileScreen       from '../screens/ProfileScreen';
import MangaListScreen     from '../screens/MangaListScreen';
import MangaViewerScreen   from '../screens/MangaViewerScreen';
import GameTipsScreen      from '../screens/GameTipsScreen';
import GameTipDetailScreen from '../screens/GameTipDetailScreen';
import GameTipWriteScreen  from '../screens/GameTipWriteScreen';
import FashionScreen       from '../screens/FashionScreen';
import FashionDetailScreen from '../screens/FashionDetailScreen';
import FashionUploadScreen from '../screens/FashionUploadScreen';
import WorryScreen         from '../screens/WorryScreen';
import WorryDetailScreen   from '../screens/WorryDetailScreen';
import WorryWriteScreen    from '../screens/WorryWriteScreen';
import HotplaceScreen      from '../screens/HotplaceScreen';
import HotplaceDetailScreen from '../screens/HotplaceDetailScreen';

// 신규 기능 화면
import GameFriendsScreen      from '../screens/GameFriendsScreen';
import GameFriendDetailScreen from '../screens/GameFriendDetailScreen';
import GameFriendWriteScreen  from '../screens/GameFriendWriteScreen';
import TMIScreen              from '../screens/TMIScreen';
import BookReviewScreen       from '../screens/BookReviewScreen';
import BookReviewDetailScreen from '../screens/BookReviewDetailScreen';
import BookReviewWriteScreen  from '../screens/BookReviewWriteScreen';
import TipsScreen             from '../screens/TipsScreen';
import TipDetailScreen        from '../screens/TipDetailScreen';
import TipWriteScreen         from '../screens/TipWriteScreen';
import YoutubeScreen          from '../screens/YoutubeScreen';
import YoutubeWriteScreen     from '../screens/YoutubeWriteScreen';

// 플레이스홀더
import {
  ComicScreen, GameTipScreen,
  FoodScreen, MoneyTipScreen, MinecraftScreen, FriendsScreen,
} from '../screens/PlaceholderScreens';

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
      {/* 기본 */}
      <Main.Screen name="Home"    component={HomeScreen} />
      <Main.Screen name="Profile" component={ProfileScreen} />
      <Main.Screen name="Comic"   component={ComicScreen} />

      {/* 4컷 만화 */}
      <Main.Screen name="MangaList"   component={MangaListScreen} />
      <Main.Screen name="MangaViewer" component={MangaViewerScreen} />

      {/* 게임 팁 */}
      <Main.Screen name="GameTip"       component={GameTipScreen} />
      <Main.Screen name="GameTips"      component={GameTipsScreen} />
      <Main.Screen name="GameTipDetail" component={GameTipDetailScreen} />
      <Main.Screen name="GameTipWrite"  component={GameTipWriteScreen} />

      {/* 고민 털어놓기 */}
      <Main.Screen name="Worry"       component={WorryScreen} />
      <Main.Screen name="WorryDetail" component={WorryDetailScreen} />
      <Main.Screen name="WorryWrite"  component={WorryWriteScreen} />

      {/* 패션 */}
      <Main.Screen name="Fashion"       component={FashionScreen} />
      <Main.Screen name="FashionDetail" component={FashionDetailScreen} />
      <Main.Screen name="FashionUpload" component={FashionUploadScreen} />

      {/* 게임 친구 구하기 */}
      <Main.Screen name="Roblox"           component={GameFriendsScreen} />
      <Main.Screen name="GameFriendDetail" component={GameFriendDetailScreen} />
      <Main.Screen name="GameFriendWrite"  component={GameFriendWriteScreen} />

      {/* 핫플 & 여행 */}
      <Main.Screen name="Hotplace"       component={HotplaceScreen} />
      <Main.Screen name="HotplaceDetail" component={HotplaceDetailScreen} />

      {/* 오늘의 TMI */}
      <Main.Screen name="TMI" component={TMIScreen} />

      {/* 독후감 & 책 */}
      <Main.Screen name="BookReview"       component={BookReviewScreen} />
      <Main.Screen name="BookReviewDetail" component={BookReviewDetailScreen} />
      <Main.Screen name="BookReviewWrite"  component={BookReviewWriteScreen} />

      {/* 흔한 꿀팁 */}
      <Main.Screen name="HoneyTip"  component={TipsScreen} />
      <Main.Screen name="TipDetail" component={TipDetailScreen} />
      <Main.Screen name="TipWrite"  component={TipWriteScreen} />

      {/* 유튜브 추천 */}
      <Main.Screen name="YoutubePick"  component={YoutubeScreen} />
      <Main.Screen name="YoutubeWrite" component={YoutubeWriteScreen} />

      {/* 플레이스홀더 (미구현) */}
      <Main.Screen name="Food"      component={FoodScreen} />
      <Main.Screen name="MoneyTip"  component={MoneyTipScreen} />
      <Main.Screen name="Minecraft" component={MinecraftScreen} />
      <Main.Screen name="Friends"   component={FriendsScreen} />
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
    flex: 1, backgroundColor: '#e0fdf4',
    alignItems: 'center', justifyContent: 'center', gap: 4,
  },
  title: { fontSize: 52, fontWeight: '900', color: '#000', letterSpacing: 6 },
  sub:   { fontSize: 16, fontWeight: '600', color: '#555', letterSpacing: 4 },
});
