import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import AppNavigator from './src/navigation/AppNavigator';
import { testConnection } from './src/services/supabase';

// 앱 시작 시 Supabase 연결 테스트
testConnection();

export default function App() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <AppNavigator />
        <StatusBar style="dark" translucent />
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
