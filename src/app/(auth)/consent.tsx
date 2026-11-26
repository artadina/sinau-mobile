import { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { useAuth } from '../../auth/AuthProvider';
import { colors } from '../../theme/colors';

export default function ConsentScreen() {
  const { setConsentDone } = useAuth();
  const [checked, setChecked] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const continueToApp = async () => {
    // FR-L02, AC-04: persetujuan hanya dikirim setelah dicentang.
    if (!checked || processing) return;
    setProcessing(true);
    setError(null);
    try {
      await setConsentDone();
    } catch (consentError) {
      setError(
        consentError instanceof Error
          ? consentError.message
          : 'Persetujuan belum berhasil disimpan. Silakan coba lagi.'
      );
    } finally {
      setProcessing(false);
    }
  };

  return (
    <ScrollView
      contentContainerStyle={{
        flexGrow: 1,
        justifyContent: 'center',
        padding: 24,
      }}
      style={{ backgroundColor: colors.background }}
    >
      <Text
        style={{
          color: colors.primary,
          fontFamily: 'PlusJakartaSans_700Bold',
          fontSize: 24,
          marginBottom: 16,
        }}
      >
        Persetujuan penggunaan data
      </Text>
      <Text
        style={{
          color: colors.text,
          fontFamily: 'PlusJakartaSans_400Regular',
          lineHeight: 24,
          marginBottom: 24,
        }}
      >
        Sinau mencatat aktivitas belajar agar progres dan hasil belajar Anda
        tersimpan. Nama dan isi diskusi yang Anda kirim ke forum dapat dilihat
        pengguna lain. Skor belajar hanya dapat dilihat oleh Anda.
      </Text>

      <Pressable
        accessibilityRole="checkbox"
        accessibilityState={{ checked }}
        onPress={() => setChecked((value) => !value)}
        style={{
          alignItems: 'center',
          flexDirection: 'row',
          marginBottom: 20,
          minHeight: 44,
        }}
      >
        <View
          style={{
            alignItems: 'center',
            borderColor: colors.primary,
            borderRadius: 4,
            borderWidth: 1,
            height: 22,
            justifyContent: 'center',
            marginRight: 10,
            width: 22,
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
            fontFamily: 'PlusJakartaSans_400Regular',
          }}
        >
          Saya setuju
        </Text>
      </Pressable>

      {error ? (
        <Text
          accessibilityRole="alert"
          style={{
            color: colors.danger,
            fontFamily: 'PlusJakartaSans_400Regular',
            marginBottom: 12,
          }}
        >
          {error}
        </Text>
      ) : null}

      <Pressable
        accessibilityRole="button"
        disabled={!checked || processing}
        onPress={continueToApp}
        style={{
          alignItems: 'center',
          backgroundColor:
            !checked || processing ? colors.textMuted : colors.primary,
          borderRadius: 10,
          justifyContent: 'center',
          minHeight: 48,
          paddingHorizontal: 20,
        }}
      >
        {processing ? (
          <ActivityIndicator color={colors.background} />
        ) : (
          <Text
            style={{
              color: colors.background,
              fontFamily: 'PlusJakartaSans_600SemiBold',
            }}
          >
            Lanjut
          </Text>
        )}
      </Pressable>
    </ScrollView>
  );
}
