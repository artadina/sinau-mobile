import { Redirect } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { Button } from '../components/Button';
import { ScreenContainer } from '../components/ScreenContainer';
import { useAuth } from '../auth/AuthProvider';
import { hasCompletedOnboarding } from '../storage/onboarding';
import { colors } from '../theme/colors';

export default function EntryScreen() {
  const { status } = useAuth();
  const [onboardingComplete, setOnboardingComplete] = useState(false);
  const [checking, setChecking] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    hasCompletedOnboarding()
      .then(setOnboardingComplete)
      .catch(() => {
        setError('Pengaturan awal belum dapat dibuka. Silakan coba lagi.');
      })
      .finally(() => setChecking(false));
  }, []);

  const retryOnboardingCheck = () => {
    setChecking(true);
    setError(null);
    hasCompletedOnboarding()
      .then(setOnboardingComplete)
      .catch(() => {
        setError('Pengaturan awal belum dapat dibuka. Silakan coba lagi.');
      })
      .finally(() => setChecking(false));
  };

  if (checking || status === 'memuat') {
    return (
      <View
        style={{
          alignItems: 'center',
          backgroundColor: colors.background,
          flex: 1,
          justifyContent: 'center',
        }}
      >
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }

  if (error) {
    return (
      <ScreenContainer centered>
        <Text
          accessibilityRole="alert"
          style={{
            color: colors.text,
            fontFamily: 'PlusJakartaSans_400Regular',
            lineHeight: 24,
            marginBottom: 20,
            textAlign: 'center',
          }}
        >
          {error}
        </Text>
        <Button title="Coba lagi" onPress={retryOnboardingCheck} />
      </ScreenContainer>
    );
  }

  if (!onboardingComplete) return <Redirect href="/onboarding" />;
  if (status === 'tamu') return <Redirect href="/login" />;
  if (status === 'perlu_consent') return <Redirect href="/consent" />;
  return <Redirect href="/home" />;
}
