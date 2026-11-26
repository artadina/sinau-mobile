import { Stack } from 'expo-router';
import { useFonts } from 'expo-font';
import {
  PlusJakartaSans_400Regular,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
} from '@expo-google-fonts/plus-jakarta-sans';
import { ActivityIndicator, View } from 'react-native';
import { AuthProvider, useAuth } from '../auth/AuthProvider';
import { AppText } from '../components/AppText';
import { Button } from '../components/Button';
import { colors } from '../theme/colors';
import { spacing } from '../theme/spacing';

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
      <View
        style={{
          alignItems: 'center',
          backgroundColor: colors.background,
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
