import { Link } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text } from 'react-native';
import { ApiError, api } from '../../api/client';
import { Button } from '../../components/Button';
import { ScreenContainer } from '../../components/ScreenContainer';
import { TextField } from '../../components/TextField';
import { colors } from '../../theme/colors';

export default function ForgotPasswordScreen() {
  const [email, setEmail] = useState('');
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [processing, setProcessing] = useState(false);

  const submit = async () => {
    setProcessing(true);
    setError(null);
    setFieldError(null);
    setSuccessMessage(null);
    try {
      const response = await api<{ message: string }>('/api/forgot-password', {
        method: 'POST',
        auth: false,
        body: { email: email.trim() },
      });
      setSuccessMessage(response.message);
    } catch (requestError) {
      if (requestError instanceof ApiError && requestError.status === 422) {
        setFieldError(requestError.fieldErrors?.email?.[0] ?? null);
      } else {
        setError(
          requestError instanceof Error
            ? requestError.message
            : 'Permintaan belum berhasil. Silakan coba lagi.'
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
          marginBottom: 10,
        }}
      >
        Lupa password?
      </Text>
      <Text
        style={{
          color: colors.textMuted,
          fontFamily: 'PlusJakartaSans_400Regular',
          lineHeight: 24,
          marginBottom: 24,
        }}
      >
        Masukkan email akun Anda. Jika terdaftar, tautan untuk mengatur ulang
        password akan dikirim ke email.
      </Text>
      <TextField
        autoCapitalize="none"
        autoComplete="email"
        autoCorrect={false}
        error={fieldError ?? undefined}
        keyboardType="email-address"
        label="Email"
        onChangeText={setEmail}
        placeholder="nama@email.com"
        value={email}
      />

      {successMessage ? (
        <>
          <Text
            accessibilityRole="alert"
            style={{
              color: colors.success,
              fontFamily: 'PlusJakartaSans_600SemiBold',
              lineHeight: 22,
              marginBottom: 10,
            }}
          >
            {successMessage}
          </Text>
          <Text
            style={{
              color: colors.text,
              fontFamily: 'PlusJakartaSans_400Regular',
              lineHeight: 23,
              marginBottom: 16,
            }}
          >
            Buka tautan di email untuk membuat password baru melalui halaman
            web. Setelah berhasil, kembali ke aplikasi dan masuk dengan
            password baru.
          </Text>
        </>
      ) : null}

      {error ? (
        <Text
          accessibilityRole="alert"
          style={{
            color: colors.danger,
            fontFamily: 'PlusJakartaSans_400Regular',
            lineHeight: 20,
            marginBottom: 14,
          }}
        >
          {error}
        </Text>
      ) : null}
      {!successMessage ? (
        <Button
          title="Kirim tautan"
          loading={processing}
          onPress={submit}
        />
      ) : null}
      <Link href="/login" asChild>
        <Pressable
          accessibilityRole="link"
          style={{ alignSelf: 'center', justifyContent: 'center', minHeight: 48 }}
        >
          <Text
            style={{
              color: colors.primary,
              fontFamily: 'PlusJakartaSans_600SemiBold',
            }}
          >
            Kembali ke masuk
          </Text>
        </Pressable>
      </Link>
    </ScreenContainer>
  );
}
