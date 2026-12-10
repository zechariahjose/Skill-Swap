import { Stack } from 'expo-router';
import { useFonts } from 'expo-font';
import Ionicons from '@expo/vector-icons/Ionicons';
import { ActivityIndicator, View } from 'react-native';
import { AuthProvider } from '../src/context/AuthContext';
import { ThemeProvider } from '../src/context/ThemeContext';

export default function RootLayout() {
  const [loaded] = useFonts({
    ...Ionicons.font,
    ionicons: require('../assets/fonts/Ionicons_v2.ttf'),
    DMSerifDisplay_400Regular: require('../assets/fonts/DMSerifDisplay_400Regular_v2.ttf'),
    Nunito_400Regular: require('../assets/fonts/Nunito_400Regular_v2.ttf'),
    Nunito_600SemiBold: require('../assets/fonts/Nunito_600SemiBold_v2.ttf'),
    Nunito_700Bold: require('../assets/fonts/Nunito_700Bold_v2.ttf'),
  });

  if (!loaded) {
    return (
      <View
        style={{
          flex: 1,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: '#F2F0EC',
        }}
      >
        <ActivityIndicator size="large" color="#4A4641" />
      </View>
    );
  }

  return (
    <ThemeProvider>
      <AuthProvider>
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="index" />
          <Stack.Screen name="(auth)" />
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="user-profile" />
          <Stack.Screen name="notifications" />
          <Stack.Screen name="admin" />
          <Stack.Screen name="service-area" />
        </Stack>
      </AuthProvider>
    </ThemeProvider>
  );
}
