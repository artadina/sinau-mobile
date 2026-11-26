import { Link } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { ApiError } from '../../api/client';
import { useAuth } from '../../auth/AuthProvider';
import { AppText } from '../../components/AppText';
import { Button } from '../../components/Button';
import { ScreenContainer } from '../../components/ScreenContainer';
import { colors } from '../../theme/colors';
import { spacing } from '../../theme/spacing';

export default function ConsentScreen() {
  const { setConsentDone } = useAuth();
  const [checked, setChecked] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldError, setFieldError] = useState<string | null>(null);

  const continueToApp = async () => {
    // FR-L02, AC-04: persetujuan hanya dikirim setelah dicentang.
    if (!checked || processing) return;
    setProcessing(true);
    setError(null);
    setFieldError(null);
    try {
      await setConsentDone();
    } catch (consentError) {
      if (consentError instanceof ApiError && consentError.status === 422) {
        setFieldError(consentError.fieldErrors?.consent_given?.[0] ?? null);
      } else {
        setError(
          consentError instanceof Error
            ? consentError.message
            : 'Persetujuan belum berhasil disimpan. Silakan coba lagi.'
        );
      }
    } finally {
      setProcessing(false);
    }
  };

  return (
    <ScreenContainer centered>
      <AppText
        variant="title"
        style={{ color: colors.primary, marginBottom: spacing.md }}
      >
        Persetujuan penggunaan data
      </AppText>
      <AppText
        variant="body"
        style={{
          color: colors.text,
          marginBottom: spacing.lg,
        }}
      >
        Sinau mencatat informasi akun dan aktivitas belajar agar perkembangan
        Anda tersimpan. Nama dan isi diskusi di forum dapat dilihat Learner
        lain dan Pengajar. Skor hanya dapat dilihat oleh Anda.
      </AppText>

      <Pressable
        accessibilityRole="checkbox"
        accessibilityState={{ checked }}
        onPress={() => setChecked((value) => !value)}
        style={{
          alignItems: 'center',
          flexDirection: 'row',
          minHeight: spacing.tapMin,
          paddingVertical: spacing.xs,
        }}
      >
        <View
          style={{
            alignItems: 'center',
            borderColor: colors.primary,
            borderRadius: spacing.xxs,
            borderWidth: 1.5,
            backgroundColor: checked ? colors.primarySoft : colors.surface,
            height: spacing.checkboxSize,
            justifyContent: 'center',
            marginRight: spacing.sm,
            width: spacing.checkboxSize,
          }}
        >
          {checked ? (
            <AppText variant="bodyStrong" style={{ color: colors.primary }}>
              ✓
            </AppText>
          ) : null}
        </View>
        <AppText variant="bodyStrong" style={{ color: colors.text }}>
          Saya setuju
        </AppText>
      </Pressable>
      {fieldError ? (
        <AppText
          accessibilityRole="alert"
          style={{
            color: colors.danger,
            marginBottom: spacing.sm,
          }}
        >
          {fieldError}
        </AppText>
      ) : null}

      <Link href="/privacy" asChild>
        <Pressable
          accessibilityRole="link"
          style={{ alignSelf: 'flex-start', minHeight: spacing.tapMin, justifyContent: 'center' }}
        >
          <AppText variant="bodyStrong" style={{ color: colors.primary }}>
            Baca kebijakan privasi
          </AppText>
        </Pressable>
      </Link>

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
        disabled={!checked}
        loading={processing}
        onPress={continueToApp}
      />
    </ScreenContainer>
  );
}
