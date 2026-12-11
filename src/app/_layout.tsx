import { Stack } from 'expo-router';
import { useFonts } from 'expo-font';
import {
  PlusJakartaSans_400Regular,
  PlusJakartaSans_400Regular_Italic,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
  PlusJakartaSans_700Bold_Italic,
} from '@expo-google-fonts/plus-jakarta-sans';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { useEffect } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { AuthProvider, useAuth } from '../auth/AuthProvider';
import { AppText } from '../components/AppText';
import { Button } from '../components/Button';
import { colors } from '../theme/colors';
import { spacing } from '../theme/spacing';

export default function RootLayout() {
  const [loaded] = useFonts({
    PlusJakartaSans_400Regular,
    PlusJakartaSans_400Regular_Italic,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
    PlusJakartaSans_700Bold_Italic,
  });

  useEffect(() => {
    void SystemUI.setBackgroundColorAsync(colors.screenBackgroundEnd);
  }, []);

  return (
    <AuthProvider>
      <StatusBar style="dark" />
      <RootNavigator fontsLoaded={loaded} />
    </AuthProvider>
  );
}

function RootNavigator({ fontsLoaded }: { fontsLoaded: boolean }) {
  const { status, loadError, refresh } = useAuth();

  if (!fontsLoaded || (status === 'memuat' && loadError)) {
    return (
      <View
        style={{
          alignItems: 'center',
          backgroundColor: colors.screenBackground,
          backgroundImage: colors.screenGradient,
          flex: 1,
          justifyContent: 'center',
          padding: spacing.xl,
        }}
      >
        <ActivityIndicator color={colors.primary} />
        {loadError ? (
          <>
            <AppText
              style={{
                color: colors.danger,
                marginTop: spacing.md,
                textAlign: 'center',
              }}
            >
              {loadError}
            </AppText>
            <Button
              title="Coba lagi"
              variant="text"
              onPress={() => refresh().catch(() => undefined)}
            />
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
