import { router } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';
import { Button } from '../components/Button';
import { ScreenContainer } from '../components/ScreenContainer';
import { completeOnboarding } from '../storage/onboarding';
import { colors } from '../theme/colors';

const pages = [
  {
    title: 'Belajar lewat video pendek',
    description:
      'Materi disusun singkat agar lebih mudah diikuti melalui ponsel.',
  },
  {
    title: 'Coba tes dan lihat perkembanganmu',
    description:
      'Kamu dapat mencoba tes dan melihat perkembangan belajar milikmu sendiri.',
  },
];

export default function OnboardingScreen() {
  const [page, setPage] = useState(0);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const finish = async () => {
    setSaving(true);
    setError(null);
    try {
      // FR-L07, AC-44: penanda onboarding disimpan lokal, terpisah dari token.
      await completeOnboarding();
      router.replace('/');
    } catch {
      setError(
        'Pengaturan belum tersimpan. Periksa ruang penyimpanan lalu coba lagi.'
      );
    } finally {
      setSaving(false);
    }
  };

  const continueOnboarding = () => {
    if (page < pages.length - 1) {
      setPage((currentPage) => currentPage + 1);
      return;
    }
    void finish();
  };

  return (
    <ScreenContainer centered>
      <View style={{ marginBottom: 40 }}>
        <Text
          style={{
            color: colors.primary,
            fontFamily: 'PlusJakartaSans_700Bold',
            fontSize: 14,
            marginBottom: 12,
          }}
        >
          SINAU
        </Text>
        <Text
          style={{
            color: colors.text,
            fontFamily: 'PlusJakartaSans_700Bold',
            fontSize: 28,
            lineHeight: 38,
            marginBottom: 12,
          }}
        >
          {pages[page].title}
        </Text>
        <Text
          style={{
            color: colors.textMuted,
            fontFamily: 'PlusJakartaSans_400Regular',
            fontSize: 15,
            lineHeight: 25,
          }}
        >
          {pages[page].description}
        </Text>
        <Text
          accessibilityLabel={`Layar ${page + 1} dari ${pages.length}`}
          style={{
            color: colors.textMuted,
            fontFamily: 'PlusJakartaSans_600SemiBold',
            marginTop: 24,
          }}
        >
          {page + 1} dari {pages.length}
        </Text>
      </View>

      {error ? (
        <Text
          accessibilityRole="alert"
          style={{
            color: colors.danger,
            fontFamily: 'PlusJakartaSans_400Regular',
            lineHeight: 20,
            marginBottom: 12,
          }}
        >
          {error}
        </Text>
      ) : null}
      <Button
        title="Lanjut"
        loading={saving}
        onPress={continueOnboarding}
      />
      <Button
        title="Lewati"
        disabled={saving}
        variant="secondary"
        onPress={finish}
      />
    </ScreenContainer>
  );
}
