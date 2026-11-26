import { Redirect } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator } from 'react-native';
import { ErrorState } from '../components/ErrorState';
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
      <ScreenContainer scroll={false} centered>
        <ActivityIndicator color={colors.primary} />
      </ScreenContainer>
    );
  }

  if (error) {
    return (
      <ScreenContainer centered>
        <ErrorState message={error} onRetry={retryOnboardingCheck} />
      </ScreenContainer>
    );
  }

  if (!onboardingComplete) return <Redirect href="/onboarding" />;
  if (status === 'tamu') return <Redirect href="/login" />;
  if (status === 'perlu_consent') return <Redirect href="/consent" />;
  return <Redirect href="/home" />;
}
