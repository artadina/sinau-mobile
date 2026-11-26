import { Link } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { ApiError } from '../../api/client';
import { useAuth } from '../../auth/AuthProvider';
import { Button } from '../../components/Button';
import { ScreenContainer } from '../../components/ScreenContainer';
import { colors } from '../../theme/colors';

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
      <Text
        style={{
          color: colors.primary,
          fontFamily: 'PlusJakartaSans_700Bold',
          fontSize: 26,
          marginBottom: 16,
        }}
      >
        Persetujuan penggunaan data
      </Text>
      <Text
        style={{
          color: colors.text,
          fontFamily: 'PlusJakartaSans_400Regular',
          lineHeight: 25,
          marginBottom: 20,
        }}
      >
        Sinau mencatat informasi akun dan aktivitas belajar agar perkembangan
        Anda tersimpan. Nama dan isi diskusi di forum dapat dilihat Learner
        lain dan Pengajar. Skor hanya dapat dilihat oleh Anda.
      </Text>

      <Pressable
        accessibilityRole="checkbox"
        accessibilityState={{ checked }}
        onPress={() => setChecked((value) => !value)}
        style={{
          alignItems: 'center',
          flexDirection: 'row',
          minHeight: 52,
        }}
      >
        <View
          style={{
            alignItems: 'center',
            borderColor: colors.primary,
            borderRadius: 5,
            borderWidth: 1.5,
            height: 24,
            justifyContent: 'center',
            marginRight: 12,
            width: 24,
          }}
        >
          {checked ? (
            <Text
              style={{
                color: colors.primary,
                fontFamily: 'PlusJakartaSans_700Bold',
              }}
            >
              ✓
            </Text>
          ) : null}
        </View>
        <Text
          style={{
            color: colors.text,
            fontFamily: 'PlusJakartaSans_600SemiBold',
          }}
        >
          Saya setuju
        </Text>
      </Pressable>
      {fieldError ? (
        <Text
          accessibilityRole="alert"
          style={{
            color: colors.danger,
            fontFamily: 'PlusJakartaSans_400Regular',
            marginBottom: 12,
          }}
        >
          {fieldError}
        </Text>
      ) : null}

      <Link href="/privacy" asChild>
        <Pressable
          accessibilityRole="link"
          style={{ alignSelf: 'flex-start', minHeight: 48, justifyContent: 'center' }}
        >
          <Text
            style={{
              color: colors.primary,
              fontFamily: 'PlusJakartaSans_600SemiBold',
            }}
          >
            Baca kebijakan privasi
          </Text>
        </Pressable>
      </Link>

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
        disabled={!checked}
        loading={processing}
        onPress={continueToApp}
      />
    </ScreenContainer>
  );
}
