import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { AppText } from '../components/AppText';
import { Button } from '../components/Button';
import { ProgressBar } from '../components/ProgressBar';
import { ScreenContainer } from '../components/ScreenContainer';
import { completeOnboarding } from '../storage/onboarding';
import { colors } from '../theme/colors';
import { spacing } from '../theme/spacing';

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
      <View style={{ marginBottom: spacing.xxxl }}>
        <AppText
          variant="bodyStrong"
          style={{ color: colors.primary, marginBottom: spacing.xs }}
        >
          SINAU
        </AppText>
        <AppText variant="title" style={{ marginBottom: spacing.xs }}>
          {pages[page].title}
        </AppText>
        <AppText variant="body">
          {pages[page].description}
        </AppText>
        <ProgressBar
          label={`Kemajuan pengenalan ${page + 1} dari ${pages.length}`}
          progress={((page + 1) / pages.length) * 100}
        />
        <AppText
          accessibilityLabel={`Layar ${page + 1} dari ${pages.length}`}
          variant="caption"
          style={{ marginTop: spacing.md }}
        >
          {page + 1} dari {pages.length}
        </AppText>
      </View>

      {error ? (
        <AppText
          accessibilityRole="alert"
          style={{
            color: colors.danger,
            marginBottom: spacing.sm,
          }}
        >
          {error}
        </AppText>
      ) : null}
      <Button
        title="Lanjut"
        loading={saving}
        onPress={continueOnboarding}
      />
      <Button title="Lewati" disabled={saving} variant="secondary" onPress={finish} />
    </ScreenContainer>
  );
}
