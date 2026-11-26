import { Stack } from 'expo-router';
import { useFonts } from 'expo-font';
import {
  PlusJakartaSans_400Regular,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
} from '@expo-google-fonts/plus-jakarta-sans';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { AuthProvider, useAuth } from '../auth/AuthProvider';
import { colors } from '../theme/colors';

export default function RootLayout() {
  const [loaded] = useFonts({
    PlusJakartaSans_400Regular,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
  });

  return (
    <AuthProvider>
      <RootNavigator fontsLoaded={loaded} />
    </AuthProvider>
  );
}

function RootNavigator({ fontsLoaded }: { fontsLoaded: boolean }) {
  const { status, loadError, refresh } = useAuth();

  if (!fontsLoaded || (status === 'memuat' && loadError)) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator color={colors.primary} />
        {loadError ? (
          <>
            <Text
              style={{
                color: colors.danger,
                fontFamily: 'PlusJakartaSans_400Regular',
                marginTop: 16,
                textAlign: 'center',
              }}
            >
              {loadError}
            </Text>
            <Pressable onPress={() => refresh().catch(() => undefined)}>
              <Text
                style={{
                  color: colors.primary,
                  fontFamily: 'PlusJakartaSans_600SemiBold',
                  marginTop: 12,
                }}
              >
                Coba lagi
              </Text>
            </Pressable>
          </>
        ) : null}
      </View>
    );
  }

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="onboarding" />
      <Stack.Protected guard={status === 'tamu' || status === 'perlu_consent'}>
        <Stack.Screen name="(auth)" />
      </Stack.Protected>
      <Stack.Protected guard={status === 'masuk'}>
        <Stack.Screen name="(app)" />
      </Stack.Protected>
    </Stack>
  );
}
