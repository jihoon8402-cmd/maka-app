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
import HomeScreen from '../screens/HomeScreen';
import ProfileScreen from '../screens/ProfileScreen';
import MangaListScreen from '../screens/MangaListScreen';
import MangaViewerScreen from '../screens/MangaViewerScreen';
import GameTipsScreen from '../screens/GameTipsScreen';
import GameTipDetailScreen from '../screens/GameTipDetailScreen';
import GameTipWriteScreen from '../screens/GameTipWriteScreen';
import FashionScreen from '../screens/FashionScreen';
import FashionDetailScreen from '../screens/FashionDetailScreen';
import FashionUploadScreen from '../screens/FashionUploadScreen';
import WorryScreen from '../screens/WorryScreen';
import WorryDetailScreen from '../screens/WorryDetailScreen';
import WorryWriteScreen from '../screens/WorryWriteScreen';
import {
  ComicScreen, GameTipScreen,
  HotplaceScreen, RobloxScreen,
  TMIScreen, FoodScreen, MoneyTipScreen, MinecraftScreen,
  FriendsScreen,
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
      <Main.Screen name="Home"      component={HomeScreen} />
      <Main.Screen name="Profile"   component={ProfileScreen} />
      <Main.Screen name="Comic"     component={ComicScreen} />
      <Main.Screen name="MangaList"   component={MangaListScreen} />
      <Main.Screen name="MangaViewer" component={MangaViewerScreen} />
      <Main.Screen name="GameTip"   component={GameTipScreen} />
      <Main.Screen name="Worry"       component={WorryScreen} />
      <Main.Screen name="WorryDetail" component={WorryDetailScreen} />
      <Main.Screen name="WorryWrite"  component={WorryWriteScreen} />
      <Main.Screen name="Fashion"       component={FashionScreen} />
      <Main.Screen name="FashionDetail" component={FashionDetailScreen} />
      <Main.Screen name="FashionUpload" component={FashionUploadScreen} />
      <Main.Screen name="Hotplace"  component={HotplaceScreen} />
      <Main.Screen name="Roblox"    component={RobloxScreen} />
      <Main.Screen name="TMI"       component={TMIScreen} />
      <Main.Screen name="Food"      component={FoodScreen} />
      <Main.Screen name="MoneyTip"  component={MoneyTipScreen} />
      <Main.Screen name="Minecraft" component={MinecraftScreen} />
      <Main.Screen name="Friends"      component={FriendsScreen} />
      <Main.Screen name="GameTips"     component={GameTipsScreen} />
      <Main.Screen name="GameTipDetail" component={GameTipDetailScreen} />
      <Main.Screen name="GameTipWrite" component={GameTipWriteScreen} />
    </Main.Navigator>
  );
}

export default function AppNavigator() {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // 저장된 세션 확인
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setLoading(false);
    });

    // 로그인/로그아웃 이벤트 실시간 감지
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      setLoading(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  // 세션 확인 중 스플래시 화면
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
    flex: 1,
    backgroundColor: '#e0fdf4',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  title: {
    fontSize: 52,
    fontWeight: '900',
    color: '#000',
    letterSpacing: 6,
  },
  sub: {
    fontSize: 16,
    fontWeight: '600',
    color: '#555',
    letterSpacing: 4,
  },
});
